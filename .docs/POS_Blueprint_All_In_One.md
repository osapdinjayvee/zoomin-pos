---

# FILE: README.md

# Offline‑First Retail POS (Vue + Electron + Capacitor) — Project Docs

These docs are a **build guide + product specification** for a modern, offline‑first retail Point‑of‑Sale (POS) application built with:

- **Vue 3** (Composition API + TypeScript)
- **Electron** (desktop: Windows/macOS/Linux)
- **Capacitor** (mobile: Android/iOS)
- **SQLite** local database (offline‑first)
- Optional **cloud sync** (phase 2)

The documentation is written so you can implement it “with AI” (and/or with a team) with minimal ambiguity: it includes **UI/UX specs, workflows, database schema, architecture, security, sync design, and Philippines BIR compliance guidance**.

> ⚠️ **Important (BIR / legal):** These docs are **engineering guidance**, not legal advice. BIR compliance typically requires **process steps** (e.g., accreditation/registration/PTU/ATP/ATG) and often depends on taxpayer type and current BIR issuances. Use the compliance chapter as a build target, and validate details with your tax counsel and the BIR/RDO before production deployment.

---

## How to use these docs

1. Start with **Product Vision** → **Requirements** → **Architecture**.
2. Use **UI/UX** + **Workflows** to build screens and flows.
3. Implement **Data Model** and **Core Domain Modules**.
4. Implement **Printing + Fiscal module** (BIR) early (it affects data integrity).
5. Add **Sync** later without rewriting the app (offline‑first from day 1).

---

## Documentation map

- **00-product-vision.md** — target users, differentiators, plan & licensing model
- **01-requirements.md** — functional + non-functional requirements (MVP → v1 → v2)
- **02-architecture.md** — monorepo, modules, offline‑first architecture, plugin strategy
- **03-data-model.md** — SQLite schema + ERD + constraints + migrations
- **04-ui-ux.md** — POS UI layout, keyboard flows, mobile adaptations, accessibility
- **05-workflows.md** — sale/return/exchange, shift management, inventory, approvals
- **06-bir-compliance-ph.md** — BIR-ready fiscal design + printing requirements + auditability
- **07-sync-and-api.md** — future cloud sync, conflict resolution, APIs, device identity
- **08-security-and-audit.md** — roles, permissions, encryption, tamper evidence, audit logs
- **09-printing-and-peripherals.md** — ESC/POS, PDF, barcode scanners, cash drawer, etc.
- **10-licensing-and-plans.md** — base vs one-time vs monthly vs yearly plans (offline-safe)
- **11-dev-setup.md** — tooling, repo bootstrap, build commands
- **12-testing-and-quality.md** — unit/integration/e2e, fiscal test cases, performance
- **13-deployment-and-ops.md** — installers, updates, backups, telemetry (opt-in)
- **14-roadmap.md** — suggested phasing and backlog

---

## Guiding principles

- **Offline first:** A store can operate for days with no internet.
- **Fast cashier UX:** Designed for keyboard + barcode scanning.
- **Data integrity:** Financial records are append-only and tamper-evident.
- **Compliance-oriented:** Receipt/invoice generation is deterministic and auditable.
- **Extensible:** Integrations (payments, e-commerce, accounting, loyalty) are plugins.

---

## Repository structure (recommended)

See `02-architecture.md` for details, but the proposed structure is:

```
repo/
  apps/
    desktop/        # Electron app
    mobile/         # Capacitor app
    web-admin/      # optional admin portal
  packages/
    core/           # business rules, use-cases, domain models
    db/             # schema, migrations, repositories
    ui/             # shared components + design system
    fiscal-ph/      # PH BIR fiscal layer (printing, sequences, journals)
    sync/           # optional sync client
    integrations/   # printer, scanner, payments, etc.
  docs/             # (these docs)
```

---

## What “advanced” means in this POS

This spec intentionally goes beyond typical POS apps by adding:

- **Event/audit ledger** for every financial action (sale, void, refund, cash in/out)
- **Tamper-evident hashing chain** for fiscal logs
- **Offline licensing** with grace periods and device binding
- **Sync-ready change tracking** without requiring always-online architecture
- **Keyboard-first** cashier UX (rapid scanning, minimal mouse use)
- **Approval workflows** (discount overrides, void permissions, returns policy)
- **Resilient inventory** (stock movements, transfers, adjustments, shrinkage reasons)

---

## Start here

1) Read **00-product-vision.md**  
2) Then **01-requirements.md**  
3) Then implement the skeleton from **11-dev-setup.md** and **02-architecture.md**.





---

# FILE: 00-product-vision.md

# Product Vision

## One-liner

An **offline‑first** retail POS for the Philippines that is **fast for cashiers**, **audit‑proof for owners**, and **BIR‑ready by design**, with optional cloud sync and multi-branch.

## Target users

### Primary
- Small-to-medium retail stores (grocery, convenience, specialty retail)
- Multi-branch businesses needing consistent pricing/inventory rules
- Businesses with unreliable internet connectivity

### Secondary
- Distributors with roving sales
- Pop-up / event sellers (mobile register mode)
- Franchises needing consistent operations and reporting

## Business goals

- Reduce cashier time per transaction (scan → tender → print in < 10 seconds)
- Prevent fraud and accidental loss with audit trails and approvals
- Provide daily/weekly profitability and inventory visibility
- Make BIR compliance **a product capability**, not a custom project

## Key differentiators vs typical POS

1. **Offline-first by default**
   - Every operation works without internet.
   - Sync is additive, not required.

2. **Fiscal-grade integrity**
   - Append-only ledger for all cash and sales events.
   - Tamper-evident hashes to detect data manipulation.

3. **BIR readiness + accreditation pathway**
   - Receipt/invoice templates designed to include needed info
   - Support for **PTU/ATP/ATG** metadata, machine IDs, series controls
   - Journals and Z-reading compatible export strategies

4. **Keyboard + scanner optimized UX**
   - Full cashier flow without mouse
   - Barcode scanning, PLU, quick keys, and power search

5. **Modular architecture**
   - Core POS stable; integrations are plugins (printers, payments, e-commerce, accounting).
   - Clear boundaries: UI ↔ use-cases ↔ repositories ↔ DB.

6. **Plan + licensing model built in**
   - Base/offline plan
   - One-time license plan
   - Monthly and yearly subscriptions
   - All plans remain usable offline with grace rules

## Product scope

### MVP (single store, offline)
- Register: products, cart, discounts, payments, receipts/invoices
- Inventory: stock on hand, receiving, adjustments
- Cash management: open/close shift, cash in/out, drawer count
- Users + roles: cashier vs supervisor vs owner
- Reports: daily sales, cashier totals, end-of-day summary
- Backups: local export + restore

### V1 (multi-store, advanced ops)
- Multi-branch: price lists, inventory transfers, purchase orders
- Customer: loyalty, store credit, customer pricing tiers
- Promotions engine: bundles, mix-and-match, scheduled promos
- Advanced reporting: margin, inventory valuation, shrinkage analytics
- Device integration: customer display, scales (if needed)

### V2 (cloud + sync)
- Optional cloud sync to central server
- Web admin portal (inventory, prices, branches, staff, analytics)
- Multi-device per branch with conflict resolution
- Optional e-commerce integration

## Pricing / plans (concept)

> You can rename these tiers later. The important part is **licensing mechanics**.

- **Base (offline only)**  
  - Local-only database
  - Manual backup/export
  - No sync, limited integrations

- **One-time (perpetual license)**  
  - Everything in Base
  - Advanced reports + integrations pack
  - Offline license verification (no forced online login)

- **Monthly subscription**  
  - Sync enabled
  - Priority support / updates
  - Managed cloud (optional)

- **Yearly subscription**  
  - Same as monthly, discounted
  - Multi-branch analytics pack

## Success metrics

- Checkout time per transaction
- Voids/refunds frequency and reasons
- Shrinkage reduction
- Inventory accuracy (% variance from physical count)
- Uptime (offline reliability)
- Audit integrity (ability to reconstruct sales day with journals)

## Non-goals (for first release)

- Full accounting system replacement (we integrate/export instead)
- Payment acquiring (we integrate with terminals/providers where possible)
- Complex restaurant table management (different vertical)





---

# FILE: 01-requirements.md

# Requirements

## 1. Functional requirements

### 1.1 POS Register (Sales)

