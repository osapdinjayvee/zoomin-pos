-- ============================================================================
-- ZoomIn POS: Product Catalog Schema (003)
-- ============================================================================
-- This file contains database tables for the product catalog feature.
--
-- Tables:
--   - products: Core product information with SKU, pricing, and tax classification
--   - product_barcodes: Multiple barcodes per product for scanning
--   - categories: Hierarchical product categorization
--   - brands: Product brand/manufacturer information
--   - tax_classes: Tax rate classifications for BIR compliance
--
-- Created: 2026-01-21
-- Feature: 003-product-catalog
-- ============================================================================

-- ----------------------------------------------------------------------------
-- TAX_CLASSES TABLE
-- ----------------------------------------------------------------------------
-- Tax classifications for products to support BIR tax compliance.
-- Examples: VAT 12%, VAT-Exempt, Zero-Rated, Non-VAT
--
CREATE TABLE IF NOT EXISTS tax_classes (
  id TEXT PRIMARY KEY,                       -- UUID
  store_id TEXT NOT NULL REFERENCES stores(id),
  code TEXT NOT NULL,                        -- Machine-readable: VAT, VAT_EXEMPT, ZERO_RATED, NON_VAT
  rate REAL NOT NULL,                        -- Tax rate as decimal: 0.12 for 12% VAT
  display_name TEXT NOT NULL,                -- Human-readable: "VAT 12%", "VAT Exempt"
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                  -- ISO8601 timestamp
  UNIQUE(store_id, code),                    -- Code unique per store
  CHECK (rate >= 0 AND rate <= 1)            -- Rate must be between 0-100%
);

CREATE INDEX IF NOT EXISTS idx_tax_classes_store_id ON tax_classes(store_id);
CREATE INDEX IF NOT EXISTS idx_tax_classes_code ON tax_classes(code);

-- ----------------------------------------------------------------------------
-- BRANDS TABLE
-- ----------------------------------------------------------------------------
-- Product brands/manufacturers for organization and filtering.
--
CREATE TABLE IF NOT EXISTS brands (
  id TEXT PRIMARY KEY,                       -- UUID
  store_id TEXT NOT NULL REFERENCES stores(id),
  name TEXT NOT NULL,                        -- Brand name (e.g., "Coca-Cola", "Nike")
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                  -- ISO8601 timestamp
  UNIQUE(store_id, name)                     -- Brand name unique per store
);

CREATE INDEX IF NOT EXISTS idx_brands_store_id ON brands(store_id);
CREATE INDEX IF NOT EXISTS idx_brands_name ON brands(name);

-- ----------------------------------------------------------------------------
-- CATEGORIES TABLE
-- ----------------------------------------------------------------------------
-- Hierarchical product categories with unlimited depth support.
-- Example: Electronics > Computers > Laptops
--
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,                       -- UUID
  store_id TEXT NOT NULL REFERENCES stores(id),
  name TEXT NOT NULL,                        -- Category name (e.g., "Beverages", "Soft Drinks")
  parent_id TEXT REFERENCES categories(id),  -- Self-referencing for hierarchy (NULL = root category)
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                  -- ISO8601 timestamp
  UNIQUE(store_id, name, parent_id)          -- Prevent duplicate names at same hierarchy level
);

CREATE INDEX IF NOT EXISTS idx_categories_store_id ON categories(store_id);
CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_categories_name ON categories(name);

-- ----------------------------------------------------------------------------
-- PRODUCTS TABLE
-- ----------------------------------------------------------------------------
-- Core product catalog with SKU, pricing, cost, and tax classification.
-- Prices stored in centavos (₱100.50 = 10050) for fixed-precision arithmetic.
--
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,                       -- UUID
  store_id TEXT NOT NULL REFERENCES stores(id),
  sku TEXT NOT NULL,                         -- Store-unique identifier
  name TEXT NOT NULL,                        -- Product display name
  description TEXT,                          -- Optional long description
  category_id TEXT REFERENCES categories(id),
  brand_id TEXT REFERENCES brands(id),
  tax_class_id TEXT NOT NULL REFERENCES tax_classes(id),  -- Required for tax calc
  unit TEXT NOT NULL DEFAULT 'pc',           -- Unit of measure: pc, kg, liter, box, etc.
  price INTEGER NOT NULL,                    -- Current selling price in centavos
  cost INTEGER NOT NULL DEFAULT 0,           -- Purchase cost in centavos
  is_active INTEGER NOT NULL DEFAULT 1,      -- 0=inactive, 1=active
  deactivated_at TEXT,                       -- ISO8601 timestamp when deactivated (NULL when active) - T095
  deactivation_reason TEXT,                  -- Reason: discontinued, out_of_stock, recall, other - T094
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                  -- ISO8601 timestamp
  UNIQUE(store_id, sku),                     -- SKU unique per store
  CHECK (price >= 0),                        -- Price must be non-negative
  CHECK (cost >= 0),                         -- Cost must be non-negative
  CHECK (is_active IN (0, 1))                -- Boolean constraint
);

