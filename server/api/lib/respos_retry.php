<?php
/**
 * Resend any paid order the till never received.
 *
 * Run from cron every few minutes (cPanel → Cron Jobs):
 *   php /home/YOURUSER/public_html/api/lib/respos_retry.php
 */

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require __DIR__ . '/bootstrap.php';
require __DIR__ . '/http.php';
require __DIR__ . '/orders.php';
require __DIR__ . '/settings.php';
require __DIR__ . '/respos.php';

if (!respos_is_configured()) {
    exit("Res-Pos is not configured.\n");
}

// Only recent or still-upcoming orders: sending yesterday's dinner to the
// kitchen would be worse than not sending it.
$rows = db_all(
    "SELECT o.* FROM orders o
      WHERE o.payment_status IN ('paid','unpaid')
        AND o.status NOT IN ('complete','cancelled')
        AND (o.placed_at >= ? OR o.scheduled_slot >= ?)
        AND NOT EXISTS (
            SELECT 1 FROM order_events e
             WHERE e.order_id = o.id AND e.event_type = 'pos' AND e.detail = ?
        )
      ORDER BY o.placed_at",
    [gmdate('Y-m-d H:i:s', time() - 7200), utc_now(), RESPOS_SENT_DETAIL]
);

foreach ($rows as $row) {
    echo $row['reference'], ': ', respos_forward_order($row) ? 'sent' : 'FAILED', "\n";
}
