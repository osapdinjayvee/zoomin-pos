-- ============================================================================
-- ZoomIn POS: Wholesale Pricing Schema (013)
-- ============================================================================
-- This file contains database tables for the wholesale pricing feature.
--
-- Tables:
--   - price_lists: Price list definitions with effective date ranges
--   - price_list_items: Products and their prices in each price list
--   - quantity_price_tiers: Quantity break pricing tiers
--   - customer_specific_prices: Customer-specific pricing agreements
--
-- Extends:
--   - customers: Adds default_price_list_id column
--   - sale_lines: Adds pricing tracking columns
--
-- Created: 2026-01-21
-- Feature: 013-wholesale-pricing
-- ============================================================================

-- ----------------------------------------------------------------------------
-- PRICE_LISTS TABLE
-- ----------------------------------------------------------------------------
-- Defines price lists (e.g., Retail, Wholesale, Distributor, VIP).
-- Price lists can have effective date ranges and can be activated/deactivated.
--
CREATE TABLE IF NOT EXISTS price_lists (
  id TEXT PRIMARY KEY,                       -- UUID
  store_id TEXT NOT NULL REFERENCES stores(id),
  name TEXT NOT NULL,                        -- Display name (e.g., "Wholesale", "VIP")
  description TEXT,                          -- Optional description
  effective_date_start TEXT,                 -- ISO8601 date (NULL = effective immediately)
  effective_date_end TEXT,                   -- ISO8601 date (NULL = no expiration)
  is_active INTEGER NOT NULL DEFAULT 1,      -- 0=inactive, 1=active
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                  -- ISO8601 timestamp
  UNIQUE(store_id, name),                    -- Price list names unique per store
  CHECK (effective_date_end IS NULL OR effective_date_end >= effective_date_start)
);

CREATE INDEX IF NOT EXISTS idx_price_lists_store_active ON price_lists(store_id, is_active);
CREATE INDEX IF NOT EXISTS idx_price_lists_effective_dates ON price_lists(effective_date_start, effective_date_end);

-- ----------------------------------------------------------------------------
-- PRICE_LIST_ITEMS TABLE
-- ----------------------------------------------------------------------------
-- Stores the price for each product in a price list.
-- Prices are stored in centavos for precision (e.g., 12345 = ₱123.45).
--
CREATE TABLE IF NOT EXISTS price_list_items (
  id TEXT PRIMARY KEY,                       -- UUID
  price_list_id TEXT NOT NULL REFERENCES price_lists(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id),
  price INTEGER NOT NULL,                    -- Price in centavos
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                  -- ISO8601 timestamp
  UNIQUE(price_list_id, product_id),         -- One price per product per price list
  CHECK (price >= 0)                         -- Price must be non-negative
);

CREATE INDEX IF NOT EXISTS idx_price_list_items_lookup ON price_list_items(price_list_id, product_id);
CREATE INDEX IF NOT EXISTS idx_price_list_items_product ON price_list_items(product_id);

-- ----------------------------------------------------------------------------
-- QUANTITY_PRICE_TIERS TABLE
-- ----------------------------------------------------------------------------
-- Defines quantity-based pricing tiers for products.
-- Example: 1-9 units = ₱100, 10-49 units = ₱90, 50+ units = ₱80
-- Tiers can be linked to a specific price list or apply to base retail pricing.
--
CREATE TABLE IF NOT EXISTS quantity_price_tiers (
  id TEXT PRIMARY KEY,                       -- UUID
  product_id TEXT NOT NULL REFERENCES products(id),
  price_list_id TEXT REFERENCES price_lists(id) ON DELETE CASCADE, -- NULL = applies to base retail
  min_quantity INTEGER NOT NULL,             -- Minimum quantity for this tier
  max_quantity INTEGER,                      -- Maximum quantity (NULL = unlimited)
  price INTEGER NOT NULL,                    -- Price per unit in centavos
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                  -- ISO8601 timestamp
  CHECK (min_quantity > 0),                  -- Minimum quantity must be positive
  CHECK (max_quantity IS NULL OR max_quantity >= min_quantity),
  CHECK (price >= 0)
);

CREATE INDEX IF NOT EXISTS idx_quantity_tiers_product ON quantity_price_tiers(product_id, price_list_id);
CREATE INDEX IF NOT EXISTS idx_quantity_tiers_lookup ON quantity_price_tiers(product_id, min_quantity, max_quantity);

-- ----------------------------------------------------------------------------
-- CUSTOMER_SPECIFIC_PRICES TABLE
-- ----------------------------------------------------------------------------
-- Stores customer-specific pricing agreements (highest precedence).
-- Supports date ranges for temporary pricing agreements.
-- Requires audit trail via created_by_user_id.
--
CREATE TABLE IF NOT EXISTS customer_specific_prices (
  id TEXT PRIMARY KEY,                       -- UUID
  customer_id TEXT NOT NULL REFERENCES customers(id),
  product_id TEXT NOT NULL REFERENCES products(id),
  price INTEGER NOT NULL,                    -- Price in centavos
  valid_from TEXT,                           -- ISO8601 date (NULL = valid immediately)
  valid_until TEXT,                          -- ISO8601 date (NULL = no expiration)
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                  -- ISO8601 timestamp
  created_by_user_id TEXT NOT NULL REFERENCES users(id), -- Audit trail
  UNIQUE(customer_id, product_id, valid_from), -- One price per customer-product-date combination
  CHECK (price >= 0),
  CHECK (valid_until IS NULL OR valid_from IS NULL OR valid_until >= valid_from)
);

CREATE INDEX IF NOT EXISTS idx_customer_prices_lookup ON customer_specific_prices(customer_id, product_id);
CREATE INDEX IF NOT EXISTS idx_customer_prices_validity ON customer_specific_prices(valid_from, valid_until);

-- ----------------------------------------------------------------------------
-- EXTEND CUSTOMERS TABLE
-- ----------------------------------------------------------------------------
-- Add default_price_list_id column to customers table for price list assignment.
--
ALTER TABLE customers ADD COLUMN default_price_list_id TEXT REFERENCES price_lists(id);

CREATE INDEX IF NOT EXISTS idx_customers_price_list ON customers(default_price_list_id);

-- ----------------------------------------------------------------------------
-- EXTEND SALE_LINES TABLE
-- ----------------------------------------------------------------------------
-- Add pricing tracking columns to sale_lines for audit and reporting.
-- These columns snapshot the pricing decision made at sale time.
--
ALTER TABLE sale_lines ADD COLUMN price_list_id TEXT REFERENCES price_lists(id);
ALTER TABLE sale_lines ADD COLUMN pricing_type TEXT; -- 'RETAIL', 'PRICE_LIST', 'QUANTITY_BREAK', 'CUSTOMER_SPECIFIC'
ALTER TABLE sale_lines ADD COLUMN quantity_tier_id TEXT REFERENCES quantity_price_tiers(id);

CREATE INDEX IF NOT EXISTS idx_sale_lines_pricing_type ON sale_lines(pricing_type);
CREATE INDEX IF NOT EXISTS idx_sale_lines_price_list ON sale_lines(price_list_id);

-- ----------------------------------------------------------------------------
-- UPDATE SCHEMA VERSION
-- ----------------------------------------------------------------------------
UPDATE meta SET value = '13', updated_at = datetime('now') WHERE key = 'schema_version';
