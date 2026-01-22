-- ============================================================================
-- ZoomIn POS: BIR Invoice & Receipt Management Schema (001)
-- ============================================================================
-- This file contains database tables for BIR-compliant invoice management.
--
-- Tables:
--   - fiscal_machine_profiles: PTU/ATP/MIN metadata and store fiscal info
--   - invoice_series: Sequential numbering configuration with ATP associations
--   - invoices: Main invoice table with all BIR-required fields (immutable)
--   - invoice_lines: Line items for each invoice with snapshots
--
-- BIR Compliance Notes:
--   - All invoices are immutable after issuance (no updates allowed)
--   - Sequential numbering must have no gaps or duplicates
--   - VAT calculations must be snapshotted at transaction time
--   - All status changes must be audit-logged
--
-- Created: 2026-01-22
-- Feature: 001-bir-invoice-mgmt
-- ============================================================================

-- ----------------------------------------------------------------------------
-- FISCAL_MACHINE_PROFILES TABLE (T007)
-- ----------------------------------------------------------------------------
-- Stores BIR registration metadata: PTU/ATP/MIN, supplier accreditation, TIN
-- Required for invoice footer display and PTU card printing
--
CREATE TABLE IF NOT EXISTS fiscal_machine_profiles (
  id TEXT PRIMARY KEY,                          -- UUID
  store_id TEXT NOT NULL REFERENCES stores(id),

  -- BIR Registration Info
  tin TEXT NOT NULL,                            -- Tax Identification Number with branch code (e.g., "123-456-789-000")
  registered_business_name TEXT NOT NULL,       -- Legal business name as registered with BIR
  registered_address TEXT NOT NULL,             -- Full business address
  vat_registered INTEGER NOT NULL DEFAULT 0,    -- 0=Non-VAT, 1=VAT-registered
  vat_rate REAL NOT NULL DEFAULT 0.12,          -- VAT rate as decimal (e.g., 0.12 for 12%)

  -- PTU/ATP/ATG Information
  authorization_type TEXT NOT NULL DEFAULT 'ATP', -- ATP or ATG
  ptu_number TEXT,                              -- Permit to Use number (for POS systems)
  ptu_date_issued TEXT,                         -- ISO8601 date PTU was issued
  atp_number TEXT,                              -- Authority to Print number (for pre-printed receipts)
  atp_date_issued TEXT,                         -- ISO8601 date ATP was issued
  atg_control_number TEXT,                      -- Authority to Generate control number (for eCAS)
  min TEXT,                                     -- Machine Identification Number (assigned by BIR)

  -- Supplier/Printer Accreditation (for ATP)
  supplier_name TEXT,                           -- Accredited printer/supplier name
  supplier_tin TEXT,                            -- Supplier TIN
  supplier_address TEXT,                        -- Supplier address
  accreditation_number TEXT,                    -- BIR accreditation number of supplier
  accreditation_date_issued TEXT,               -- ISO8601 date accreditation issued
  accreditation_valid_until TEXT,               -- ISO8601 date accreditation expires

  -- Status
  is_active INTEGER NOT NULL DEFAULT 1,         -- 0=inactive, 1=active
  created_at TEXT NOT NULL,                     -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                     -- ISO8601 timestamp

  CHECK (vat_registered IN (0, 1)),
  CHECK (authorization_type IN ('ATP', 'ATG', 'PTU')),
  CHECK (is_active IN (0, 1))
);

CREATE INDEX IF NOT EXISTS idx_fiscal_profiles_store_id ON fiscal_machine_profiles(store_id);

