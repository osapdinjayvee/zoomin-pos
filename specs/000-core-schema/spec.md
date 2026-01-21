# Core Schema: System Foundation Tables

**Created**: 2026-01-21
**Status**: Foundation
**Purpose**: Define core tables referenced by all features but not owned by any single feature

## Overview

This document defines the foundational database tables that are referenced across multiple features but do not belong to any specific feature's bounded context. These tables provide the base infrastructure for multi-store, multi-device operation.

## Core Tables

### Stores Table

```sql
CREATE TABLE stores (
  id TEXT PRIMARY KEY,                       -- UUID
  store_name TEXT NOT NULL,
  business_name TEXT NOT NULL,               -- Legal registered name for BIR
  tin TEXT NOT NULL,                         -- Tax Identification Number
  branch_code TEXT,                          -- BIR branch code (e.g., "000", "001")
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  postal_code TEXT,
  phone TEXT,
  email TEXT,
  vat_registered INTEGER NOT NULL DEFAULT 1, -- 0=non-VAT, 1=VAT-registered
  vat_rate INTEGER NOT NULL DEFAULT 12,      -- VAT percentage (default 12%)
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL                   -- ISO8601 timestamp
);

CREATE INDEX idx_stores_tin ON stores(tin);
```

**Usage**: Referenced by all features as `store_id` foreign key for multi-store scoping.

### Devices Table

```sql
CREATE TABLE devices (
  id TEXT PRIMARY KEY,                       -- UUID
  store_id TEXT NOT NULL REFERENCES stores(id),
  device_name TEXT NOT NULL,                 -- User-friendly name (e.g., "Register 1", "Handheld A")
  device_type TEXT NOT NULL,                 -- 'REGISTER', 'HANDHELD', 'BACKOFFICE', 'KIOSK'
  terminal_number TEXT,                      -- Physical terminal identifier
  mac_address TEXT,                          -- Network identifier
  is_active INTEGER NOT NULL DEFAULT 1,      -- 0=disabled, 1=active
  last_sync_at TEXT,                         -- ISO8601 timestamp of last sync
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                  -- ISO8601 timestamp
  UNIQUE(store_id, terminal_number)          -- Terminal number unique per store
);

CREATE INDEX idx_devices_store_id ON devices(store_id);
CREATE INDEX idx_devices_device_type ON devices(device_type);
CREATE INDEX idx_devices_is_active ON devices(is_active);
```

**Usage**: Referenced by sales, shifts, audit ledger as `device_id` for device-level tracking.

### Settings Table

```sql
CREATE TABLE settings (
  id TEXT PRIMARY KEY,                       -- UUID
  store_id TEXT REFERENCES stores(id),       -- NULL for global settings
  setting_key TEXT NOT NULL,                 -- Hierarchical key (e.g., "invoice.series.default")
  setting_value TEXT NOT NULL,               -- JSON-encoded value
  setting_type TEXT NOT NULL,                -- 'STRING', 'NUMBER', 'BOOLEAN', 'JSON'
  description TEXT,                          -- Human-readable description
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                  -- ISO8601 timestamp
  UNIQUE(store_id, setting_key)              -- One value per key per store (NULL store_id = global)
);

CREATE INDEX idx_settings_store_id ON settings(store_id);
CREATE INDEX idx_settings_key ON settings(setting_key);
```

**Usage**: Stores configuration values that don't fit into feature-specific tables (e.g., receipt template preferences, audit verification timestamps).

### Meta Table (Schema Versioning)

```sql
CREATE TABLE meta (
  key TEXT PRIMARY KEY,                      -- Meta key (e.g., "schema_version", "genesis_hash")
  value TEXT NOT NULL,                       -- Meta value
  updated_at TEXT NOT NULL                   -- ISO8601 timestamp
);

-- Initialize with required keys
INSERT INTO meta (key, value, updated_at) VALUES
  ('schema_version', '1', datetime('now')),
  ('audit_genesis_hash', '5f3d8b2a1c9e7f4a6b8d0e2f1a3c5b7d9e0f2a4c6b8d0e2f1a3c5b7d9e0f2a4c', datetime('now')),
  ('last_verification_timestamp', '', datetime('now'));
```

**Usage**: Schema migration tracking and audit ledger initialization.

## Relationships

All features reference these tables:
- **Feature 001-015**: All reference `stores(id)` via `store_id`
- **Features 002, 004, 007**: Reference `devices(id)` via `device_id`
- **Features 002, 014**: Use `meta` table for audit verification tracking

## Migration Strategy

This core schema must be created **before any feature-specific tables** during initial database setup.

**Migration Order**:
1. Create `stores` table
2. Insert initial store record
3. Create `devices` table
4. Insert initial device record
5. Create `settings` table
6. Create `meta` table with genesis values
7. Proceed with feature-specific table creation (001-015)

## Implementation Location

**Recommended**: `src/infrastructure/database/schema/000-core.sql`

This ensures core tables are created in the correct order during database initialization.
