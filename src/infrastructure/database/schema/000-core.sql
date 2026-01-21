-- ============================================================================
-- ZoomIn POS: Core Schema (000)
-- ============================================================================
-- This file contains the foundational database tables required by all features.
-- These tables must be created BEFORE any feature-specific tables.
--
-- Tables:
--   - stores: Multi-store support with BIR compliance fields
--   - devices: Device/terminal registry for audit trail
--   - settings: Key-value configuration storage
--   - meta: Schema versioning and system metadata
--
-- Created: 2026-01-21
-- ============================================================================

-- ----------------------------------------------------------------------------
-- STORES TABLE
-- ----------------------------------------------------------------------------
-- Stores business information for each store/branch location.
-- Required for BIR compliance (TIN, branch code, VAT registration).
--
CREATE TABLE IF NOT EXISTS stores (
  id TEXT PRIMARY KEY,                       -- UUID
  store_name TEXT NOT NULL,                  -- Display name
  business_name TEXT NOT NULL,               -- Legal registered name for BIR
  tin TEXT NOT NULL,                         -- Tax Identification Number
  branch_code TEXT,                          -- BIR branch code (e.g., "000", "001")
  address TEXT NOT NULL,                     -- Street address
  city TEXT NOT NULL,                        -- City
  postal_code TEXT,                          -- Postal/ZIP code
  phone TEXT,                                -- Contact phone
  email TEXT,                                -- Contact email
  vat_registered INTEGER NOT NULL DEFAULT 1, -- 0=non-VAT, 1=VAT-registered
  vat_rate INTEGER NOT NULL DEFAULT 12,      -- VAT percentage (default 12%)
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL                   -- ISO8601 timestamp
);

CREATE INDEX IF NOT EXISTS idx_stores_tin ON stores(tin);

-- ----------------------------------------------------------------------------
-- DEVICES TABLE
-- ----------------------------------------------------------------------------
-- Registers all devices/terminals for audit trail and device-level tracking.
--
CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,                       -- UUID
  store_id TEXT NOT NULL REFERENCES stores(id),
  device_name TEXT NOT NULL,                 -- User-friendly name (e.g., "Register 1")
  device_type TEXT NOT NULL,                 -- 'REGISTER', 'HANDHELD', 'BACKOFFICE', 'KIOSK'
  terminal_number TEXT,                      -- Physical terminal identifier
  mac_address TEXT,                          -- Network identifier
  is_active INTEGER NOT NULL DEFAULT 1,      -- 0=disabled, 1=active
  last_sync_at TEXT,                         -- ISO8601 timestamp of last sync
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                  -- ISO8601 timestamp
  UNIQUE(store_id, terminal_number)          -- Terminal number unique per store
);

CREATE INDEX IF NOT EXISTS idx_devices_store_id ON devices(store_id);
CREATE INDEX IF NOT EXISTS idx_devices_device_type ON devices(device_type);
CREATE INDEX IF NOT EXISTS idx_devices_is_active ON devices(is_active);

-- ----------------------------------------------------------------------------
-- SETTINGS TABLE
-- ----------------------------------------------------------------------------
-- Key-value store for application configuration.
-- Supports both global settings (store_id=NULL) and store-specific settings.
--
CREATE TABLE IF NOT EXISTS settings (
  id TEXT PRIMARY KEY,                       -- UUID
  store_id TEXT REFERENCES stores(id),       -- NULL for global settings
  setting_key TEXT NOT NULL,                 -- Hierarchical key (e.g., "invoice.series.default")
  setting_value TEXT NOT NULL,               -- JSON-encoded value
  setting_type TEXT NOT NULL,                -- 'STRING', 'NUMBER', 'BOOLEAN', 'JSON'
  description TEXT,                          -- Human-readable description
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                  -- ISO8601 timestamp
  UNIQUE(store_id, setting_key)              -- One value per key per store
);

CREATE INDEX IF NOT EXISTS idx_settings_store_id ON settings(store_id);
CREATE INDEX IF NOT EXISTS idx_settings_key ON settings(setting_key);

-- ----------------------------------------------------------------------------
-- META TABLE
-- ----------------------------------------------------------------------------
-- System metadata including schema version and audit initialization.
--
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,                      -- Meta key (e.g., "schema_version")
  value TEXT NOT NULL,                       -- Meta value
  updated_at TEXT NOT NULL                   -- ISO8601 timestamp
);

-- Initialize meta table with required keys
INSERT OR IGNORE INTO meta (key, value, updated_at) VALUES
  ('schema_version', '1', datetime('now')),
  ('audit_genesis_hash', '5f3d8b2a1c9e7f4a6b8d0e2f1a3c5b7d9e0f2a4c6b8d0e2f1a3c5b7d9e0f2a4c', datetime('now')),
  ('last_verification_timestamp', '', datetime('now')),
  ('onboarding_completed', '0', datetime('now'));