-- ----------------------------------------------------------------------------
-- INVOICE_SERIES TABLE (T006)
-- ----------------------------------------------------------------------------
-- Manages sequential invoice numbering with ATP/ATG associations
-- Ensures no duplicates or gaps in invoice sequences
--
CREATE TABLE IF NOT EXISTS invoice_series (
  id TEXT PRIMARY KEY,                          -- UUID
  store_id TEXT NOT NULL REFERENCES stores(id),
  fiscal_profile_id TEXT REFERENCES fiscal_machine_profiles(id),

  -- Series Configuration
  series_name TEXT NOT NULL,                    -- Human-readable name (e.g., "VAT Invoices 2026")
  series_prefix TEXT NOT NULL,                  -- Invoice number prefix (e.g., "VAT-2026-")
  document_type TEXT NOT NULL DEFAULT 'INVOICE', -- INVOICE or OFFICIAL_RECEIPT
  vat_type TEXT NOT NULL DEFAULT 'VAT',         -- VAT, NON_VAT, ZERO_RATED, VAT_EXEMPT

  -- Numbering Range (from ATP/ATG authorization)
  starting_number INTEGER NOT NULL,             -- First number in series (e.g., 1)
  ending_number INTEGER NOT NULL,               -- Last authorized number (e.g., 10000)
  current_number INTEGER NOT NULL,              -- Next number to allocate

  -- ATP/ATG Details
  atp_number TEXT,                              -- ATP authorization this series is under
  atp_valid_from TEXT,                          -- ISO8601 date ATP valid from
  atp_valid_until TEXT,                         -- ISO8601 date ATP expires

  -- Status & Stats
  is_active INTEGER NOT NULL DEFAULT 1,         -- 0=inactive, 1=active
  total_issued INTEGER NOT NULL DEFAULT 0,      -- Count of issued invoices
  total_voided INTEGER NOT NULL DEFAULT 0,      -- Count of voided invoices
  created_at TEXT NOT NULL,                     -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                     -- ISO8601 timestamp

  UNIQUE(store_id, series_prefix),              -- Prefix must be unique per store
  CHECK (document_type IN ('INVOICE', 'OFFICIAL_RECEIPT')),
  CHECK (vat_type IN ('VAT', 'NON_VAT', 'ZERO_RATED', 'VAT_EXEMPT')),
  CHECK (starting_number > 0),
  CHECK (ending_number >= starting_number),
  CHECK (current_number >= starting_number),
  CHECK (current_number <= ending_number + 1),  -- Allow 1 over for series end detection
  CHECK (is_active IN (0, 1))
);

CREATE INDEX IF NOT EXISTS idx_invoice_series_store_id ON invoice_series(store_id);
CREATE INDEX IF NOT EXISTS idx_invoice_series_active ON invoice_series(store_id, is_active);
CREATE INDEX IF NOT EXISTS idx_invoice_series_profile ON invoice_series(fiscal_profile_id);

-- ----------------------------------------------------------------------------
-- INVOICES TABLE (T004)
-- ----------------------------------------------------------------------------
-- Main invoice table with ALL BIR-required fields
-- IMMUTABLE after issuance - no updates allowed (append-only audit trail)
--
CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,                          -- UUID
  store_id TEXT NOT NULL REFERENCES stores(id),
  series_id TEXT NOT NULL REFERENCES invoice_series(id),

  -- Invoice Identification
  invoice_number TEXT NOT NULL,                 -- Full formatted invoice number (e.g., "VAT-2026-00001")
  document_type TEXT NOT NULL DEFAULT 'INVOICE', -- INVOICE or OFFICIAL_RECEIPT
  vat_type TEXT NOT NULL DEFAULT 'VAT',         -- VAT, NON_VAT, ZERO_RATED, VAT_EXEMPT

  -- Transaction Date & Time
  transaction_date TEXT NOT NULL,               -- ISO8601 date of sale
  transaction_time TEXT NOT NULL,               -- ISO8601 time of sale

  -- Seller Information (snapshotted from fiscal profile at issuance)
  seller_tin TEXT NOT NULL,                     -- Seller TIN with branch code
  seller_business_name TEXT NOT NULL,           -- Registered business name
  seller_address TEXT NOT NULL,                 -- Full business address

  -- Buyer Information (optional, captured for B2B sales)
  buyer_name TEXT,                              -- Buyer name (optional)
  buyer_tin TEXT,                               -- Buyer TIN (optional, for VAT input claims)
  buyer_address TEXT,                           -- Buyer address (optional)
  buyer_business_style TEXT,                    -- Buyer business style (optional)

  -- PTU/ATP/MIN Snapshot (from fiscal profile at issuance)
  ptu_number TEXT,                              -- PTU# at time of issuance
  ptu_date_issued TEXT,                         -- PTU date at time of issuance
  min TEXT,                                     -- MIN at time of issuance
  atp_number TEXT,                              -- ATP# at time of issuance

  -- Supplier/Accreditation Snapshot (from fiscal profile)
  supplier_name TEXT,                           -- Supplier name snapshot
  supplier_tin TEXT,                            -- Supplier TIN snapshot
  supplier_address TEXT,                        -- Supplier address snapshot
  accreditation_number TEXT,                    -- Accreditation # snapshot

  -- Amounts (all in centavos for precision)
  subtotal_amount INTEGER NOT NULL,             -- Subtotal before tax
  vat_amount INTEGER NOT NULL DEFAULT 0,        -- VAT amount (12% of vatable sales)
  vat_exempt_amount INTEGER NOT NULL DEFAULT 0, -- VAT-exempt sales amount
  zero_rated_amount INTEGER NOT NULL DEFAULT 0, -- Zero-rated sales amount
  total_amount INTEGER NOT NULL,                -- Grand total

  -- VAT Rate Snapshot (for historical accuracy)
  vat_rate REAL NOT NULL DEFAULT 0.12,          -- VAT rate at time of transaction (e.g., 0.12 for 12%)

  -- Status & Lifecycle
  status TEXT NOT NULL DEFAULT 'ISSUED',        -- ISSUED, VOIDED, REFUNDED
  voided_at TEXT,                               -- ISO8601 timestamp when voided
  voided_by TEXT,                               -- User ID who voided (supervisor)
  void_reason TEXT,                             -- Reason for voiding

  -- References
  sale_id TEXT,                                 -- Reference to sale transaction (future)
  refund_of_invoice_id TEXT,                    -- If this is a refund, reference to original invoice

  -- Metadata
  created_at TEXT NOT NULL,                     -- ISO8601 timestamp
  created_by TEXT NOT NULL,                     -- User ID who created invoice

  UNIQUE(series_id, invoice_number),            -- Invoice number unique per series
  CHECK (document_type IN ('INVOICE', 'OFFICIAL_RECEIPT')),
  CHECK (vat_type IN ('VAT', 'NON_VAT', 'ZERO_RATED', 'VAT_EXEMPT')),
  CHECK (status IN ('ISSUED', 'VOIDED', 'REFUNDED')),
  CHECK (subtotal_amount >= 0),
  CHECK (vat_amount >= 0),
  CHECK (total_amount >= 0),
  CHECK (vat_rate >= 0 AND vat_rate <= 1)
);