**Core:**
- Scan/search products and add to cart
- Cart line operations:
  - quantity change (±, set)
  - line discount (amount/%), with permission rules
  - line notes (optional)
- Cart operations:
  - cart discount (amount/%)
  - hold/suspend sale
  - recall sale
  - void/cancel sale (pre-payment)
- Tendering:
  - cash
  - card (manual entry / terminal integration placeholder)
  - e-wallet (manual reference / QR integration placeholder)
  - split payments (e.g., cash + card)
  - tips/service charge (optional; configurable)
- Receipt/Invoice output:
  - thermal printer (ESC/POS)
  - PDF/email (phase 2)
- Returns/Refunds:
  - return by receipt/invoice lookup
  - return without receipt (policy-gated)
  - exchange flow (return + sale)
  - partial returns
  - refund to original tender where possible

**Speed requirements (desktop):**
- Keyboard-driven navigation
- Barcode input acts as global “add item”
- Any cashier action should be <= 2 keystrokes when possible

### 1.2 Product Catalog

- Products with:
  - SKU (unique)
  - barcode(s) (optional multiple)
  - name
  - description
  - category/brand
  - unit of measure
  - price
  - cost
  - tax class (VAT/Non-VAT / exemptions)
  - active/inactive
- Variants (optional):
  - size/color matrix
- Composite/bundled products:
  - kit components with stock decrement rules

### 1.3 Inventory

- Stock on hand per store/warehouse
- Stock movements:
  - receiving (purchase/GRN)
  - sales decrement
  - returns increment
  - transfers (out/in)
  - adjustments (damage, shrinkage, recount)
- Stock counts:
  - cycle count
  - full physical count
  - variance reporting
- Low stock alerts

### 1.4 Purchasing & Suppliers (v1+)

- Suppliers
- Purchase orders (PO)
- Receiving against PO
- Supplier invoices (internal tracking)
- Cost updates (average cost or FIFO policy)

### 1.5 Customers (v1+)

- Customer profiles
- Loyalty points or tiers
- Store credit
- Customer purchase history
- Optional customer invoicing data (name, TIN, address)

### 1.6 Cash management / Shifts

- Shift open:
  - starting cash
  - cashier login
- Cash in/out:
  - reasons
  - supervisor approval (configurable)
- Shift close:
  - counted cash
  - expected cash
  - variance
  - cashier summary report
- End-of-day:
  - daily totals
  - Z-reading style summary (fiscal module)
  - export reports

### 1.7 Users, Roles, Permissions

- Users with PIN login (fast)
- Role-based permissions:
  - cashier
  - supervisor
  - manager
  - owner/admin
- Granular permissions:
  - apply discount above threshold
  - void sale
  - refund without receipt
  - edit product price at register
  - reopen closed shift
  - export data

### 1.8 Reporting

Minimum:
- Daily sales report (gross/net, tax, discounts)
- Tender summary (cash/card/e-wallet)
- Top products
- Inventory valuation (basic)
- Cashier performance

Advanced (v1+):
- Margin and profit
- Basket analysis
- Promotion effectiveness
- Shrinkage and variance
- Multi-branch comparisons

### 1.9 Settings & Configuration

- Store profile:
  - registered name, trade name
  - address
  - TIN
  - VAT status
  - branch codes
- Tax settings:
  - VAT rate (default 12%, configurable)
  - exemptions and special discounts
- Receipt/invoice templates:
  - header/footer
  - legal lines (BIR)
- Devices:
  - printers
  - cash drawer
  - scanners
- Backup:
  - scheduled local backup
  - manual export

### 1.10 BIR compliance (Philippines)

This is a **first-class requirement**:
- System must support:
  - invoice/receipt formats with required fields
  - invoice numbering and series rules
  - storage of PTU/ATP/ATG metadata and printing it on outputs
  - ability to generate and export required journals and Z-reading data
  - audit logs that detect tampering
- Compliance is described in `06-bir-compliance-ph.md`.

### 1.11 Offline sync (phase 2)

- Device registration and identity
- Local change tracking and conflict handling
- Branch-level replication
- Server admin APIs

---

## 2. Non-functional requirements

### 2.1 Offline-first reliability

- Works without internet:
  - Sales, refunds, inventory, shifts, reporting, printing
- Local DB must support:
  - atomic transactions
  - fast queries
  - migration path
- Sync must never block local operations.

### 2.2 Performance

- Register UI must feel “instant”.
- Targets (desktop):
  - product scan → added to cart: < 100ms typical
  - tender finalize (cash) → print: < 2s typical

### 2.3 Security

- No card data storage (unless PCI-certified path exists)
- Data at rest encryption (store secrets carefully)
- Role-based access for sensitive actions
- Audit logs are append-only

### 2.4 Maintainability

- Clear module boundaries
- TypeScript everywhere
- Use cases are testable without UI

### 2.5 Portability

- Same core business logic shared across:
  - Electron desktop
  - Capacitor mobile
- Platform-specific code isolated behind interfaces

### 2.6 Observability

- Structured logs (local)
- Exportable diagnostics bundle (for support)
- Crash reporting (opt-in)

---

## 3. Constraints & assumptions

- Initial release focuses on **retail**, not restaurants.
- Payment integrations may start as “manual” and later integrate with providers.
- Compliance is a combination of **software features** + **BIR processes**.

---

## 4. Definition of Done (DoD)

A feature is “done” when:
- It has UI and domain logic
- It persists correctly in local DB
- It writes appropriate audit entries
- It is covered by tests
- It works offline
- It follows the permission model
- It supports export/backup where relevant





---

# FILE: 02-architecture.md

# Architecture

## 1. High-level architecture

### 1.1 Components

- **Desktop app (Electron + Vue)**
  - Best for cashier stations (scanner + printer + cash drawer)
  - Local SQLite database
  - Local device integrations via Node (USB/HID/printers)

- **Mobile app (Capacitor + Vue)**
  - Best for roving sales, stock counts, handheld receiving
  - Local SQLite database (Capacitor SQLite plugin)
  - Bluetooth printing (optional)

- **Shared core packages (TypeScript)**
  - Domain models and use-cases
  - Validation rules
  - Tax and pricing engine
  - Fiscal/ledger module

- **Optional cloud sync service (phase 2)**
  - API gateway
  - Auth and licensing
  - Branch-level replication and reporting

### 1.2 Architecture diagram (concept)

```mermaid
flowchart LR
  subgraph Clients
    D[Desktop (Electron)] -->|Use-cases| C[Core TS Packages]
    M[Mobile (Capacitor)] -->|Use-cases| C
  end

  C --> R[Repositories]
  R --> LDB[(Local SQLite)]

  subgraph Optional Cloud (Phase 2)
    SYNC[Sync API] --> CDB[(Cloud DB)]
    SYNC --> LIC[Licensing]
    SYNC --> REP[Reporting/Analytics]
  end

  D -. when enabled .-> SYNC
  M -. when enabled .-> SYNC
```

---

## 2. Monorepo setup

Use a monorepo so you can share 80–90% of code between desktop and mobile.

### 2.1 Recommended tools
- Node.js LTS
- pnpm (or npm workspaces)
- TypeScript
- Vite
- ESLint + Prettier
- Vitest for unit tests
- Playwright for e2e (desktop/web)

### 2.2 Proposed workspace layout

```
repo/
  apps/
    desktop/
    mobile/
    web-admin/ (optional)
  packages/
    core/
    db/
    ui/
    fiscal-ph/
    integrations/
    sync/
  docs/
```

---

## 3. Layered design

### 3.1 Layers

1) **UI layer**
- Vue components, pages, view models (Pinia stores)
- No direct DB calls

2) **Use-case layer (application services)**
- “PerformSale”, “OpenShift”, “ReceiveStock”, etc.
- Orchestrates domain logic + repositories

3) **Domain layer**
- Entities, value objects
- Pricing/tax rules
- Validation and invariants

4) **Infrastructure**
- SQLite implementation of repositories
- Printing adapters
- Hardware adapters
- Sync transport

### 3.2 Dependency rule

- UI depends on use-cases
- Use-cases depend on domain + repository interfaces
- Repository interfaces belong in packages/core or packages/db (interfaces only)
- Infrastructure depends on interfaces (implements them)

No circular dependencies.

---

## 4. Modules (bounded contexts)

### 4.1 Core modules

- **Catalog**
  - products, variants, price lists
