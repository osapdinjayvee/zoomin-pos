# Data Model (SQLite)

This project is **offline-first**, so the local database is the primary source of truth.

## 1. Database technology choices

### Recommended: SQLite everywhere
- Electron: SQLite via Node (e.g., `better-sqlite3` or `sqlite3`)
- Capacitor: SQLite via a Capacitor SQLite plugin
- Benefits:
  - transactions, constraints, indexes
  - fast local reads (important for cashier UX)
  - portable backups (single file + attachments)

### ORM / query layer options
- Drizzle ORM (TypeScript-first, good SQLite support)
- Kysely (query builder)
- “SQL-first” with a small repository layer

Recommendation: **SQL-first or Drizzle**. Keep schema explicit.

---

## 2. Data model principles

- **Everything is scoped to a Store/Branch** (`store_id`) unless truly global.
- Financially sensitive records are:
  - immutable after posting, or
  - corrected via **adjustments** with audit trails.
- Every major action creates an **audit/ledger entry**.

---

## 3. Core entities

### 3.1 Organization & Stores

- `orgs` (optional if single org)
- `stores` (branches)
- `devices` (cashier terminal / mobile device)
- `users`, `roles`, `permissions`

### 3.2 Catalog

- `products`, `product_barcodes`
- `categories`, `brands`
- `tax_classes`
- `price_lists`, `price_list_items`

### 3.3 Inventory

- `inventory_locations` (e.g., store floor, backroom)
- `stock_movements` (source of truth for stock)
- `stock_balances` (optional denormalized snapshot for fast queries)

### 3.4 Sales

- `sales` (header)
- `sale_lines`
- `sale_payments`
- `sale_discounts` (optional)
- `sale_taxes` (optional if you store computed tax breakdown)

### 3.5 Cash management

- `shifts`
- `shift_events` (cash in/out, payouts, etc.)

### 3.6 Fiscal / BIR layer (PH)

- `fiscal_machine_profiles` (PTU/MIN/serial/accreditation/ATG)
- `invoice_series`
- `invoices`
- `invoice_lines`
- `fiscal_journal_entries` (eSales Journal / Z-reading exports)
- `z_readings`
- `audit_ledger` (append-only)

### 3.7 Sync (phase 2)

- `sync_outbox` (records pending upload)
- `sync_state` (last applied cursor per remote)
- `entity_versions` (optional optimistic concurrency)

---

## 4. ER diagram (Mermaid)

```mermaid
erDiagram
  STORES ||--o{ DEVICES : has
  STORES ||--o{ USERS : employs
  USERS }o--o{ ROLES : assigned
  ROLES }o--o{ PERMISSIONS : grants

  STORES ||--o{ PRODUCTS : sells
  PRODUCTS ||--o{ PRODUCT_BARCODES : has
  PRODUCTS }o--|| TAX_CLASSES : taxed_by
  PRODUCTS }o--|| CATEGORIES : categorized_as
  PRODUCTS }o--|| BRANDS : branded_as

  STORES ||--o{ STOCK_MOVEMENTS : records
  PRODUCTS ||--o{ STOCK_MOVEMENTS : moved
  STORES ||--o{ STOCK_BALANCES : snapshots
  PRODUCTS ||--o{ STOCK_BALANCES : balance_of

  STORES ||--o{ SHIFTS : runs
  USERS ||--o{ SHIFTS : opens
  SHIFTS ||--o{ SHIFT_EVENTS : logs

  STORES ||--o{ SALES : makes
  USERS ||--o{ SALES : cashier
  SALES ||--o{ SALE_LINES : contains
  SALES ||--o{ SALE_PAYMENTS : paid_by

  STORES ||--|| FISCAL_MACHINE_PROFILES : fiscal_profile
  STORES ||--o{ INVOICE_SERIES : uses
  INVOICE_SERIES ||--o{ INVOICES : generates
  INVOICES ||--o{ INVOICE_LINES : contains
  INVOICES ||--o{ FISCAL_JOURNAL_ENTRIES : journaling
  STORES ||--o{ Z_READINGS : closes_day
  STORES ||--o{ AUDIT_LEDGER : audit_events
```

---

## 5. Suggested schema (DDL)

> This is a **starting point**. Adapt to your exact workflow.
> Use `TEXT` for UUIDs and ISO timestamps for simplicity.

### 5.1 Meta

```sql
CREATE TABLE meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
```

### 5.2 Stores and devices

```sql
CREATE TABLE stores (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  legal_name TEXT NOT NULL,
  tin TEXT,
  vat_status TEXT NOT NULL,          -- e.g., VAT, NON_VAT
  address TEXT NOT NULL,
  branch_code TEXT,                  -- 5-digit, if applicable
  currency TEXT NOT NULL DEFAULT 'PHP',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE devices (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  name TEXT NOT NULL,
  device_type TEXT NOT NULL,         -- DESKTOP, MOBILE
  device_fingerprint TEXT NOT NULL,  -- hash for licensing and sync identity
  last_seen_at TEXT,
  created_at TEXT NOT NULL
);
```

