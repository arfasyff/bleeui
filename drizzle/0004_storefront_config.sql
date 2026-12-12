-- Add JSON storefront customizer configuration per store
ALTER TABLE stores ADD COLUMN storefront_config TEXT;