- **Inventory**
  - stock movements, counts, transfers
- **Sales**
  - carts, tenders, invoices, returns
- **Customers**
  - profiles, loyalty, store credit
- **Cash Management**
  - shifts, cash drawer events
- **Fiscal (PH BIR)**
  - invoice rules, series, journals, audit immutability
- **Security**
  - users, roles, permissions
- **Reporting**
  - local reports and exports
- **Sync (phase 2)**
  - change tracking, replication, conflict resolution

---

## 5. Offline-first data strategy

### 5.1 Local DB is the source of truth

- Everything writes to local SQLite first.
- Reports read from local DB.
- Sync (later) is best-effort replication.

### 5.2 Data integrity primitives

- Use **SQL transactions** for any financial action.
- Write a corresponding **audit ledger entry** for:
  - sale created/paid/voided
  - refund issued
  - shift opened/closed
  - cash in/out
  - inventory adjustments
- Consider a **hash chain** (see `08-security-and-audit.md`) to detect tampering.

### 5.3 Command + event pattern (recommended)

- Use-case executes a “command”:
  - validates input
  - writes operational rows
  - writes audit/ledger event rows
- Read models:
  - computed with SQL queries (fast)
  - optionally denormalized tables for speed

---

## 6. Plugin / integration architecture

### 6.1 Why plugins

POS systems require lots of hardware and provider integrations:
- printers (USB/Bluetooth/WiFi)
- cash drawer
- scanners
- payment terminals
- e-commerce
- accounting export

Do not bake these into the core. Use interfaces:

```ts
export interface ReceiptPrinter {
  print(payload: PrintPayload): Promise<void>
}

export interface PaymentProvider {
  authorize(request: PaymentRequest): Promise<PaymentResult>
}
```

### 6.2 Integration loading

- Desktop: dynamic import + Node modules
- Mobile: compile-time inclusion (Capacitor plugins), but still behind interfaces

---

## 7. Electron + Capacitor bridging

### 7.1 Shared Vue app strategy

Two viable strategies:

**A) “Single Vue UI” shared**
- Build once with Vite
- Electron loads local files
- Capacitor loads web bundle
- Pros: max reuse
- Cons: careful with platform-specific UI

**B) “Shared core, separate UI shells”**
- Desktop UI optimized for keyboard/cashier
- Mobile UI optimized for touch
- Pros: better UX per platform
- Cons: more UI work

Recommendation:
- Start with shared UI for admin/management screens.
- Build a **separate cashier register view** per platform if needed.

### 7.2 IPC safety (Electron)

- Use preload scripts
- `contextIsolation: true`
- No Node integration in renderer
- Expose a safe API surface (`window.posApi.print(...)`)

---

## 8. Versioning and migrations

- DB schema versioned with migration files.
- Each app release carries migrations forward.
- Never mutate historical fiscal records; use “correction/adjustment” entries.

---

## 9. Suggested implementation sequence

1. Repo bootstrap + shared core packages
2. Local DB + migrations + repositories
3. POS register flow (scan/add/tender)
4. Printing
5. Shifts and cash in/out
6. Inventory movements
7. BIR fiscal metadata + invoice rules
8. Reports + exports
9. Licensing layer
10. Sync (phase 2)





---

# FILE: 03-data-model.md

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





---

# FILE: 04-ui-ux.md

# UI/UX Specification

## 1. Design goals

- **Fast checkout**: minimal clicks, instant feedback
- **Low error rate**: prevent wrong quantities/prices/tenders
- **Keyboard + scanner first (desktop)**: mouse optional
- **Offline awareness**: clear connectivity/sync status
- **Accessible**: readable fonts, high contrast mode, large touch targets
- **Calm under stress**: users are cashiers in busy environments

---

## 2. Navigation model

### Desktop (Electron)

- Left sidebar (management)
- Top bar:
  - store/branch
  - shift status (open/closed)
  - cashier identity
  - sync status
- Main areas:
  - **Register** (primary)
  - Inventory
  - Products
  - Customers
  - Reports
  - Settings

### Mobile (Capacitor)

- Bottom tab bar:
  - Register
  - Inventory
  - Reports
  - More (settings/admin)
- Register uses full-screen steps for touch

---

## 3. Global UI patterns

### 3.1 Status indicators
- Offline/online indicator:
  - **Offline**: “Offline mode — all sales saved locally”
  - **Online (sync paused)**: show queue size
- Printer status:
  - connected/disconnected
  - last print success/failure
- Shift status:
  - “Shift OPEN” with elapsed time

### 3.2 Confirmations & safeguards
- Destructive actions require:
  - “Hold to confirm” (mobile) or
  - “Type VOID” / supervisor PIN (desktop) for high-risk actions

### 3.3 Notifications
- Use non-blocking toasts for success
- Use modal dialogs for:
  - payment confirmation
  - shift close
  - supervisor approval

---

## 4. Register screen (desktop) — layout

### 4.1 Layout overview

```
+--------------------------------------------------------------+
| Top Bar: Store | Cashier | Shift | Sync | Printer | Time      |
+--------------------------------------------------------------+
| [Search/Scan Input]  [Customer]  [Hold] [Recall] [More]      |
+------------------------+---------------------------+----------+
| Product Quick Keys     | Cart (line items)         | Totals   |
| (categories/favorites) |                           | Subtotal |
|                        |                           | Discount |
|                        |                           | Tax      |
|                        |                           | TOTAL    |
|                        |                           | [Pay]    |
+------------------------+---------------------------+----------+
| Footer: shortcuts/help |                           |          |
+--------------------------------------------------------------+
```

### 4.2 Key components

#### A) Search/Scan input
- Always focused by default
- Accepts:
  - barcode
  - SKU
  - product name fuzzy search
- Supports “command mode” shortcuts:
  - `@qty 3` then scan → adds qty 3
  - `@price 99.50` (permission-gated)
  - `@disc 10%` (permission-gated)

#### B) Product quick keys
- Favorites pinned by store/role
- Category filter rows
- Optional: “PLU” numeric keypad mode

#### C) Cart list
- Each row:
  - qty
  - name
  - unit price
  - discount indicator
  - line total
- Row actions:
  - +/- qty
  - edit qty
  - discount (if allowed)
  - remove line
- Show warnings:
  - out-of-stock (configurable block/warn)
  - price override badge

#### D) Totals panel
- subtotal
- discount total
- tax total (expand for breakdown)
- total due (large)
- tender buttons:
  - Cash (F1)
  - Card (F2)
  - E-wallet (F3)
  - Split (F4)
- “Pay” button triggers payment modal if not exact cash

---

## 5. Register workflows (UX)

### 5.1 Cash sale (fast path)
1. scan items
2. press **F1 Cash**
3. if exact cash: press Enter
4. prints invoice/receipt
5. resets to new sale with focus in scan box

### 5.2 Split tender (common)
- Payment modal:
  - list of tenders with amount fields
  - remaining balance indicator
  - “Finalize” disabled until total matched

### 5.3 Suspend / hold sale
- Hotkey: `Ctrl+H`
- Prompt: optional note (customer name/queue number)
- Shows in “Held sales” drawer

### 5.4 Supervisor approvals
Actions requiring approval show:
- supervisor PIN modal
- reason selection (for audit)

---

## 6. Returns UI

### 6.1 Return entry
- Search by:
  - invoice number
  - QR code (phase 2)
  - date + amount + last 4 digits (card)
- Select items to return (partial)
- Reason codes:
  - defective
  - wrong item
  - changed mind
  - pricing issue
- Refund tender selection:
  - original tender (preferred)
  - store credit

### 6.2 “No receipt” return
- Permission-gated
- Requires:
  - customer ID (optional but recommended)
  - supervisor approval
  - reason code
  - refund to store credit by default

---

## 7. Inventory UI

### 7.1 Stock view
- Filter by category/brand
- Search by name/SKU/barcode
- Show:
  - on-hand
  - reserved (if using orders)
  - last movement
  - reorder point

### 7.2 Receiving
- Create receiving:
  - supplier
  - reference number
  - date
- Scan items and enter quantities
- Confirm to post stock movements

### 7.3 Stock adjustment
- Adjustment types:
  - shrinkage
  - damage
  - recount
  - donations
- Requires reason code and permission

### 7.4 Stock count
- Start count session
- Scan items, enter counted qty
- Variance report
- Approval before posting adjustment

---

## 8. Reports UI

