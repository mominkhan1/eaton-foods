<?php
/**
 * Check the Res-Pos connection from the command line.
 *
 *   php server/respos-test.php ping            is the key accepted?
 *   php server/respos-test.php send            send one clearly marked test order
 *   php server/respos-test.php status REF      what the till says about an order
 *
 * There is no sandbox: `send` puts a real order on the restaurant's till, which
 * staff should decline. No database is needed.
 */

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit("This script only runs from the command line.\n");
}

require __DIR__ . '/api/lib/bootstrap.php';
require __DIR__ . '/api/lib/respos.php';

if (!respos_is_configured()) {
    fwrite(STDERR, "No key. Set respos.api_key in server/config.php (Res-Pos > Settings > Website orders).\n");
    exit(1);
}

$command = $argv[1] ?? 'ping';

if ($command === 'ping') {
    $result = respos_request('GET', '/ping');
} elseif ($command === 'status' && isset($argv[2])) {
    $result = respos_request('GET', '/orders/' . rawurlencode($argv[2]));
} elseif ($command === 'send') {
    // The same builder live orders go through, so this tests the real mapping.
    $payload = respos_order_payload([
        'reference' => 'TEST-' . gmdate('ymd-His'),
        'orderType' => 'pickup',
        'timing'    => ['mode' => 'asap', 'slot' => null],
        'customer'  => [
            'name'  => 'TEST ORDER - DO NOT COOK',
            'phone' => '07123 456789',
            'email' => null,
            'notes' => 'Website connection test. Please decline.',
        ],
        'address'   => null,
        'lines'     => [[
            'name'      => 'Holy Smash',
            'sizeId'    => 'meal',
            'sizeName'  => 'Make it a meal',
            'unitPence' => 948,
            'quantity'  => 1,
            'notes'     => null,
            'modifiers' => [['optionName' => 'Ketchup']],
        ]],
        'totals'    => ['discount' => 0, 'delivery' => 0, 'surcharge' => 44, 'total' => 992],
        'payment'   => ['status' => 'unpaid', 'method' => null],
    ]);
    echo 'Sending ', $payload['reference'], "\n";
    $result = respos_request('POST', '/orders', $payload);
} else {
    fwrite(STDERR, "Usage: php server/respos-test.php ping | send | status REF\n");
    exit(1);
}

if ($result['status'] === 0) {
    fwrite(STDERR, 'Could not reach Res-Pos: ' . $result['error'] . "\n");
    exit(1);
}

echo 'HTTP ', $result['status'], "\n", $result['raw'], "\n";
exit($result['status'] < 300 ? 0 : 1);