CREATE INDEX IF NOT EXISTS idx_products_store_id ON products(store_id);
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_brand_id ON products(brand_id);
CREATE INDEX IF NOT EXISTS idx_products_tax_class_id ON products(tax_class_id);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);  -- For search performance
CREATE INDEX IF NOT EXISTS idx_products_store_active ON products(store_id, is_active);

-- ----------------------------------------------------------------------------
-- PRODUCT_BARCODES TABLE
-- ----------------------------------------------------------------------------
-- Multiple barcodes per product for flexible scanning support.
-- Examples: box barcode, unit barcode, vendor codes, internal codes.
--
CREATE TABLE IF NOT EXISTS product_barcodes (
  id TEXT PRIMARY KEY,                       -- UUID
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  barcode TEXT NOT NULL,                     -- Barcode string (EAN, UPC, Code128, QR, etc.)
  barcode_type TEXT DEFAULT 'EAN13',         -- Barcode format: EAN13, UPC, CODE128, QR, INTERNAL
  is_primary INTEGER NOT NULL DEFAULT 0,     -- 1=primary barcode for display, 0=secondary
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  UNIQUE(barcode),                           -- Global barcode uniqueness
  CHECK (is_primary IN (0, 1))               -- Boolean constraint
);

CREATE INDEX IF NOT EXISTS idx_product_barcodes_product_id ON product_barcodes(product_id);
CREATE INDEX IF NOT EXISTS idx_product_barcodes_barcode ON product_barcodes(barcode);  -- Critical for fast lookup
CREATE INDEX IF NOT EXISTS idx_product_barcodes_primary ON product_barcodes(product_id, is_primary);

-- ----------------------------------------------------------------------------
-- PRODUCT_VARIANTS TABLE
-- ----------------------------------------------------------------------------
-- Product variants for size, color, packaging variations.
-- Variants share base product data but have unique SKU, price, and barcode.
-- Examples: T-Shirt Small/Red, Coca-Cola 500ml, Phone 128GB
--
CREATE TABLE IF NOT EXISTS product_variants (
  id TEXT PRIMARY KEY,                       -- UUID
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,                         -- Variant SKU (e.g., TSHIRT-S-RED)
  name TEXT NOT NULL,                        -- Variant display name (e.g., "Small / Red")
  attributes TEXT NOT NULL DEFAULT '{}',     -- JSON attributes: {"size":"S","color":"Red"}
  price INTEGER,                             -- Override price in centavos (NULL = use parent)
  cost INTEGER,                              -- Override cost in centavos (NULL = use parent)
  barcode TEXT,                              -- Variant-specific barcode
  track_inventory INTEGER NOT NULL DEFAULT 0, -- 1=track separately, 0=use parent
  is_active INTEGER NOT NULL DEFAULT 1,      -- 0=inactive, 1=active
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                  -- ISO8601 timestamp
  UNIQUE(product_id, sku),                   -- SKU unique per product
  CHECK (price IS NULL OR price >= 0),       -- Price must be non-negative if set
  CHECK (cost IS NULL OR cost >= 0),         -- Cost must be non-negative if set
  CHECK (track_inventory IN (0, 1)),         -- Boolean constraint
  CHECK (is_active IN (0, 1))                -- Boolean constraint
);

CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_product_variants_sku ON product_variants(sku);
CREATE INDEX IF NOT EXISTS idx_product_variants_barcode ON product_variants(barcode);
CREATE INDEX IF NOT EXISTS idx_product_variants_is_active ON product_variants(is_active);

-- ----------------------------------------------------------------------------
-- SEED DEFAULT TAX CLASSES
-- ----------------------------------------------------------------------------
-- Insert default Philippine tax classes for BIR compliance.
-- These are standard tax classifications required by Philippine tax law.
--
INSERT OR IGNORE INTO tax_classes (id, store_id, code, rate, display_name, created_at, updated_at)
SELECT
  'tax_class_vat_12',
  id,
  'VAT',
  0.12,
  'VAT 12%',
  datetime('now'),
  datetime('now')
FROM stores
WHERE NOT EXISTS (
  SELECT 1 FROM tax_classes WHERE code = 'VAT' AND store_id = stores.id
);

INSERT OR IGNORE INTO tax_classes (id, store_id, code, rate, display_name, created_at, updated_at)
SELECT
  'tax_class_vat_exempt_' || id,
  id,
  'VAT_EXEMPT',
  0.00,
  'VAT-Exempt',
  datetime('now'),
  datetime('now')
FROM stores
WHERE NOT EXISTS (
  SELECT 1 FROM tax_classes WHERE code = 'VAT_EXEMPT' AND store_id = stores.id
);

INSERT OR IGNORE INTO tax_classes (id, store_id, code, rate, display_name, created_at, updated_at)
SELECT
  'tax_class_zero_rated_' || id,
  id,
  'ZERO_RATED',
  0.00,
  'Zero-Rated',
  datetime('now'),
  datetime('now')
FROM stores
WHERE NOT EXISTS (
  SELECT 1 FROM tax_classes WHERE code = 'ZERO_RATED' AND store_id = stores.id
);

-- ----------------------------------------------------------------------------
-- UPDATE SCHEMA VERSION
-- ----------------------------------------------------------------------------
UPDATE meta SET value = '3', updated_at = datetime('now') WHERE key = 'schema_version';