- Presets:
  - Today
  - Yesterday
  - This week
  - Custom range
- Export options:
  - PDF (phase 2)
  - CSV
  - JSON (for sync/analytics)
- Report categories:
  - Sales
  - Payments
  - Inventory
  - Cashier/Shift
  - Fiscal (Z-reading exports)

---

## 9. Settings UI

### Store settings
- business info (legal name, address, TIN)
- VAT status and tax rates
- receipt/invoice header/footer

### Devices
- printer selection/test print
- cash drawer test
- barcode scanner input mode

### Users
- add/disable users
- set roles
- set PIN reset

---

## 10. Keyboard shortcuts (desktop default)

> Make shortcuts configurable later; start with sane defaults.

- **F1** cash
- **F2** card
- **F3** e-wallet
- **F4** split
- **F6** discount (permission-gated)
- **F7** void line (permission-gated)
- **F8** hold sale
- **F9** recall sale
- **F12** open product search dialog
- **Esc** close modal / cancel input
- **Enter** confirm

---

## 11. Visual design guidelines

- Avoid clutter in register screen.
- Use large numbers for TOTAL.
- Use color *sparingly* for alerts (out-of-stock, approval required).
- Ensure touchscreen targets are >= 44px on mobile.

---

## 12. UX acceptance tests (examples)

- Cashier can complete a cash sale with:
  - scan + F1 + Enter
- If printer disconnects mid-sale:
  - sale still completes
  - user sees “print failed” with reprint option
- If offline:
  - sync indicator shows queue size
  - no feature is blocked except cloud-only features





---

# FILE: 05-workflows.md

# Workflows

This chapter describes **business workflows** with clear “states” and “audit events”.
Use these flows as your implementation checklist.

---

## 1. Sale lifecycle

### 1.1 Sale state machine

```mermaid
stateDiagram-v2
  [*] --> DRAFT: Start sale
  DRAFT --> DRAFT: Add/remove items
  DRAFT --> HELD: Hold/suspend
  HELD --> DRAFT: Recall
  DRAFT --> PAYMENT: Pay
  PAYMENT --> PAID: Payment captured
  PAYMENT --> DRAFT: Cancel payment
  DRAFT --> VOIDED: Void/cancel
  PAID --> REFUND_PENDING: Refund initiated
  REFUND_PENDING --> REFUNDED: Refund completed
  PAID --> [*]
  VOIDED --> [*]
  REFUNDED --> [*]
```

### 1.2 Sale posting (transaction boundaries)

**When a sale becomes PAID:**
- MUST be one SQLite transaction:
  - create invoice + invoice lines
  - set sale status PAID
  - create payments rows
  - create stock movements (SALE decrement)
  - write audit ledger entries
  - enqueue sync outbox (phase 2)

If any step fails, rollback.

---

## 2. Cash sale (sequence)

```mermaid
sequenceDiagram
  participant Cashier
  participant UI
  participant UseCase as PerformSaleUseCase
  participant DB as SQLite

  Cashier->>UI: Scan items
  UI->>UseCase: addLine(productId, qty)
  UseCase->>DB: INSERT sale_lines / update totals

  Cashier->>UI: Press Cash (F1)
  UI->>UseCase: finalizeSale(payment: CASH, amount)
  UseCase->>DB: BEGIN TRANSACTION
  UseCase->>DB: INSERT invoice + invoice_lines
  UseCase->>DB: INSERT sale_payments
  UseCase->>DB: INSERT stock_movements
  UseCase->>DB: INSERT audit_ledger events
  UseCase->>DB: COMMIT
  UI->>UI: Print invoice/receipt
  UI->>Cashier: Success + new sale
```

---

## 3. Return workflow (by invoice)

### 3.1 Steps
1. Search invoice
2. Select items/quantities to return
3. Validate return policy (time window, condition, etc.)
4. Supervisor approval if needed
5. Create return transaction:
   - return sale header (sale_type RETURN)
   - negative lines or separate return lines (choose one model)
   - stock movements (RETURN increment)
   - refund payment (cash/card/store credit)
   - audit entries
   - link to original sale/invoice

### 3.2 Return policy engine (config)
- Return allowed within N days
- Restrict specific categories (e.g., perishable)
- “No receipt return” rules

---

## 4. Discounts and overrides

### 4.1 Discount types
- line discount (amount/percent)
- cart discount
- promo discount (auto, from engine)

### 4.2 Approval workflow
- If discount exceeds threshold:
  - UI requests supervisor PIN
  - record approval in audit log:
    - approver user_id
    - reason code
    - discount details

---

## 5. Voids and corrections

### 5.1 Pre-payment void
- Sale remains DRAFT and becomes VOIDED
- Audit ledger event: `SALE_VOIDED`
- If items were scanned, no inventory impact

### 5.2 Post-payment void (avoid if possible)
- Prefer “refund” instead of “void”
- If legally allowed in your policy:
  - void must create compensating records
  - never delete invoice
  - mark invoice VOIDED and create adjustment if required by fiscal rules

---

## 6. Shift workflow

### 6.1 Shift state machine

```mermaid
stateDiagram-v2
  [*] --> CLOSED
  CLOSED --> OPEN: Open shift (opening cash)
  OPEN --> OPEN: Cash in/out events
  OPEN --> CLOSING: Close shift
  CLOSING --> CLOSED: Count cash + finalize
```

### 6.2 Shift close calculations
- expected cash =
  opening_cash
  + cash_sales
  + cash_in
  - cash_out
  - cash_refunds
  - payouts

Store:
- counted_cash
- variance
- notes
- supervisor approval if variance > threshold

---

## 7. Receiving inventory workflow

```mermaid
flowchart TD
  A[Create Receiving] --> B[Scan items + qty]
  B --> C[Validate products exist]
  C --> D[Post receiving]
  D --> E[Create stock_movements RECEIVE]
  E --> F[Update stock_balances snapshot]
  F --> G[Audit ledger entry]
```

---

## 8. Stock transfer (multi-branch v1+)

Transfer has **two legs**:
- OUT from source store (TRANSFER_OUT)
- IN to destination store (TRANSFER_IN)

Rules:
- Transfer OUT reduces available stock immediately.
- Transfer IN increases stock only when received/confirmed.
- Sync must preserve the pairing.

---

## 9. End-of-day (Z-reading style)

End-of-day generates:
- Daily totals snapshot (`z_readings`)
- Exportable journal files
- Optional: sign/lock day summary (hash)

The system should not block sales, but should warn if Z-reading not generated for previous day.

---

## 10. Acceptance criteria examples

### Sale finalize
- Works offline
- Persists all rows transactionally
- Produces an invoice number
- Prints successfully or offers reprint
- Creates audit ledger events
- Updates inventory stock on hand

### Return
- Requires original invoice (unless authorized)
- Creates compensating stock movement
- Records reason and approver if needed





---

# FILE: 06-bir-compliance-ph.md

# Philippines BIR Compliance Guidance (Engineering Spec)

> ⚠️ **Not legal advice.** This chapter translates BIR requirements into software design targets.  
> Always validate your final implementation and printed outputs with your tax counsel and the BIR/RDO, and follow the latest BIR issuances.

---

## 1. Why “fiscal module” matters

A POS is not just a cashier UI — it is a **sales recording system**. For BIR compliance, you need:

- Correct **invoice/receipt issuance** rules
- Correct **authorization/registration** artifacts (ATP, PTU, ATG where applicable)
- Exportable **journals** and **Z-reading** style summaries
- Controls against **tampering, sales suppression, training mode**, and unauthorized changes
- Auditable **cash handling** records

Design approach:
- Put all fiscal logic in a dedicated package: `packages/fiscal-ph/`
- Make fiscal records append-only and tamper-evident.

---

## 2. Key BIR terms (developer glossary)

- **Invoice** — primary document to record a sale of goods/services; “Invoice” must appear prominently on the document.
- **Official Receipt / Payment Receipt** — supplementary document (often issued upon collection for credit sales).
- **ATP** — Authority to Print (for printed invoices/receipts).
- **PTU** — Permit to Use (for POS/CRM and other sales machines/software).
- **ATG** — Authority to Generate (for certain electronic invoicing/receipting solutions, especially subscription-based).
- **MIN** — Machine Identification Number.
- **eSales Journal** — electronic journal data produced by the machine/software.
- **Z-reading** — end-of-day reading/summary extract from POS/CRM.

