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

