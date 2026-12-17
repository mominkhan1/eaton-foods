<?php
/**
 * Res-Pos till: send a copy of each paid order to the shop's till.
 *
 * API reference: https://respos.qubexistech.com/developers/website-orders
 *
 * THE RULE HERE: the till is never allowed to break a sale. The customer has
 * already paid by the time anything here runs, so every failure is logged and
 * recorded for a retry, never thrown.
 *
 * The key is a server secret. It lives in the config file and must never reach
 * the browser; Res-Pos refuses requests sent from a web page.
 */

declare(strict_types=1);

const RESPOS_DEFAULT_BASE = 'https://respos.qubexistech.com/api/v1';

/** How the till's record of a successful send is written to order_events. */
const RESPOS_SENT_DETAIL = 'Sent to till';

function respos_is_configured(): bool
{
    $key = trim((string) config('respos.api_key', ''));
    return $key !== '' && !str_contains($key, 'CHANGE_ME');
}

/**
 * One request to Res-Pos.
 *
 * `status` is 0 when the server could not be reached at all.
 */
function respos_request(string $method, string $path, ?array $body = null): array
{
    $headers = [
        'Authorization: Bearer ' . trim((string) config('respos.api_key', '')),
        'Accept: application/json',
    ];

    $curl = curl_init();
    curl_setopt_array($curl, [
        CURLOPT_URL            => rtrim((string) config('respos.base_url', RESPOS_DEFAULT_BASE), '/') . $path,
        CURLOPT_CUSTOMREQUEST  => $method,
        CURLOPT_RETURNTRANSFER => true,
        // Short: this runs while the customer waits for their confirmation.
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT        => 10,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
    ]);

    if ($body !== null) {
        $headers[] = 'Content-Type: application/json';
        curl_setopt($curl, CURLOPT_POSTFIELDS, json_encode($body, JSON_UNESCAPED_SLASHES));
    }
    curl_setopt($curl, CURLOPT_HTTPHEADER, $headers);

    $response = curl_exec($curl);
    $status   = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
    $error    = curl_error($curl);

    $raw     = $response === false ? '' : (string) $response;
    $decoded = json_decode($raw, true);

    return [
        'status' => $response === false ? 0 : $status,
        'body'   => is_array($decoded) ? $decoded : [],
        'raw'    => $raw,
        'error'  => $error,
    ];
}

/**
 * Translate an order, in the shape present_order() returns, into the till's.
 *
 * The till insists that items + delivery fee - discount equals the total to
 * the penny, and it has no field for a surcharge, so ours goes in as a line of
 * its own.
 */
function respos_order_payload(array $order, ?string $paymentRef = null): array
{
    $items = [];

    foreach ($order['lines'] as $line) {
        $name = $line['name'];
        // 'single' is the plain "On its own" size, which the kitchen need not read.
        if (($line['sizeId'] ?? 'single') !== 'single' && !empty($line['sizeName'])) {
            $name .= ' (' . $line['sizeName'] . ')';
        }

        $item = [
            'name'             => $name,
            'quantity'         => (int) $line['quantity'],
            // Already includes the price of the chosen options.
            'unit_price_pence' => (int) $line['unitPence'],
        ];

        $options = array_column($line['modifiers'] ?? [], 'optionName');
        if ($options !== []) {
            $item['options'] = $options;
        }
        if (!empty($line['notes'])) {
            $item['note'] = $line['notes'];
        }

        $items[] = $item;
    }

    $totals = $order['totals'];

    if (!empty($totals['surcharge'])) {
        $items[] = [
            'name'             => 'Service charge',
            'quantity'         => 1,
            'unit_price_pence' => (int) $totals['surcharge'],
        ];
    }

    $customer = [
        'name'  => $order['customer']['name'],
        'phone' => $order['customer']['phone'],
    ];
    if (!empty($order['customer']['email'])) {
        $customer['email'] = $order['customer']['email'];
    }

    $payload = [
        'reference'   => $order['reference'],
        'type'        => $order['orderType'] === 'delivery' ? 'delivery' : 'collection',
        'customer'    => $customer,
        'items'       => $items,
        'total_pence' => (int) $totals['total'],
        'payment'     => [
            'status' => $order['payment']['status'] === 'paid' ? 'paid' : 'unpaid',
        ],
    ];

    if (!empty($order['payment']['method'])) {
        $payload['payment']['method'] = $order['payment']['method'];
    }
    if ($paymentRef !== null && $paymentRef !== '') {
        $payload['payment']['reference'] = $paymentRef;
    }

    if ($order['orderType'] === 'delivery' && !empty($order['address'])) {
        $payload['delivery'] = [
            'address'  => implode(', ', array_filter([
                $order['address']['line1'] ?? null,
                $order['address']['line2'] ?? null,
                $order['address']['city'] ?? null,
            ])),
            'postcode' => $order['address']['postcode'],
        ];
    }

    if (($order['timing']['mode'] ?? '') === 'scheduled' && !empty($order['timing']['slot'])) {
        $payload['wanted_at'] = $order['timing']['slot'];
    }
    if (!empty($totals['delivery'])) {
        $payload['delivery_fee_pence'] = (int) $totals['delivery'];
    }
    if (!empty($totals['discount'])) {
        $payload['discount_pence'] = (int) $totals['discount'];
    }
    if (!empty($order['customer']['notes'])) {
        $payload['notes'] = $order['customer']['notes'];
    }

    return $payload;
}

/**
 * Send one stored order to the till and record what happened.
 *
 * `$row` is a row from the orders table. Safe to call twice: the till ignores a
 * reference it has already received. Never throws.
 */
function respos_forward_order(array $row): bool
{
    // One line per paid order, so the log shows whether the till step ran at all.
    error_log(sprintf('[eaton][respos] %s: paid, sending to the till', $row['reference'] ?? '?'));

    if (!respos_is_configured()) {
        // Say so, instead of silently doing nothing: the shop can then see why an order never reached the till.
        error_log(sprintf('[eaton][respos] %s: not sent, no Res-Pos key in eaton-config.php', $row['reference'] ?? '?'));
        try {
            db_run(
                'INSERT INTO order_events (order_id, event_type, detail) VALUES (?, ?, ?)',
                [$row['id'], 'pos', 'Till not set up: no Res-Pos key in the config']
            );
        } catch (Throwable $e) {
            // Logging must never break a paid order.
        }

        return false;
    }

    try {
        $order  = present_order($row, false);
        $result = respos_request('POST', '/orders', respos_order_payload($order, $row['payment_ref'] ?? null));
        $sent   = $result['status'] === 200 || $result['status'] === 201;

        if ($sent) {
            $detail = RESPOS_SENT_DETAIL;
        } else {
            $reason = $result['status'] === 0 ? $result['error'] : 'HTTP ' . $result['status'];
            $detail = 'Till did not accept it: ' . $reason;
            error_log(sprintf('[eaton][respos] %s: %s %s', $row['reference'], $reason, substr($result['raw'], 0, 500)));
        }

        db_run(
            'INSERT INTO order_events (order_id, event_type, detail) VALUES (?, ?, ?)',
            [$row['id'], 'pos', substr($detail, 0, 255)]
        );

        return $sent;
    } catch (Throwable $e) {
        error_log('[eaton][respos] ' . ($row['reference'] ?? '?') . ': ' . $e->getMessage());
        return false;
    }
}