---

## 3. Invoicing rules & transitions (EOPT changes)

### 3.1 Invoices vs official receipts (high-level)
BIR guidance clarifies that:
- VAT-registered sellers must issue a **duly registered VAT Invoice** for every sale, regardless of amount.
- Non‑VAT sellers must issue a **duly registered Non‑VAT Invoice** for sales of **₱500 or more**, but must still issue an invoice if the buyer requests it (even if below ₱500). Aggregate daily sales below ₱500 that exceed the threshold also require issuance. The ₱500 threshold is adjusted periodically.  
- “Official Receipt” is treated as a **supplementary document** under the updated rules, and sellers may continue using remaining unused ORs as supplementary documents (with a required stamp) or convert them into invoices following requirements.
- Sellers should issue invoices for both cash and credit sales; an invoice should not be issued *only upon receipt of payment* (payment receipts can be issued upon collection).

> **Engineering implication:** Your POS must support:
> - A primary **Invoice** document at the time of sale/billing.
> - Supplementary **Payment Receipt / Acknowledgement Receipt** for later collection (credit sales).

### 3.2 Required stamp for unused ORs (if used as supplementary)
If a store still uses unused official receipts as supplementary documents, each page must be stamped with:
- `THIS DOCUMENT IS NOT VALID FOR CLAIM OF INPUT TAX.`

> Engineering implication: Provide a **print/stamp guidance** and add a setting that forces this phrase when generating supplementary receipts if the store is in a transition mode.

### 3.3 ATP for invoices
Taxpayers shifting from OR to invoice (or changing invoice types/labels) need to apply for a new ATP for invoices (and/or configure systems accordingly).

> Engineering implication: The POS must support **multiple invoice templates/series**, each with its own ATP/series metadata.

---

## 4. “Minimum required information” for VAT input claims (practical target)

For VAT-registered buyers to claim input tax, BIR guidance lists key information that must be present, including:
- amount of sales
- VAT amount
- registered name and TIN of buyer and seller
- description of goods or nature of services
- date of transaction

> Engineering implication: Your invoice template generator must **always** render these elements when applicable, and the data model must store them as immutable snapshots at issuance time.

---

## 5. PTU / POS machine rules (operational expectations)

### 5.1 PTU must be attached/displayed
For CRM/POS machines, the PTU should be conspicuously attached showing information such as:
- taxpayer name, address, TIN with branch code
- Machine Identification Number (MIN)
- PTU number
- brand/model/serial number (or software license number for cloned machines)

> Engineering implication: Store this in `fiscal_machine_profiles` and show it in:
> - Settings → Fiscal/BIR
> - a printable “PTU card” page
> - receipt/invoice footer where required

### 5.2 Training mode must be disabled
The “Training Mode” / “No Sale Transaction Mode” for machines used in business operations should be disabled.

> Engineering implication:
> - Remove or lock any “training mode” in production builds.
> - If you include demo mode for development, make it impossible to use in production deployments.

### 5.3 Journals and Z-reading readiness
BIR post-evaluation activities include extraction of data from:
- eSales Journal
- Z-reading

> Engineering implication:
> - Implement an export that can produce **journal data** per day/per device.
> - Implement a **Z-reading summary** generation feature (end of day).

### 5.4 Monthly sales report per machine (where applicable)
Taxpayers enrolled in the eSales System may be required to submit monthly sales reports per machine (even with no sales).

> Engineering implication:
> - Provide “Monthly machine report” export with “zero sales” support.
> - Make sure exports are tied to **device/machine identity**.

---

## 6. PTU validity period change (important for printing)

BIR removed the five-year validity period for PTUs and system-generated receipts/invoices, stating that PTUs issued are valid unless revoked on specific grounds (e.g., tampering, major modifications without approval). Related “valid until” phrases are to be omitted and systems should be reconfigured if previously printing those phrases.

> Engineering implication:
> - Do **not** print “Valid until” or “valid for five years” lines.
> - If you import legacy templates, automatically detect and warn about forbidden lines.

---

## 7. Accreditation & registration pathway (vendor + taxpayer)

### 7.1 Enhanced eAccReg registration
BIR guidance describes registration/accreditation flows via the Enhanced eAccReg System for POS/CRM and other sales machines/software.

### 7.2 Subscription-based e-invoicing/receipting and ATG
For e-invoicing/e-receipting software under a subscription-based agreement, BIR indicates that an **Authority to Generate (ATG)** may be applicable (via separate issuance).

> Engineering implication:
> - Include ATG control number support in the fiscal profile table.
> - Ensure invoice footer can print PTU number/date **or** ATG control number depending on mode.

### 7.3 Footer requirements for machine/supplier details (practical printing target)
BIR accreditation guidance includes printing, at the bottom portion of receipts/invoices, items such as:
- supplier name/address/TIN with branch code
- supplier accreditation number and dates
- PTU number/date issued **or** ATG control number

> Engineering implication: Design a standardized footer block:
- `SUPPLIER: {name}, {address}, {TIN+branch}`
- `ACCRED: {number} {date issued} {valid until if applicable}`
- `PTU: {number} {date issued}` or `ATG: {control number}`

---

## 8. Electronic invoicing & electronic sales reporting (future-facing)

BIR guidance on electronic invoicing/electronic sales reporting indicates:
- “Electronic invoices” should be in **structured invoice data** that can be electronically extracted and transmitted.
- Invoices printed from POS/CAS/CRM without capability/readiness to electronically report invoice and sales data do **not** qualify as electronic invoices; they are treated as traditional/manual invoices.
- Once BIR establishes a capable system, certain taxpayers — including those using POS systems — may be covered by **Electronic Sales Reporting System** requirements.

> Engineering implication:
> - Build your invoice engine to generate **structured JSON** for every invoice, even if you only print today.
> - Keep the data model and sync design compatible with future BIR transmission requirements.

---

## 9. Implementation requirements for the Fiscal Module

### 9.1 Immutable invoice issuance
Once an invoice is issued:
- invoice header and lines must be immutable
- corrections happen via:
  - return/refund documents
  - credit/debit note model (if implemented)
  - adjustment entries
- never delete the invoice record

### 9.2 Invoice numbering and series
- Maintain per-store, per-series sequences in DB
- Allocate numbers inside a transaction when finalizing sale
- Never reuse invoice numbers
- If voiding is allowed, mark as VOIDED but keep number reserved

### 9.3 Audit ledger requirements
For every fiscal event write an audit ledger entry:
- SALE_PAID
- INVOICE_ISSUED
- SALE_VOIDED
- REFUND_ISSUED
- SHIFT_OPENED/CLOSED
- CASH_IN/CASH_OUT
- INVENTORY_ADJUSTED

Include:
- actor user
- device
- timestamp
- payload snapshot
- prev_hash + hash (tamper evidence)

### 9.4 Export targets
Provide exports at minimum:
- Daily invoice list (CSV/JSON)
- Daily journal text (for archival)
- Z-reading summary snapshot
- Monthly machine report (if required by store)

---

## 10. Compliance checklist (build & QA)

### 10.1 Invoice content
- [ ] “Invoice” printed prominently (including “VAT Invoice” / “Non-VAT Invoice” naming)
- [ ] Seller registered name, TIN, address
- [ ] Buyer info fields available when needed (name, TIN, address)
- [ ] Date of transaction
- [ ] Item description / nature of service
- [ ] Quantity and unit price
- [ ] Sales amount and VAT amount shown where applicable
- [ ] Discounts shown with breakdown where required
- [ ] Footer includes PTU/ATG and supplier accreditation details where applicable

### 10.2 System behaviors
- [ ] Works offline
- [ ] Immutable invoices after issuance
- [ ] Voids/refunds require proper permissions and audit entries
- [ ] Training mode disabled
- [ ] Exports (journal/Z-reading) generated and stored
- [ ] No “valid until” phrases printed

### 10.3 Data integrity
- [ ] Hash chain on audit ledger
- [ ] Daily backups tested (restore works)
- [ ] DB tampering detection triggers warnings in UI

---

## 11. References (official BIR issuances)

Include links in your internal compliance folder, for example:
- RMC clarifications on invoicing requirements (RMC 77-2024)
- PTU validity changes (RR 6-2022)
- POS/CRM accreditation and eAccReg (RMO 24-2023)
- POS post-evaluation guidelines (RMO 15-2018)
- Electronic invoicing and sales reporting (RR 11-2025)