CREATE INDEX IF NOT EXISTS idx_invoices_store_id ON invoices(store_id);
CREATE INDEX IF NOT EXISTS idx_invoices_series_id ON invoices(series_id);
CREATE INDEX IF NOT EXISTS idx_invoices_invoice_number ON invoices(invoice_number);
CREATE INDEX IF NOT EXISTS idx_invoices_transaction_date ON invoices(transaction_date);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_buyer_tin ON invoices(buyer_tin);
CREATE INDEX IF NOT EXISTS idx_invoices_sale_id ON invoices(sale_id);
CREATE INDEX IF NOT EXISTS idx_invoices_refund_of ON invoices(refund_of_invoice_id);

-- ----------------------------------------------------------------------------
-- INVOICE_LINES TABLE (T005)
-- ----------------------------------------------------------------------------
-- Line items for each invoice with product snapshots
-- Snapshots product name, price, and tax at transaction time (immutable)
--
CREATE TABLE IF NOT EXISTS invoice_lines (
  id TEXT PRIMARY KEY,                          -- UUID
  invoice_id TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,

  -- Line Item Identification
  line_number INTEGER NOT NULL,                 -- Sequential line number (1, 2, 3, ...)

  -- Product Snapshot (captured at transaction time, immutable)
  product_id TEXT,                              -- Reference to product (NULL if product deleted)
  product_sku TEXT NOT NULL,                    -- Product SKU snapshot
  product_name TEXT NOT NULL,                   -- Product name snapshot
  product_description TEXT,                     -- Product description snapshot

  -- Quantity & Unit
  quantity REAL NOT NULL,                       -- Quantity sold
  unit TEXT NOT NULL DEFAULT 'pc',              -- Unit of measure (pc, kg, liter, etc.)

  -- Pricing (all in centavos, snapshotted at transaction time)
  unit_price INTEGER NOT NULL,                  -- Price per unit (before tax)
  line_subtotal INTEGER NOT NULL,               -- Line subtotal (quantity * unit_price)
  discount_amount INTEGER NOT NULL DEFAULT 0,   -- Discount applied to this line
  line_total INTEGER NOT NULL,                  -- Line total after discount

  -- Tax Information (snapshotted at transaction time)
  tax_class_id TEXT,                            -- Tax class reference
  tax_rate REAL NOT NULL,                       -- Tax rate at transaction time (e.g., 0.12)
  vat_amount INTEGER NOT NULL DEFAULT 0,        -- VAT amount for this line
  vat_type TEXT NOT NULL DEFAULT 'VAT',         -- VAT, NON_VAT, ZERO_RATED, VAT_EXEMPT

  -- Timestamps
  created_at TEXT NOT NULL,                     -- ISO8601 timestamp

  CHECK (quantity > 0),
  CHECK (unit_price >= 0),
  CHECK (line_subtotal >= 0),
  CHECK (line_total >= 0),
  CHECK (tax_rate >= 0 AND tax_rate <= 1),
  CHECK (vat_type IN ('VAT', 'NON_VAT', 'ZERO_RATED', 'VAT_EXEMPT'))
);

CREATE INDEX IF NOT EXISTS idx_invoice_lines_invoice_id ON invoice_lines(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_lines_product_id ON invoice_lines(product_id);

-- ----------------------------------------------------------------------------
-- UPDATE SCHEMA VERSION
-- ----------------------------------------------------------------------------
UPDATE meta SET value = '1', updated_at = datetime('now') WHERE key = 'schema_version';
