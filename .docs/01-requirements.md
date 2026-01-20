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