### Reference links (official PDFs)
- RMC 77-2024 Digest (BIR): https://bir-cdn.bir.gov.ph/BIR/pdf/RMC%20No.%2077-2024%20Digest.pdf
- RMC 77-2024 Annex A1–B6 sample invoice formats (BIR): https://bir-cdn.bir.gov.ph/BIR/pdf/RMC%20No.%2077-2024%20Annex%20A1-B6.pdf
- RR 6-2022 (BIR): https://bir-cdn.bir.gov.ph/local/pdf/RR%206-2022_copy.pdf
- RMO 24-2023 Digest (BIR): https://bir-cdn.bir.gov.ph/local/pdf/RMO%20No.%2024-2023%20Digest%20FINAL.pdf
- RMO 15-2018 (BIR): https://bir-cdn.bir.gov.ph/local/pdf/RMO_No.15-2018.pdf
- RR 11-2025 Digest (BIR): https://bir-cdn.bir.gov.ph/BIR/pdf/RR%2011-2025%20Digest.pdf





---

# FILE: 07-sync-and-api.md

# Sync and API Design (Phase 2)

This POS is designed so **sync can be added later** without rewriting core flows.

---

## 1. Goals

- Multi-device within a store/branch
- Multi-branch with central management
- Near-real-time reporting (when online)
- Conflict handling that preserves fiscal integrity
- Works with intermittent connectivity

Non-goals:
- Real-time locking between devices (avoid if possible)
- Always-online requirement

---

## 2. Sync model options

### Option A: Outbox + “last-write-wins” (simple, risky)
- Each entity upserted with `updated_at`
- Conflicts resolved by timestamp
- Good for:
  - products
  - categories
- Risky for:
  - inventory counts
  - fiscal documents

### Option B: Event replication (recommended)
- Each device writes **events** (append-only)
- Sync replicates events to cloud
- Cloud assigns canonical ordering (or uses device sequence)
- Read models derived from events

Best for:
- sales
- inventory movements
- audit logs

Recommendation: Hybrid:
- **Event model** for financial and inventory movements
- **Entity upsert** model for catalog/settings

---

## 3. Device identity and trust

### 3.1 Device registration
Each device has:
- `device_id` (UUID)
- `device_fingerprint` (hashed machine info)
- `device_secret` (generated on first activation)

### 3.2 Auth model
- User signs in (PIN) locally.
- For sync:
  - Device authenticates to server using `device_id + device_secret`.
  - Server issues a short-lived JWT (optional).

### 3.3 Offline behavior
- If no internet:
  - device continues
  - outbox grows
  - no forced logout

---

## 4. Data contracts (suggested)

### 4.1 Entity upsert envelope
```json
{
  "entityType": "PRODUCT",
  "entityId": "uuid",
  "operation": "UPSERT",
  "updatedAt": "2026-01-19T10:00:00Z",
  "payload": { "sku": "ABC", "name": "Item", "...": "..." }
}
```

### 4.2 Event envelope
```json
{
  "eventId": "uuid",
  "storeId": "uuid",
  "deviceId": "uuid",
  "sequence": 12345,
  "eventType": "SALE_PAID",
  "occurredAt": "2026-01-19T10:00:00Z",
  "entityType": "SALE",
  "entityId": "uuid",
  "payload": { "... immutable snapshot ..." },
  "prevHash": "hex",
  "hash": "hex"
}
```

---

## 5. API endpoints (example)

### 5.1 Auth
- `POST /v1/devices/auth` → returns token

### 5.2 Upload outbox
- `POST /v1/sync/upload`
  - sends a batch of outbox entries (events + entity upserts)
  - returns accepted IDs + server cursors

### 5.3 Download updates
- `GET /v1/sync/pull?sinceCursor=...`
  - returns new events/entities for the store

### 5.4 Licensing
- `GET /v1/license/status`
- `POST /v1/license/activate`

---

## 6. Conflict resolution strategies

### 6.1 Catalog conflicts
- Resolve by:
  - server “last write wins” or
  - version check (ETag / entity_versions)

### 6.2 Inventory conflicts
- Do not sync stock_balances.
- Sync stock_movements only.
- Compute balances from movements.

### 6.3 Fiscal conflicts
- Invoices must not collide:
  - Assign invoice numbers per device with allocated ranges, OR
  - Central server reserves sequences (requires online), OR
  - Hybrid: device pre-allocates a block of numbers when online

Recommended offline-friendly approach:
- **Block allocation**:
  - server allocates ranges (e.g., 1000 numbers) per device
  - device uses locally even offline
  - sync later reconciles usage

---

## 7. Sync reliability

- Use batching with retry
- Idempotency keys for uploads
- Compress payloads
- Background sync worker:
  - desktop: Node background thread / scheduled job
  - mobile: Capacitor background task (platform-dependent)

---

## 8. Security & privacy for sync

- TLS required
- Encrypt secrets at rest
- Store minimal personal data
- Audit every remote login and sync token issuance

---

## 9. Data migrations with sync

- Local migrations: app update runs migrations on startup
- Server migrations: versioned API
- Sync payload includes `schemaVersion` to validate compatibility





---

# FILE: 08-security-and-audit.md

# Security and Audit

## 1. Threat model (practical)

POS risks:
- insider fraud (voids, refunds, discounts)
- data tampering / sales suppression
- lost device / stolen laptop
- unauthorized access to admin functions
- sync token leakage (phase 2)

Goal:
- make fraud harder
- make audits easy
- detect tampering quickly

---

## 2. Authentication

### 2.1 Fast cashier login
- PIN-based login (4–8 digits)
- Optional:
  - NFC card
  - biometric (mobile)
- Lock screen auto after N minutes idle.

### 2.2 Admin login
- Requires stronger auth:
  - longer PIN or password
  - optional 2FA (phase 2)

---

## 3. Authorization

### 3.1 Role-based access control (RBAC)
Roles:
- cashier
- supervisor
- manager
- owner/admin

Permissions should be granular:
- SALE_VOID
- SALE_REFUND_NO_RECEIPT
- DISCOUNT_OVERRIDE
- PRICE_OVERRIDE
- SHIFT_REOPEN
- EXPORT_DATA
- SETTINGS_EDIT

### 3.2 Approval events
For actions requiring approval:
- collect supervisor PIN
- store approver ID
- store reason code
- store before/after values

---

## 4. Data at rest

### 4.1 Encrypt local database (recommended)
Options:
- SQLCipher (if feasible)
- app-level encryption for sensitive columns (PIN hashes, secrets)

### 4.2 Key management
- Never hardcode secrets in app
- Use OS keychain:
  - Windows Credential Manager
  - macOS Keychain
  - Linux secret service
  - iOS Keychain / Android Keystore

---

## 5. Audit ledger (append-only)

### 5.1 Audit event rules
- Every financial action writes an `audit_ledger` entry.
- Never delete audit entries.
- Keep payload snapshots.

### 5.2 Tamper-evident hashing chain (recommended)
Store:
- `prev_hash`
- `hash = SHA256(prev_hash + payload_json + created_at + device_id)`

On startup (or daily):
- verify chain
- show warnings if broken
- include in diagnostics export

### 5.3 “Why hash chain”
Even if someone edits the SQLite file, the chain breaks.
This supports trust and auditability.

---

## 6. Electron security

- `contextIsolation: true`
- disable `nodeIntegration` in renderer
- strict IPC bridge via preload
- disallow remote content by default
- code signing for releases

---

## 7. Payment data safety

- Do not store PAN/card details.
- Store only:
  - tender type
  - amount
  - terminal reference (non-sensitive)
  - last4 (optional)

---

## 8. Backups and export security

- Backups may contain sensitive sales data.
- Offer:
  - encrypted backup export
  - passphrase required to restore
- Make “Export all data” permission-gated.

---

## 9. Incident response features (practical)

- Diagnostics bundle export:
  - app version
  - schema version
  - last 1000 logs
  - printer status logs
  - audit ledger integrity report
- Optional crash reporting (opt-in)
- Safe mode boot to repair DB or restore backup





---

# FILE: 09-printing-and-peripherals.md

# Printing and Peripherals

## 1. Printing goals

- Print invoices/receipts reliably
- Support:
  - thermal ESC/POS printers
  - A4 printers (optional)
  - PDF output (phase 2)
- Reprint capability with audit trail

---

