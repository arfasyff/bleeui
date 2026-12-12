-- Add per-store default admin dashboard tab ('pos' or 'orders')
ALTER TABLE stores ADD COLUMN default_admin_tab TEXT NOT NULL DEFAULT 'pos';
