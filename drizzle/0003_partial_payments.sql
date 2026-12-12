-- Optional partial payments / deposits per store + paid_sen tracking on orders
ALTER TABLE stores ADD COLUMN partial_payment_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN paid_sen INTEGER NOT NULL DEFAULT 0;
UPDATE orders SET paid_sen = total_sen WHERE payment_status = 'paid';