## 2. Printer types

### 2.1 Thermal (ESC/POS)
- Most common for retail POS.
- Advantages:
  - fast
  - low cost
- Integration approach:
  - desktop: Node ESC/POS libraries / OS printing
  - mobile: Bluetooth printing plugin or network printer

### 2.2 A4 / standard printers
- Useful for full invoices or delivery notes.
- Integration approach:
  - generate HTML/PDF then print via OS

---

## 3. Print templates

### 3.1 Template engine
- Build a template system that can output:
  - ESC/POS commands
  - HTML (for PDF/A4)
- Store templates per store/branch.

### 3.2 Invoice sections
- Header:
  - legal name, trade name
  - address
  - TIN
  - VAT status
- Body:
  - items, qty, unit price, discounts, totals
- Tax breakdown:
  - VAT amount, etc.
- Footer:
  - PTU/ATG + supplier accreditation details (see fiscal spec)
  - cashier name, device
  - thank you message
  - barcode/QR (optional)

### 3.3 Reprint rules
- Reprints are allowed but must be logged:
  - audit event `INVOICE_REPRINTED`
  - who reprinted, when, reason (optional)

---

## 4. Cash drawer

- Usually connected to printer (RJ-11 kick port).
- Open drawer command sent via printer on:
  - cash sale finalize
  - cash in/out (optional)

Permission gating:
- “Open drawer without sale” requires supervisor permission.

---

## 5. Barcode scanners

### 5.1 Desktop scanners
- Most act as keyboard HID.
- UX requirement:
  - scan should always go to the search/scan input.
- Provide “scan test” screen.

### 5.2 Mobile scanning
- Use camera barcode scanning (Capacitor plugin)
- Support Bluetooth scanners if possible

---

## 6. Customer display (optional)

- Secondary display shows:
  - current items
  - totals
  - payment status
- Desktop: render a second window in Electron.
- Mobile: optional external display support.

---

## 7. Weighing scales (optional)

If selling weighed goods:
- integrate via serial/USB scale driver (desktop)
- include UOM and decimal quantity rules

---

## 8. Print failure handling

If print fails after sale paid:
- sale remains PAID
- UI shows:
  - “Print failed — Retry / Print to PDF / Mark as printed”
- Never re-run fiscal issuance logic; only re-render from stored invoice snapshot.





---

# FILE: 10-licensing-and-plans.md

# Licensing and Plans

This chapter describes how to implement **offline-safe licensing** for:
- Base plan
- One-time/perpetual
- Monthly subscription
- Yearly subscription

Key principle:
- The POS must continue functioning offline even if the licensing server is unreachable (within policy-defined grace rules).

---

## 1. Plan definitions (example)

### Base (Offline Only)
- Single store
- Local DB only
- Manual backup/export
- No cloud sync
- Limited integrations

### One-time (Perpetual)
- Everything in Base
- Advanced reporting pack
- Integrations pack (printers, exports, etc.)
- Optional: paid upgrades for major versions

### Monthly subscription
- Cloud sync enabled
- Multi-device/branch features
- Priority updates/support
- Optional: hosted reporting portal

### Yearly subscription
- Same as monthly
- discounted
- adds analytics pack

---

## 2. Licensing entities

### 2.1 License record (local)
Store locally in encrypted storage:
- license_id
- org/store_id
- plan
- entitlements (feature flags)
- device binding
- start/end dates
- last_verified_at
- signature (server-signed)

### 2.2 Device binding
Bind to device fingerprint:
- Electron: hash of machine identifiers
- Mobile: use device ID plus a generated secret

Allow device transfer via admin tooling (phase 2).

---

## 3. Offline verification rules

### 3.1 Grace periods
- Subscriptions:
  - allow offline usage until `end_date + grace_days` (e.g., 7–30 days)
- Base/One-time:
  - no expiry, but may require periodic “re-activation” only for anti-piracy (optional)

### 3.2 Degraded mode (optional)
After grace expires:
- do not block sales abruptly if possible
- restrict:
  - cloud sync
  - advanced reports
  - admin settings
- keep register operational to avoid business shutdown

---

## 4. Licensing flow

### 4.1 Activation
1. user enters license key (or logs in)
2. app sends:
   - store info
   - device fingerprint
3. server returns signed license payload
4. app stores payload locally (encrypted)
5. app enables feature flags

### 4.2 Renewal
- app attempts background refresh when online
- if renewal fails:
  - keep running until grace ends
  - show warnings to admin

---

## 5. Feature flags

Implement a feature gate system:
- `canSync`
- `advancedReports`
- `multiBranch`
- `loyalty`
- `integrationsPack`
- `apiAccess`

Expose it as:
- `useEntitlements()` composable in Vue
- `EntitlementsService` in core

---

## 6. Audit and anti-tamper

- Store licensing changes in audit ledger:
  - `LICENSE_ACTIVATED`
  - `LICENSE_UPDATED`
  - `LICENSE_EXPIRED`
- Detect local clock rollback:
  - store last_verified_at and last_known_time
  - warn on suspicious changes

---

## 7. Plan upgrade paths

- Base → subscription
- One-time → subscription
- Monthly → yearly

Ensure the schema supports plan switching without losing data.





---

# FILE: 11-dev-setup.md

# Developer Setup & Build Guide

This chapter is a practical guide to bootstrap the repo and build:
- Electron desktop app
- Capacitor mobile app
- Shared core packages

> Notes:
> - Use TypeScript everywhere.
> - Keep platform-specific code behind interfaces.

---

## 1. Prerequisites

- Node.js LTS
- pnpm (recommended)
- Git
- For Electron builds:
  - Windows: Visual Studio Build Tools if required
  - macOS: Xcode for signing/notarization
- For mobile:
  - Android Studio + SDK
  - Xcode (iOS)

---

## 2. Create monorepo

### 2.1 Initialize
- Create repo root
- Initialize pnpm workspace

Example `pnpm-workspace.yaml`:
```yaml
packages:
  - "apps/*"
  - "packages/*"
  - "docs"
```

---

## 3. Create shared packages

### 3.1 packages/core
Contains:
- domain models
- use cases
- interfaces (repositories, printers, etc.)
- validation

### 3.2 packages/db
Contains:
- SQLite migrations
- repository implementations
- DB connection abstractions per platform

### 3.3 packages/ui
Contains:
- shared components
- design tokens

### 3.4 packages/fiscal-ph
Contains:
- invoice generator
- numbering/series rules
- fiscal exports (journal/Z-reading)
- receipt/invoice templates

---

## 4. Desktop app (Electron)

### 4.1 Create Vue app
- Use Vite + Vue + TS for the renderer.

### 4.2 Add Electron main process
Key files:
- `apps/desktop/electron/main.ts`
- `apps/desktop/electron/preload.ts`

Security defaults:
- `contextIsolation: true`
- `nodeIntegration: false`

### 4.3 IPC bridge
Expose a limited API:
- printing
- open cash drawer
- file system export (backups)
- device info for licensing

Example surface:
- `window.posApi.printInvoice(invoiceId)`
- `window.posApi.exportBackup(path)`

---

## 5. Mobile app (Capacitor)

### 5.1 Create Vue app shell
- You can share the same Vue UI build output used by Electron.

### 5.2 Add Capacitor
High level steps:
- initialize Capacitor in `apps/mobile`
- configure `capacitor.config.ts`
- add platforms:
  - Android
  - iOS

### 5.3 SQLite on mobile
Use a Capacitor SQLite plugin and implement the same repository interfaces as desktop.

---

## 6. Shared build outputs (recommended)

Approach:
- `packages/ui` builds shared components
- `apps/desktop` and `apps/mobile` import from shared packages
- Vite build targets produce:
  - `dist/` for Electron renderer
  - `dist/` for Capacitor web assets

---

## 7. Local dev commands (example)

- Run desktop:
  - `pnpm -C apps/desktop dev`
- Run mobile web:
  - `pnpm -C apps/mobile dev`
- Build packages:
  - `pnpm -r build`
- Run tests:
  - `pnpm -r test`

---

## 8. Environment config

Use `.env` files per app:
- `VITE_APP_NAME`
- `VITE_SYNC_BASE_URL` (phase 2)
- `VITE_FEATURE_FLAGS` (dev)

Never commit secrets.

---

## 9. Implementation checklist (first week)