### 5.3 Users and permissions

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  username TEXT NOT NULL,
  display_name TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  UNIQUE(store_id, username)
);

CREATE TABLE roles (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  name TEXT NOT NULL,
  UNIQUE(store_id, name)
);

CREATE TABLE permissions (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,         -- e.g., SALE_VOID, DISCOUNT_OVERRIDE
  description TEXT NOT NULL
);

CREATE TABLE user_roles (
  user_id TEXT NOT NULL REFERENCES users(id),
  role_id TEXT NOT NULL REFERENCES roles(id),
  PRIMARY KEY(user_id, role_id)
);

CREATE TABLE role_permissions (
  role_id TEXT NOT NULL REFERENCES roles(id),
  permission_id TEXT NOT NULL REFERENCES permissions(id),
  PRIMARY KEY(role_id, permission_id)
);
```

### 5.4 Catalog

```sql
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  name TEXT NOT NULL,
  parent_id TEXT REFERENCES categories(id),
  UNIQUE(store_id, name)
);

CREATE TABLE brands (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  name TEXT NOT NULL,
  UNIQUE(store_id, name)
);

CREATE TABLE tax_classes (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  code TEXT NOT NULL,                -- VAT, VAT_EXEMPT, ZERO_RATED, NON_VAT, etc.
  rate REAL NOT NULL,                -- 0.12 for VAT, etc.
  display_name TEXT NOT NULL,
  UNIQUE(store_id, code)
);

CREATE TABLE products (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  sku TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  category_id TEXT REFERENCES categories(id),
  brand_id TEXT REFERENCES brands(id),
  tax_class_id TEXT REFERENCES tax_classes(id),
  unit TEXT NOT NULL DEFAULT 'pc',
  price REAL NOT NULL,
  cost REAL NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(store_id, sku)
);

CREATE TABLE product_barcodes (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id),
  barcode TEXT NOT NULL,
  UNIQUE(product_id, barcode),
  UNIQUE(barcode) -- optional: if barcode globally unique within store, enforce differently
);
```

### 5.5 Inventory

```sql
CREATE TABLE inventory_locations (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  name TEXT NOT NULL,
  kind TEXT NOT NULL,                -- FLOOR, BACKROOM, WAREHOUSE
  UNIQUE(store_id, name)
);

CREATE TABLE stock_movements (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  product_id TEXT NOT NULL REFERENCES products(id),
  location_id TEXT REFERENCES inventory_locations(id),
  movement_type TEXT NOT NULL,        -- SALE, RETURN, RECEIVE, TRANSFER_OUT, TRANSFER_IN, ADJUST
  quantity REAL NOT NULL,
  unit_cost REAL,
  reference_type TEXT,               -- SALE_ID, PO_ID, TRANSFER_ID, etc
  reference_id TEXT,
  reason_code TEXT,
  created_by_user_id TEXT REFERENCES users(id),
  created_at TEXT NOT NULL
);