- [ ] Monorepo boots
- [ ] Shared core package compiles
- [ ] Desktop app launches
- [ ] Local SQLite created and migrations run
- [ ] Register screen shows products from DB
- [ ] Dummy “print test” works
- [ ] Mobile app launches (even without DB integration yet)





---

# FILE: 12-testing-and-quality.md

# Testing and Quality

## 1. Testing strategy

### 1.1 Unit tests
- Domain logic:
  - pricing rules
  - tax calculations
  - discount approvals
  - invoice generation
- Use Vitest.

### 1.2 Integration tests
- Use-cases + SQLite repositories:
  - finalize sale writes correct rows
  - rollback behavior on failures
  - inventory movements update balances

### 1.3 End-to-end tests (desktop/web)
- Use Playwright:
  - scan flow
  - payment modal
  - print success/failure paths
  - shift open/close

### 1.4 Manual test scripts
- For hardware:
  - printer
  - cash drawer
  - scanner
  - offline mode (disable network)

---

## 2. Fiscal / compliance test cases (critical)

### Invoice generation
- Invoice contains required fields
- Invoice number increments and never repeats
- Reprint does not change invoice content
- Void/refund creates correct audit entries

### Audit ledger integrity
- Hash chain verifies across 10,000 events
- Tampering detection triggers warning

### “Offline all day”
- Run a full day of sales with no internet:
  - shift open
  - 200 sales
  - refunds
  - end-of-day
  - backup export

---

## 3. Performance testing

- Populate DB with:
  - 20k products
  - 200k sales lines
- Measure:
  - product search latency
  - scan add latency
  - report generation time

---

## 4. Quality gates

- TypeScript strict mode
- Lint + format in CI
- DB migrations must have:
  - forward migration
  - rollback policy (or explicit “no rollback”)
- Release build must:
  - pass e2e suite
  - run audit ledger verification test





---

# FILE: 13-deployment-and-ops.md

# Deployment and Operations

## 1. Desktop (Electron) distribution

### 1.1 Packaging
- Use a packaging tool (e.g., electron-builder)
- Produce installers:
  - Windows: NSIS/MSI
  - macOS: DMG + notarization
  - Linux: AppImage/deb

### 1.2 Auto updates (optional)
- Provide an update server
- Ensure updates do not break DB migrations
- Always back up DB before applying major migrations

### 1.3 Code signing
- Strongly recommended to reduce AV false positives and improve trust

---

## 2. Mobile (Capacitor) distribution

- Android: Play Store or private distribution
- iOS: App Store or enterprise distribution
- Use staged rollouts
- Ensure DB migrations tested on real devices

---

## 3. Data storage locations

- Desktop: app data folder (per OS)
- Mobile: app sandbox

Never store DB inside the app bundle.

---

## 4. Backup and restore

### 4.1 Backup design
- Backup includes:
  - SQLite DB
  - attachments folder (if any)
  - config snapshot
- Offer:
  - manual export to USB
  - scheduled backups (desktop)

### 4.2 Restore design
- Restore must:
  - verify integrity
  - check schema version
  - migrate if needed (or reject if incompatible)
- Always require admin permission.

---

## 5. Support tooling

- Diagnostics bundle export:
  - logs
  - printer errors
  - DB schema version
  - audit ledger integrity report

---

## 6. Monitoring (optional / opt-in)

- Crash reporting (Sentry-like)
- Usage analytics (privacy-first)
- Never collect:
  - full customer personal data
  - payment sensitive data

---

## 7. Operational runbooks (store level)

- Daily:
  - open shift
  - backup at end of day
  - generate Z-reading summary
- Weekly:
  - verify backups by test restore
- Monthly:
  - generate monthly reports and exports





---

# FILE: 14-roadmap.md

# Roadmap

## Phase 0 — Foundations (1–2 weeks)
- Monorepo created
- Shared packages compile
- Local SQLite migrations + repositories
- Desktop app boots with basic navigation
- Minimal register screen renders

## Phase 1 — MVP Offline POS (4–8 weeks)
- Product catalog CRUD
- Register flow:
  - scan/search
  - cart
  - cash payment
  - invoice/receipt printing
- Shifts:
  - open/close
  - cash in/out
- Inventory:
  - stock movements from sales
  - receiving
  - adjustments
- Basic reports:
  - daily sales
  - tender summary
- Backup/export

## Phase 1.5 — Fiscal hardening / BIR readiness (2–4 weeks)
- Invoice series + numbering
- Fiscal profile settings (PTU/MIN/accreditation/ATG)
- Footer blocks on invoices/receipts
- Audit ledger + hash chain
- Z-reading summary + export
- Monthly machine report export (as required)
- Strict permissions for voids/discounts/refunds

## Phase 2 — Multi-branch operations (4–8 weeks)
- Transfers between branches
- Purchase orders
- Advanced inventory reports
- Customer/loyalty (optional)

## Phase 3 — Cloud sync (6–12+ weeks)
- Device registration and auth
- Outbox upload + pull updates
- Conflict resolution rules
- Web admin portal (optional)
- Central reporting

## Phase 4 — Ecosystem integrations
- Accounting export integrations
- E-commerce integrations
- Payment terminal integration plugins

---

## Backlog (selected)

### Register UX
- Favorites and quick keys
- Keyboard shortcut customization
- Suspended sales improvements
- Multi-currency (optional)

### Inventory
- Batch/expiry support (pharmacy/grocery)
- Serial number tracking (electronics)

### Compliance / audit
- Automatic integrity checks
- “Close day” lock with supervisor override

### Sync
- Number block allocation for invoice sequences
- Efficient incremental replication





---

# FILE: 15-ai-implementation-playbook.md

# AI Implementation Playbook

This file helps you implement the POS using an AI assistant effectively.

## 1. Recommended workflow

1) Pick a feature from the roadmap (smallest possible slice).  
2) Gather context:
   - requirements section
   - workflow diagram
   - schema tables touched
   - permissions impacted
3) Ask the AI to produce:
   - TypeScript interfaces + data types
   - repository methods
   - use-case class/function
   - Vue UI components + Pinia store
   - tests
4) You review and run tests.
5) Repeat.

---

## 2. “Vertical slice” order (best for momentum)

### Slice A — Product scan → cart
- product search query
- add line + update totals
- show cart list

### Slice B — Cash finalize → invoice
- create invoice in DB
- print a simple receipt
- create audit event

### Slice C — Shift open/close
- open shift
- cash sales summary
- close shift and compute variance

### Slice D — Inventory movements from sales
- decrement stock on sale finalize
- show stock on hand

---

## 3. Prompt templates (copy/paste)

### 3.1 Design a use-case
**Prompt:**
> Implement `FinalizeCashSaleUseCase` using the schema in `03-data-model.md` and the workflow in `05-workflows.md`.  
> Constraints: transactionally write invoice, sale payments, stock movements, audit ledger entries.  
> Output: TypeScript code for use-case + repository interfaces + unit tests (Vitest).  
> Do not use external services. Must work offline.

### 3.2 Create a repository
**Prompt:**
> Create a SQLite repository for `InvoicesRepository` with methods:
> - createInvoiceWithLines(...)
> - getInvoiceById(...)
> - listInvoicesByDateRange(...)
> Include SQL queries and indexes. Keep it compatible with both Electron and Capacitor implementations.

### 3.3 Create a Vue page
**Prompt:**
> Create the Vue 3 Register page for desktop based on `04-ui-ux.md`.  
> Must support:
> - barcode input always focused
> - cart list with keyboard navigation
> - tender buttons (cash/card/e-wallet/split) and a cash finalize path
> Provide components, Pinia store, and keyboard shortcuts.

### 3.4 Write migration
**Prompt:**
> Write SQLite migration SQL to add tables `invoices` and `invoice_lines` and indexes as described.  
> Also add a `meta` schema version update step.

---

## 4. Quality checklist for AI-generated code

- Does it run offline with no network calls?
- Are DB writes wrapped in transactions?
- Does it write audit ledger entries?
- Are permissions checked?
- Are timestamps created in one place (clock service)?
- Are IDs generated consistently (UUID v4)?
- Do tests cover:
  - happy path
  - failure rollback
  - permission denied

---

## 5. “Don’t let AI decide”
Areas you should decide explicitly:
- exact receipt/invoice layout and printer commands
- BIR-specific formatting and required footer content (validate with BIR/RDO)
- security posture (encryption, keychain usage)
- licensing policy (grace periods)