-- Optional denormalized snapshot for speed
CREATE TABLE stock_balances (
  store_id TEXT NOT NULL REFERENCES stores(id),
  product_id TEXT NOT NULL REFERENCES products(id),
  location_id TEXT REFERENCES inventory_locations(id),
  quantity REAL NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY(store_id, product_id, location_id)
);
```

### 5.6 Sales

```sql
CREATE TABLE sales (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  device_id TEXT NOT NULL REFERENCES devices(id),
  cashier_user_id TEXT NOT NULL REFERENCES users(id),

  status TEXT NOT NULL,              -- DRAFT, PAID, VOIDED, REFUNDED
  sale_type TEXT NOT NULL,           -- SALE, RETURN, EXCHANGE

  subtotal REAL NOT NULL,
  discount_total REAL NOT NULL,
  tax_total REAL NOT NULL,
  total REAL NOT NULL,

  customer_id TEXT,                  -- optional (v1+)
  notes TEXT,

  opened_at TEXT NOT NULL,
  completed_at TEXT,

  -- fiscal linkage (invoice)
  invoice_id TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE sale_lines (
  id TEXT PRIMARY KEY,
  sale_id TEXT NOT NULL REFERENCES sales(id),
  product_id TEXT NOT NULL REFERENCES products(id),
  description TEXT NOT NULL,         -- snapshot of product name at time of sale
  quantity REAL NOT NULL,
  unit_price REAL NOT NULL,
  discount_amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  line_total REAL NOT NULL,
  tax_class_id TEXT REFERENCES tax_classes(id),
  created_at TEXT NOT NULL
);

CREATE TABLE sale_payments (
  id TEXT PRIMARY KEY,
  sale_id TEXT NOT NULL REFERENCES sales(id),
  payment_method TEXT NOT NULL,      -- CASH, CARD, EWALLET, etc.
  amount REAL NOT NULL,
  reference TEXT,                    -- terminal ref, last4, gcash ref, etc.
  created_at TEXT NOT NULL
);
```

### 5.7 Shifts & cash events

```sql
CREATE TABLE shifts (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  device_id TEXT NOT NULL REFERENCES devices(id),
  cashier_user_id TEXT NOT NULL REFERENCES users(id),
  opened_at TEXT NOT NULL,
  closed_at TEXT,
  opening_cash REAL NOT NULL,
  closing_cash_counted REAL,
  expected_cash REAL,
  cash_variance REAL,
  status TEXT NOT NULL               -- OPEN, CLOSED
);

CREATE TABLE shift_events (
  id TEXT PRIMARY KEY,
  shift_id TEXT NOT NULL REFERENCES shifts(id),
  event_type TEXT NOT NULL,          -- CASH_IN, CASH_OUT, PAYOUT, CASH_DROP
  amount REAL NOT NULL,
  reason TEXT,
  approved_by_user_id TEXT REFERENCES users(id),
  created_at TEXT NOT NULL
);
```

### 5.8 Fiscal / PH BIR

```sql
CREATE TABLE fiscal_machine_profiles (
  store_id TEXT PRIMARY KEY REFERENCES stores(id),

  -- BIR / PTU info
  ptu_number TEXT,
  ptu_date_issued TEXT,
  machine_identification_number TEXT,  -- MIN
  brand TEXT,
  model TEXT,
  serial_number TEXT,

  -- For software / cloned machines
  software_license_number TEXT,

  -- Supplier accreditation info (per accreditation rules)
  supplier_name TEXT,
  supplier_address TEXT,
  supplier_tin_branch_code TEXT,       -- includes 5-digit branch code where applicable
  supplier_accreditation_number TEXT,
  supplier_accreditation_date_issued TEXT,
  supplier_accreditation_valid_until TEXT,

  -- If subscription-based e-invoicing/receipting uses ATG
  atg_control_number TEXT,

  updated_at TEXT NOT NULL
);

CREATE TABLE invoice_series (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  series_name TEXT NOT NULL,           -- e.g., "MAIN", "CASH", "SERVICE"
  prefix TEXT,                         -- optional
  next_number INTEGER NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  UNIQUE(store_id, series_name)
);

CREATE TABLE invoices (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  series_id TEXT NOT NULL REFERENCES invoice_series(id),
  invoice_number TEXT NOT NULL,        -- formatted (prefix+number)
  invoice_date TEXT NOT NULL,
  buyer_name TEXT,
  buyer_tin TEXT,
  buyer_address TEXT,
  vat_status TEXT NOT NULL,            -- VAT / NON_VAT
  subtotal REAL NOT NULL,
  discount_total REAL NOT NULL,
  tax_total REAL NOT NULL,
  total REAL NOT NULL,
  linked_sale_id TEXT,                 -- sale that generated this invoice
  status TEXT NOT NULL,                -- ISSUED, VOIDED, ADJUSTED
  issued_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(store_id, invoice_number)
);

CREATE TABLE invoice_lines (
  id TEXT PRIMARY KEY,
  invoice_id TEXT NOT NULL REFERENCES invoices(id),
  product_id TEXT REFERENCES products(id),
  description TEXT NOT NULL,
  quantity REAL NOT NULL,
  unit_price REAL NOT NULL,
  discount_amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  line_total REAL NOT NULL
);

-- Append-only audit ledger (hash chain can be added)
CREATE TABLE audit_ledger (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  device_id TEXT NOT NULL REFERENCES devices(id),
  actor_user_id TEXT REFERENCES users(id),

  event_type TEXT NOT NULL,            -- SALE_PAID, SALE_VOIDED, SHIFT_OPENED, etc.
  entity_type TEXT,
  entity_id TEXT,

  payload_json TEXT NOT NULL,
  prev_hash TEXT,
  hash TEXT,
  created_at TEXT NOT NULL
);

-- Z-reading summary (end-of-day)
CREATE TABLE z_readings (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  device_id TEXT REFERENCES devices(id),
  z_date TEXT NOT NULL,                -- date covered
  generated_at TEXT NOT NULL,
  totals_json TEXT NOT NULL            -- store totals, tax breakdown, tender totals
);

-- Journal entries / exports
CREATE TABLE fiscal_journal_entries (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  invoice_id TEXT REFERENCES invoices(id),
  journal_type TEXT NOT NULL,          -- ESALES, ZREADING, AUDIT_EXPORT
  payload_text TEXT NOT NULL,          -- text file lines or structured JSON
  created_at TEXT NOT NULL
);
```

### 5.9 Sync outbox (phase 2)

```sql
CREATE TABLE sync_outbox (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  device_id TEXT NOT NULL REFERENCES devices(id),
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  operation TEXT NOT NULL,             -- UPSERT, DELETE
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  uploaded_at TEXT
);

CREATE INDEX idx_sync_outbox_uploaded ON sync_outbox(uploaded_at);
```

---

## 6. Notes on computed values

- `sales.subtotal`, `tax_total`, etc. are stored as **snapshots** for reporting and audit.
- Recompute in code at time of sale and persist results, do not rely on derived queries for fiscal values.

---

## 7. Migration strategy

- Store current schema version in `meta`.
- Apply migration scripts in order.
- Use additive changes; avoid destructive changes to fiscal tables.
- If you must change structure, migrate old data forward and keep archival columns.

