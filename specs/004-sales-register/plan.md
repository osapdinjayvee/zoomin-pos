# Implementation Plan: Sales Register

**Branch**: `004-sales-register` | **Date**: 2026-01-21 | **Spec**: [spec.md](./spec.md)

## Summary

Implement core POS sales register workflow with cart management, barcode scanning, line item editing, discounts, customer linking, tax calculation, and sale finalization. Includes hold/recall functionality for queue management, void with supervisor approval, keyboard shortcuts for fast operation, and multi-tender support. System must operate 100% offline with instant feedback (< 100ms scan-to-cart, < 50ms total recalc). Pre-payment cart operations with atomic transaction finalization ensuring invoice generation, stock decrement, and audit logging happen transactionally.

**Dependencies**: Feature 005 (Payment Processing) - authoritative owner of `sale_payments` table schema

## Technical Context

**Language/Version**: TypeScript 5.x, Vue 3 (Composition API)
**Primary Dependencies**: Vue 3, Pinia (state management), shadcn-vue (UI components), Vite, better-sqlite3 (Node.js SQLite driver)
**Storage**: SQLite (local database, offline-first)
**Testing**: Vitest (unit tests), Playwright (E2E tests)
**Target Platform**: Desktop (Electron) - primary, Mobile (Capacitor) - future
**Project Type**: Web application (Vue SPA with future Electron/Capacitor wrappers)
**Performance Goals**: Barcode scan < 100ms, total recalc < 50ms, 30+ items/minute checkout speed, hold/recall < 2s
**Constraints**: Offline-capable (100% SQLite), tax-inclusive pricing, BIR-compliant snapshots, atomic payment finalization
**Scale/Scope**: Support 100+ concurrent held sales, 1000+ products, instant cart updates, keyboard-first UX

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle Compliance

✅ **I. Offline-First**: All cart operations work 100% offline using local SQLite, no network dependency
✅ **II. Data Integrity & Auditability**: Sale snapshots immutable after payment, discount/void logged to audit_ledger
✅ **III. Compliance-Oriented**: Price/tax snapshots in sale_lines, BIR-ready invoice data, void audit trail
✅ **IV. Test-Driven Development**: Each user story (P1-P5) has acceptance scenarios; tests written before implementation
✅ **V. Extensibility & Modularity**: Sales module is bounded context, discount/void use permission-based plugin pattern

### Gates

✅ **Security**: Discounts require APPLY_DISCOUNT permission, supervisor approval for threshold violations, voids require approval
✅ **Performance**: < 100ms scan-to-cart, < 50ms total recalc, optimized indexes on sales/sale_lines
✅ **Technology**: Vue 3 + shadcn-vue components, SQLite for storage, Pinia for reactive cart state
✅ **Compliance**: All discounts/voids logged to audit_ledger with actor tracking, immutable snapshots after payment
✅ **Documentation**: References `.docs/02-architecture.md` (layered design), `.docs/03-data-model.md` (sales schema), `.docs/05-workflows.md` (sale lifecycle)

**GATE STATUS**: ✅ PASS - No violations. All constitution principles satisfied.

## Project Structure

### Documentation (this feature)

```text
specs/004-sales-register/
├── plan.md              # This file
├── research.md          # Phase 0: Technical research (Vue composables, barcode handling, keyboard shortcuts)
├── data-model.md        # Phase 1: Database schema (sales, sale_lines, sale_payments, held_sales)
├── quickstart.md        # Phase 1: Developer setup guide
├── contracts/           # Phase 1: API contracts (composables interface, use-case signatures)
│   ├── composables.ts   # Vue composable interfaces (useCart, useSaleFinalization, useHeldSales)
│   └── use-cases.ts     # Use-case signatures (AddItemToCart, FinalizeSale, HoldSale, VoidSale)
└── tasks.md             # Phase 2: Implementation tasks (created by /tasks command)
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── ui/                              # shadcn-vue base components (reused)
│   │   ├── data-table/                  # Reusable DataTable component
│   │   ├── dialog/                      # Dialog components
│   │   ├── form/                        # Form components (Input, Select, Button)
│   │   ├── card/
│   │   ├── badge/
│   │   └── alert/
│   ├── register/                        # Feature-specific components
│   │   ├── RegisterLayout.vue           # Main register screen layout (3-column)
│   │   ├── SearchScanInput.vue          # Barcode/SKU/name search input (auto-focus)
│   │   ├── CartList.vue                 # Cart line items display with edit actions
│   │   ├── CartLineItem.vue             # Individual cart line with qty/price/discount
│   │   ├── TotalsPanel.vue              # Subtotal, discount, tax, total display
│   │   ├── TenderButtons.vue            # F1-Cash, F2-Card, F3-EWallet, F4-Split
│   │   ├── ProductQuickKeys.vue         # Category/favorite product buttons
│   │   ├── HoldSaleDialog.vue           # Hold sale with customer note
│   │   ├── RecallSalesDialog.vue        # List held sales for recall
│   │   ├── VoidSaleDialog.vue           # Void confirmation with reason selection
│   │   ├── SupervisorApprovalDialog.vue # PIN entry for supervisor approval
│   │   ├── DiscountDialog.vue           # Apply line/cart discount with reason
│   │   ├── QuantityEditDialog.vue       # Edit line quantity
│   │   └── KeyboardShortcutOverlay.vue  # F-key help overlay (Ctrl+?)
│   └── shared/
│       ├── CurrencyDisplay.vue          # Format PHP currency
│       ├── PercentageDisplay.vue        # Format percentage
│       └── EmptyState.vue               # Empty cart placeholder
│
├── composables/
│   ├── useCart.ts                       # Cart state management (add, remove, update qty, discounts)
│   ├── useSaleFinalization.ts           # Finalize sale workflow (validate, atomic transaction)
│   ├── useHeldSales.ts                  # Hold/recall sales management
│   ├── useVoidSale.ts                   # Void sale with approval workflow
│   ├── useDiscountApproval.ts           # Discount threshold approval logic
│   ├── useTaxCalculation.ts             # Tax-inclusive pricing calculations
│   ├── useBarcodeScanner.ts             # Barcode scan event handling
│   ├── useKeyboardShortcuts.ts          # Register keyboard shortcuts (F1-F12)
│   └── useDatabase.ts                   # SQLite database access (reused)
│
├── use-cases/
│   ├── sales/
│   │   ├── AddItemToCart.ts             # Add product to cart (barcode/SKU/product_id)
│   │   ├── RemoveItemFromCart.ts        # Remove line from cart
│   │   ├── UpdateCartQuantity.ts        # Update line quantity with validation
│   │   ├── ApplyLineDiscount.ts         # Apply discount to line with approval check
│   │   ├── ApplyCartDiscount.ts         # Apply discount to entire cart with approval
│   │   ├── HoldSale.ts                  # Save draft sale as HELD with note
│   │   ├── RecallSale.ts                # Restore held sale to active cart
│   │   ├── VoidSale.ts                  # Mark sale VOIDED with audit log
│   │   ├── FinalizeSale.ts              # Atomic sale finalization (invoice + stock + audit)
│   │   └── RecalculateTotals.ts         # Recalculate subtotal, discount, tax, total
│
├── stores/
│   ├── cartStore.ts                     # Pinia store for active cart state (lines, totals, customer)
│   ├── registerStore.ts                 # Register UI state (held sales list, shortcuts, focus)
│   └── authStore.ts                     # (existing) User permissions, supervisor approval
│
├── db/
│   ├── schema/
│   │   ├── sales.sql                    # sales, sale_lines, sale_payments, held_sales tables
│   │   └── migrations/
│   │       └── 004_add_sales_tables.sql
│   └── repositories/
│       ├── SaleRepository.ts            # CRUD for sales (draft, held, voided, paid)
│       ├── SaleLineRepository.ts        # CRUD for sale_lines
│       ├── SalePaymentRepository.ts     # CRUD for sale_payments
│       ├── HeldSaleRepository.ts        # CRUD for held_sales
│       └── ProductRepository.ts         # (existing) Product lookup by barcode/SKU/name
│
├── views/
│   ├── register/
│   │   ├── RegisterView.vue             # Main register screen (full-screen, keyboard-focused)
│   │   └── HeldSalesView.vue            # View all held sales (accessible via menu)
│   └── sales/
│       └── SalesHistoryView.vue         # View past sales (for reference, not editing)
│
├── utils/
│   ├── taxCalculations.ts               # Pure functions for tax-inclusive calculations
│   ├── priceFormatting.ts               # PHP currency formatting
│   ├── keyboardShortcuts.ts             # Keyboard event handlers map (F1-F12)
│   └── validators.ts                    # Input validation (quantity > 0, price >= 0)
│
└── types/
    ├── sales.ts                         # TypeScript interfaces (Sale, SaleLine, SalePayment)
    ├── cart.ts                          # Cart, CartLine, CartTotals
    ├── discounts.ts                     # Discount, DiscountType, DiscountApproval
    └── voidReason.ts                    # VoidReason enum

tests/
├── unit/
│   ├── composables/
│   │   ├── useCart.spec.ts              # Test add/remove/update cart operations
│   │   ├── useTaxCalculation.spec.ts    # Test tax-inclusive calculations
│   │   └── useDiscountApproval.spec.ts  # Test discount threshold logic
│   ├── use-cases/
│   │   ├── AddItemToCart.spec.ts        # Test barcode lookup, duplicate handling
│   │   ├── FinalizeSale.spec.ts         # Test atomic transaction rollback
│   │   ├── HoldSale.spec.ts             # Test hold/recall integrity
│   │   └── VoidSale.spec.ts             # Test void audit logging
│   └── utils/
│       └── taxCalculations.spec.ts      # Test pure tax functions
│
└── e2e/
    ├── basic-sale.spec.ts               # Scan-scan-scan-F1-Enter workflow
    ├── cart-editing.spec.ts             # Add, remove, update quantity
    ├── discounts.spec.ts                # Line/cart discounts with approval
    ├── hold-recall.spec.ts              # Hold sale, start new, recall original
    ├── void-sale.spec.ts                # Void with supervisor approval
    └── keyboard-shortcuts.spec.ts       # F-key shortcuts functional
```

**Structure Decision**: Vue 3 SPA with layered architecture (UI → Composables → Use-Cases → Repositories → Database). Follows existing project structure with shadcn-vue components. Sales Register is the core UI of the Sales bounded context. Cart state managed in Pinia with reactive computed totals. Keyboard-first UX with F-key shortcuts. Offline-first with 100% SQLite storage.

## Complexity Tracking

> No constitution violations. This section is not applicable.

---

## Phase 0: Research

**Output**: `research.md`

### Research Tasks

1. **Barcode Scan Event Handling Patterns**
   - Research browser keyboard event interception for barcode scanners (append Enter)
   - Study scan buffering to distinguish scanner input vs manual typing
   - Investigate duplicate scan prevention (debounce vs rate limiting)
   - Research cross-platform scanner support (USB HID, Bluetooth SPP)

2. **Vue Composable Patterns for Complex Cart State**
   - Research reactive cart totals with computed properties (auto-recalculation)
   - Study optimistic UI updates vs database round-trips
   - Investigate composable composition (useCart calls useTaxCalculation)
   - Research Vue 3 reactivity system performance for 100+ line carts

3. **Keyboard Shortcuts in Vue Applications**
   - Research global keyboard event handlers in Vue (useEventListener)
   - Study keyboard shortcut libraries (vueuse/core useKeyboard, Mousetrap.js)
   - Investigate shortcut conflicts with browser defaults (F1-F12)
   - Research modal focus trapping for keyboard navigation

4. **Tax-Inclusive Pricing Calculations**
   - Research Philippine BIR tax-inclusive formula: tax = (price / (1 + rate)) * rate
   - Study rounding rules for tax calculations (round to 2 decimals)
   - Investigate tax breakdown display (subtotal + tax = total)
   - Research handling of tax-exempt products in mixed carts

5. **SQLite Transaction Patterns for Atomic Sale Finalization**
   - Research SQLite transaction isolation levels (default SERIALIZABLE)
   - Study rollback on error patterns (try-catch with explicit rollback)
   - Investigate transaction nesting (savepoints for nested operations)
   - Research better-sqlite3 transaction API (prepare, run, commit)

6. **Hold/Recall Concurrency Patterns**
   - Research optimistic locking (version numbers) for held sales
   - Study device/cashier ownership markers (prevent dual recall)
   - Investigate stale held sale expiration (auto-cleanup after 24h)
   - Research race condition prevention (SELECT FOR UPDATE equivalent in SQLite)

**Research Deliverables**:
- Decision on barcode scan buffering (likely debounce 100ms, append-Enter detection)
- Composable design pattern for cart (reactive Pinia store with computed totals)
- Keyboard shortcut library choice (likely vueuse/core useKeyboard for simplicity)
- Tax calculation utility functions (pure functions, well-tested)
- Transaction wrapper pattern for atomic sale finalization (try-catch with explicit rollback)
- Hold/recall locking strategy (device_id ownership marker, recall checks active status)

---

## Phase 1: Design & Contracts

**Prerequisites**: `research.md` complete

### Data Model (`data-model.md`)

**Entities** (from spec Key Entities section):

1. **sales**
   ```sql
   CREATE TABLE sales (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     device_id TEXT NOT NULL REFERENCES devices(id),
     cashier_user_id TEXT NOT NULL REFERENCES users(id),

     status TEXT NOT NULL,              -- DRAFT, HELD, VOIDED, PAID
     sale_type TEXT NOT NULL DEFAULT 'SALE',  -- SALE, RETURN, EXCHANGE

     subtotal INTEGER NOT NULL DEFAULT 0,  -- centavos
     discount_total INTEGER NOT NULL DEFAULT 0,  -- centavos
     tax_total INTEGER NOT NULL DEFAULT 0,  -- centavos
     total INTEGER NOT NULL DEFAULT 0,  -- centavos

     customer_id TEXT REFERENCES customers(id),
     customer_note TEXT,                -- For held sales (customer name/queue number)

     opened_at TEXT NOT NULL,
     completed_at TEXT,                 -- When status changed to PAID/VOIDED
     held_at TEXT,                      -- When status changed to HELD

     invoice_id TEXT,                   -- Linked after payment

     -- Returns support fields (NULL for regular sales, populated by Feature 009)
     original_sale_id TEXT REFERENCES sales(id),  -- For return/exchange transactions
     return_reason_code TEXT,                     -- Standardized return reason
     approved_by_user_id TEXT REFERENCES users(id), -- Supervisor approval for returns

     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   );

   CREATE INDEX idx_sales_status ON sales(store_id, status);
   CREATE INDEX idx_sales_cashier ON sales(cashier_user_id, opened_at);
   CREATE INDEX idx_sales_device ON sales(device_id, status);
   ```

   **Note**: Returns fields (original_sale_id, return_reason_code, approved_by_user_id) are NULL for regular sales, populated by Feature 009 (Returns & Refunds)

2. **sale_lines**
   ```sql
   CREATE TABLE sale_lines (
     id TEXT PRIMARY KEY,
     sale_id TEXT NOT NULL REFERENCES sales(id),
     product_id TEXT NOT NULL REFERENCES products(id),

     -- Snapshots (immutable after sale finalized)
     product_name_snapshot TEXT NOT NULL,
     sku_snapshot TEXT NOT NULL,

     quantity REAL NOT NULL,
     unit_price INTEGER NOT NULL,  -- centavos
     discount_amount INTEGER NOT NULL DEFAULT 0,  -- centavos
     tax_amount INTEGER NOT NULL DEFAULT 0,  -- centavos
     line_total INTEGER NOT NULL,  -- centavos

     tax_class_id TEXT REFERENCES tax_classes(id),

     created_at TEXT NOT NULL
   );

   CREATE INDEX idx_sale_lines_sale ON sale_lines(sale_id);
   CREATE INDEX idx_sale_lines_product ON sale_lines(product_id);
   ```

3. **sale_payments** (authoritative schema owned by Feature 005 - Payment Processing)
   ```sql
   -- This table is referenced by Sales Register but owned by Feature 005
   -- See specs/005-payment-processing/plan.md for complete schema definition
   -- This feature uses sale_payments for read operations only during finalization
   ```

4. **held_sales** (optional denormalized view for fast recall)
   ```sql
   -- Alternative: Use sales table with status=HELD, this is redundant
   -- Recommendation: Skip separate table, query sales WHERE status='HELD' ORDER BY held_at ASC
   -- If needed for performance (100+ held sales), create view:
   CREATE VIEW held_sales_view AS
   SELECT
     id,
     store_id,
     device_id,
     cashier_user_id,
     customer_note,
     held_at,
     total,
     (SELECT COUNT(*) FROM sale_lines WHERE sale_id = sales.id) as item_count
   FROM sales
   WHERE status = 'HELD'
   ORDER BY held_at ASC;
   ```

5. **audit_ledger** (extend existing table with sale-specific events)
   ```sql
   -- Event types for sales:
   -- SALE_DRAFT_CREATED, SALE_ITEM_ADDED, SALE_ITEM_REMOVED, SALE_DISCOUNT_APPLIED,
   -- SALE_HELD, SALE_RECALLED, SALE_VOIDED, SALE_FINALIZED

   -- Example audit entry for void:
   -- event_type: SALE_VOIDED
   -- entity_type: sale
   -- entity_id: sale.id
   -- actor_user_id: cashier_user_id
   -- payload_json: {"reason": "Customer canceled", "approver_user_id": "...", "original_total": 1500}
   ```

**Validation Rules** (from FR requirements):
- Sales: status must be DRAFT/HELD/VOIDED/PAID, totals must be >= 0
- Sale lines: quantity > 0, unit_price >= 0, line_total = (unit_price * quantity) - discount_amount
- Held sales: customer_note optional (max 200 chars), held_at required when status=HELD
- Void: can only void DRAFT status (pre-payment), post-payment requires refund workflow

**State Transitions**:
```
DRAFT → HELD (Hold action)
HELD → DRAFT (Recall action, restores cart)
DRAFT → VOIDED (Void action with approval)
DRAFT → PAID (Payment finalization, handled by Payment Processing feature)
```

### API Contracts (`contracts/`)

**Composables Interface** (`composables.ts`):

```typescript
// composables/useCart.ts
interface CartLine {
  id: string
  productId: string
  productName: string
  sku: string
  quantity: number
  unitPrice: number
  discountAmount: number
  taxAmount: number
  lineTotal: number
  taxClassId: string
}

interface CartTotals {
  subtotal: number
  discountTotal: number
  taxTotal: number
  total: number
}

interface Cart {
  saleId: string | null
  lines: CartLine[]
  totals: CartTotals
  customerId: string | null
  customerNote: string | null
  status: 'DRAFT' | 'HELD' | 'VOIDED' | 'PAID'
}

export function useCart() {
  const cart: Ref<Cart>
  const isCartEmpty: ComputedRef<boolean>
  const lineCount: ComputedRef<number>

  const addItem: (productId: string, quantity?: number) => Promise<void>
  const removeItem: (lineId: string) => Promise<void>
  const updateQuantity: (lineId: string, quantity: number) => Promise<void>
  const applyLineDiscount: (lineId: string, discount: { type: 'PERCENT' | 'AMOUNT', value: number }, reason: string) => Promise<void>
  const applyCartDiscount: (discount: { type: 'PERCENT' | 'AMOUNT', value: number }, reason: string) => Promise<void>
  const clearCart: () => void
  const recalculateTotals: () => Promise<void>

  return { cart, isCartEmpty, lineCount, addItem, removeItem, updateQuantity, applyLineDiscount, applyCartDiscount, clearCart, recalculateTotals }
}

// composables/useSaleFinalization.ts
interface FinalizeSaleInput {
  saleId: string
  payments: Array<{ method: string, amount: number, reference?: string }>
}

interface FinalizeSaleResult {
  success: boolean
  invoiceId: string
  invoiceNumber: string
  error?: string
}

export function useSaleFinalization() {
  const isFinalizing: Ref<boolean>

  const finalizeSale: (input: FinalizeSaleInput) => Promise<FinalizeSaleResult>

  return { isFinalizing, finalizeSale }
}

// composables/useHeldSales.ts
interface HeldSale {
  id: string
  customerNote: string
  heldAt: string
  itemCount: number
  total: number
}

export function useHeldSales() {
  const heldSales: Ref<HeldSale[]>

  const loadHeldSales: () => Promise<void>
  const holdCurrentSale: (note?: string) => Promise<void>
  const recallSale: (saleId: string) => Promise<void>

  return { heldSales, loadHeldSales, holdCurrentSale, recallSale }
}

// composables/useVoidSale.ts
interface VoidSaleInput {
  saleId: string
  reason: string
  approverUserId?: string
}

export function useVoidSale() {
  const isVoiding: Ref<boolean>

  const voidSale: (input: VoidSaleInput) => Promise<void>

  return { isVoiding, voidSale }
}

// composables/useTaxCalculation.ts
interface TaxCalculationInput {
  price: number
  taxRate: number  // e.g., 0.12 for 12% VAT
}

interface TaxCalculationResult {
  taxAmount: number
  subtotal: number  // Price excluding tax
}

export function useTaxCalculation() {
  const calculateTax: (input: TaxCalculationInput) => TaxCalculationResult
  const calculateLineTax: (line: CartLine, taxRate: number) => number

  return { calculateTax, calculateLineTax }
}

// composables/useKeyboardShortcuts.ts
export function useKeyboardShortcuts() {
  const registerShortcut: (key: string, handler: () => void) => void
  const unregisterShortcut: (key: string) => void
  const enableShortcuts: () => void
  const disableShortcuts: () => void  // For modals

  return { registerShortcut, unregisterShortcut, enableShortcuts, disableShortcuts }
}
```

**Use-Case Signatures** (`use-cases.ts`):

```typescript
// use-cases/sales/AddItemToCart.ts
interface AddItemToCartInput {
  saleId: string
  productId?: string
  barcode?: string
  sku?: string
  quantity: number
}

export class AddItemToCart {
  async execute(input: AddItemToCartInput): Promise<void>
}

// use-cases/sales/RemoveItemFromCart.ts
interface RemoveItemFromCartInput {
  saleId: string
  lineId: string
}

export class RemoveItemFromCart {
  async execute(input: RemoveItemFromCartInput): Promise<void>
}

// use-cases/sales/UpdateCartQuantity.ts
interface UpdateCartQuantityInput {
  saleId: string
  lineId: string
  quantity: number
}

export class UpdateCartQuantity {
  async execute(input: UpdateCartQuantityInput): Promise<void>
}

// use-cases/sales/ApplyLineDiscount.ts
interface ApplyLineDiscountInput {
  saleId: string
  lineId: string
  discountType: 'PERCENT' | 'AMOUNT'
  discountValue: number
  reason: string
  approverUserId?: string  // Required if discount exceeds threshold
}

export class ApplyLineDiscount {
  async execute(input: ApplyLineDiscountInput): Promise<void>
}

// use-cases/sales/HoldSale.ts
interface HoldSaleInput {
  saleId: string
  customerNote?: string
}

export class HoldSale {
  async execute(input: HoldSaleInput): Promise<void>
}

// use-cases/sales/RecallSale.ts
interface RecallSaleInput {
  saleId: string
  deviceId: string
  cashierId: string
}

export class RecallSale {
  async execute(input: RecallSaleInput): Promise<Cart>
}

// use-cases/sales/VoidSale.ts
interface VoidSaleInput {
  saleId: string
  reason: string
  approverUserId?: string  // Required if total exceeds threshold
}

export class VoidSale {
  async execute(input: VoidSaleInput): Promise<void>
}

// use-cases/sales/FinalizeSale.ts
interface FinalizeSaleInput {
  saleId: string
  payments: Array<{
    method: 'CASH' | 'CARD' | 'EWALLET' | 'STORE_CREDIT'
    amount: number
    reference?: string
  }>
}

interface FinalizeSaleResult {
  invoiceId: string
  invoiceNumber: string
  receiptData: ReceiptData
}

export class FinalizeSale {
  async execute(input: FinalizeSaleInput): Promise<FinalizeSaleResult>
  // NOTE: This is coordinated with Payment Processing (Feature #5) and BIR Invoice (Feature #1)
  // This use-case handles:
  // 1. Validate sale status (must be DRAFT)
  // 2. Validate payments (sum must equal total)
  // 3. BEGIN TRANSACTION
  // 4. Create invoice + invoice_lines (call BIR Invoice module)
  // 5. Insert sale_payments
  // 6. Create stock_movements (SALE decrement)
  // 7. Update sale status to PAID, set completed_at
  // 8. Insert audit_ledger (SALE_FINALIZED)
  // 9. COMMIT or ROLLBACK on error
}

// use-cases/sales/RecalculateTotals.ts
interface RecalculateTotalsInput {
  saleId: string
}

interface RecalculateTotalsResult {
  subtotal: number
  discountTotal: number
  taxTotal: number
  total: number
}

export class RecalculateTotals {
  async execute(input: RecalculateTotalsInput): Promise<RecalculateTotalsResult>
}
```

### Quickstart Guide (`quickstart.md`)

**Developer Setup**:

1. Database migration: Run `004_add_sales_tables.sql`
2. Install dependencies (if new): None (uses existing Vue, Vite, SQLite stack)
3. Run tests: `npm run test:unit -- --grep "sales"`
4. Start dev server: `npm run dev`
5. Navigate to `/register` to access sales register
6. Use keyboard shortcuts: F1 (Cash), F8 (Hold), Ctrl+V (Void), Ctrl+? (Help)

**Testing**:
- Unit tests: `npm run test:unit -- src/use-cases/sales`
- E2E tests: `npm run test:e2e -- tests/e2e/basic-sale.spec.ts`

**Key Workflows**:
1. Fast cash sale: Scan 3 items → F1 (Cash) → Enter → Receipt prints → New sale
2. Hold sale: Build cart → F8 (Hold) → Enter note → Cart saved, new sale starts
3. Recall sale: F9 (Recall) → Select held sale → Cart restored
4. Void sale: Build cart → Ctrl+V (Void) → Supervisor PIN → Reason → Cart cleared
5. Apply discount: Select line → Ctrl+D → Enter discount % → Supervisor PIN (if needed) → Applied

---

## Phase 2: Tasks (Not Created by /plan)

Phase 2 tasks will be generated by the `/tasks` command based on user stories in `spec.md`. This phase is **NOT** part of the `/plan` command output.

Expected task categories:
- P1: Scan products and build cart with real-time totals
- P2: Remove items and edit quantities in cart
- P3: Apply discounts to line items or entire cart
- P4: Hold/suspend and recall sales for later completion
- P5: Void pre-payment transactions with supervisor approval
- Testing: Unit tests, E2E tests for each priority
- Infrastructure: Database setup, keyboard shortcuts, barcode handling

---

## Implementation Notes

### Core Workflow: Atomic Sale Finalization

**Sale Finalization Transaction** (see `.docs/05-workflows.md` Section 1.2):

```typescript
// Pseudo-code for FinalizeSale use-case
async execute(input: FinalizeSaleInput): Promise<FinalizeSaleResult> {
  const db = getDatabase()

  try {
    // BEGIN TRANSACTION
    db.prepare('BEGIN').run()

    // 1. Validate sale status (must be DRAFT)
    const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(input.saleId)
    if (sale.status !== 'DRAFT') {
      throw new Error('Sale must be in DRAFT status to finalize')
    }

    // 2. Validate payments sum equals total
    const paymentSum = input.payments.reduce((sum, p) => sum + p.amount, 0)
    if (Math.abs(paymentSum - sale.total) > 0.01) {
      throw new Error('Payment amount must equal sale total')
    }

    // 3. Create invoice + invoice_lines (call BIR Invoice module)
    const invoice = await createInvoice({
      saleId: sale.id,
      storeId: sale.store_id,
      subtotal: sale.subtotal,
      discountTotal: sale.discount_total,
      taxTotal: sale.tax_total,
      total: sale.total,
      lines: saleLines
    })

    // 4. Insert sale_payments
    for (const payment of input.payments) {
      db.prepare('INSERT INTO sale_payments (id, sale_id, payment_method, amount, reference, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        .run(generateId(), sale.id, payment.method, payment.amount, payment.reference, now())
    }

    // 5. Create stock_movements (SALE decrement)
    for (const line of saleLines) {
      db.prepare('INSERT INTO stock_movements (id, store_id, product_id, movement_type, quantity, reference_type, reference_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .run(generateId(), sale.store_id, line.product_id, 'SALE', -line.quantity, 'SALE', sale.id, now())
    }

    // 6. Update sale status to PAID, set completed_at, link invoice_id
    db.prepare('UPDATE sales SET status = ?, completed_at = ?, invoice_id = ?, updated_at = ? WHERE id = ?')
      .run('PAID', now(), invoice.id, now(), sale.id)

    // 7. Insert audit_ledger (SALE_FINALIZED)
    db.prepare('INSERT INTO audit_ledger (id, store_id, device_id, actor_user_id, event_type, entity_type, entity_id, payload_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(generateId(), sale.store_id, sale.device_id, sale.cashier_user_id, 'SALE_FINALIZED', 'sale', sale.id, JSON.stringify({ invoiceId: invoice.id, total: sale.total }), now())

    // COMMIT TRANSACTION
    db.prepare('COMMIT').run()

    return { invoiceId: invoice.id, invoiceNumber: invoice.invoice_number, receiptData: buildReceiptData(invoice) }
  } catch (error) {
    // ROLLBACK on error
    db.prepare('ROLLBACK').run()
    throw error
  }
}
```

### Keyboard Shortcut Mapping

**F-Key Shortcuts** (see `.docs/04-ui-ux.md` Section 5):

| Key | Action | Description |
|-----|--------|-------------|
| F1 | Cash Payment | Open cash payment dialog (or instant finalize if exact cash) |
| F2 | Card Payment | Open card payment dialog |
| F3 | E-Wallet | Open e-wallet payment dialog |
| F4 | Split Payment | Open split payment dialog (multiple tenders) |
| F5 | Search Product | Focus product search input (default state) |
| F6 | Apply Discount | Open discount dialog for selected line or cart |
| F7 | Customer Lookup | Open customer search/link dialog |
| F8 | Hold Sale | Hold current sale with optional note |
| F9 | Recall Sale | Open recall sales dialog |
| F10 | Void Sale | Void current sale (requires approval) |
| F11 | Print Last Receipt | Reprint last receipt |
| F12 | Settings | Open register settings |
| Ctrl+? | Help | Show keyboard shortcut overlay |

**Implementation Pattern**:

```typescript
// composables/useKeyboardShortcuts.ts
export function useKeyboardShortcuts() {
  const shortcuts = ref<Map<string, () => void>>(new Map())
  const enabled = ref(true)

  const handleKeydown = (e: KeyboardEvent) => {
    if (!enabled.value) return

    const key = e.key
    const handler = shortcuts.value.get(key)

    if (handler) {
      e.preventDefault()
      handler()
    }
  }

  onMounted(() => {
    window.addEventListener('keydown', handleKeydown)
  })

  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeydown)
  })

  const registerShortcut = (key: string, handler: () => void) => {
    shortcuts.value.set(key, handler)
  }

  const disableShortcuts = () => {
    enabled.value = false
  }

  const enableShortcuts = () => {
    enabled.value = true
  }

  return { registerShortcut, disableShortcuts, enableShortcuts }
}

// Usage in RegisterView.vue
const { registerShortcut } = useKeyboardShortcuts()

registerShortcut('F1', () => openCashPayment())
registerShortcut('F8', () => holdSale())
registerShortcut('F10', () => voidSale())
```

### Tax-Inclusive Pricing Calculation

**Formula** (per Philippine BIR, see `.docs/06-bir-compliance-ph.md`):

```
Given: price (tax-inclusive), rate (e.g., 0.12 for 12% VAT)
Subtotal (tax-exclusive) = price / (1 + rate)
Tax = subtotal * rate
OR equivalently:
Tax = (price / (1 + rate)) * rate
Total = price (already includes tax)
```

**Example**:
- Product price: ₱45.00 (tax-inclusive)
- VAT rate: 12% (0.12)
- Subtotal = 45 / 1.12 = ₱40.18
- Tax = 40.18 * 0.12 = ₱4.82
- Total = 40.18 + 4.82 = ₱45.00 ✓

**Implementation**:

```typescript
// utils/taxCalculations.ts
export function calculateTaxInclusive(price: number, rate: number): { subtotal: number; tax: number } {
  const subtotal = price / (1 + rate)
  const tax = subtotal * rate
  return {
    subtotal: roundToTwo(subtotal),
    tax: roundToTwo(tax)
  }
}

function roundToTwo(value: number): number {
  return Math.round(value * 100) / 100
}

// Usage in RecalculateTotals use-case
const lines = db.prepare('SELECT * FROM sale_lines WHERE sale_id = ?').all(saleId)
let subtotal = 0
let taxTotal = 0

for (const line of lines) {
  const taxRate = getTaxRate(line.tax_class_id)  // e.g., 0.12
  const linePrice = (line.unit_price * line.quantity) - line.discount_amount
  const { subtotal: lineSubtotal, tax: lineTax } = calculateTaxInclusive(linePrice, taxRate)

  subtotal += lineSubtotal
  taxTotal += lineTax

  // Update line tax_amount
  db.prepare('UPDATE sale_lines SET tax_amount = ? WHERE id = ?').run(lineTax, line.id)
}

const total = subtotal + taxTotal
```

### Hold/Recall Concurrency Prevention

**Problem**: Two cashiers recall same held sale simultaneously → data corruption

**Solution**: Device ownership marker + status check

```typescript
// use-cases/sales/RecallSale.ts
async execute(input: RecallSaleInput): Promise<Cart> {
  const db = getDatabase()

  // 1. Check sale status and device ownership
  const sale = db.prepare('SELECT * FROM sales WHERE id = ? AND status = ?').get(input.saleId, 'HELD')

  if (!sale) {
    throw new Error('Sale not found or not in HELD status')
  }

  // 2. Check if another device/cashier is already working on this sale
  // (Optional: Add device_id_lock column to sales table)
  // For simplicity: Trust that UI prevents dual recall by disabling recalled items

  // 3. Update status to DRAFT, restore to current device
  db.prepare('UPDATE sales SET status = ?, device_id = ?, cashier_user_id = ?, updated_at = ? WHERE id = ?')
    .run('DRAFT', input.deviceId, input.cashierId, now(), sale.id)

  // 4. Load sale lines
  const lines = db.prepare('SELECT * FROM sale_lines WHERE sale_id = ?').all(sale.id)

  // 5. Return cart
  return {
    saleId: sale.id,
    lines: lines.map(mapToCartLine),
    totals: { subtotal: sale.subtotal, discountTotal: sale.discount_total, taxTotal: sale.tax_total, total: sale.total },
    customerId: sale.customer_id,
    customerNote: sale.customer_note,
    status: 'DRAFT'
  }
}
```

**UI Pattern**: Held sales list shows "Currently active on Device 2" if recalled by another terminal

### Performance Optimizations

- **Indexes**: Compound indexes on (store_id, status), (device_id, status), (sale_id) for fast lookups
- **Query Optimization**: Use prepared statements for repeated queries (addItem, updateQuantity)
- **Reactive Totals**: Compute totals in Vue computed properties (no DB query needed for display)
- **Debounce Scan**: Buffer barcode scans (100ms) to prevent duplicate adds on rapid scanning
- **Lazy Loading**: Load held sales only when Recall dialog opened (not on register mount)

---

## Deployment Checklist

- [ ] Database migration 004 applied to production database
- [ ] Keyboard shortcuts tested on target hardware (F-keys not blocked by OS)
- [ ] Barcode scanner tested (append-Enter mode configured)
- [ ] Tax calculations verified with BIR-compliant formulas (tax-inclusive pricing)
- [ ] Sale finalization tested with rollback scenarios (stock decrement fails → rollback)
- [ ] Hold/recall tested with 20+ simultaneous held sales (performance, concurrency)
- [ ] Void audit logging verified (SALE_VOIDED events in audit_ledger)
- [ ] Discount approval workflow tested (threshold exceeded → supervisor PIN required)
- [ ] Offline functionality verified (all cart operations work without network)
- [ ] Receipt printing tested (invoice data from finalized sale)

---

## References

- **Spec**: [spec.md](./spec.md) - Feature requirements and user stories
- **Constitution**: `.specify/memory/constitution.md` - Core principles (offline-first, data integrity, compliance)
- **Architecture**: `.docs/02-architecture.md` - Layered design (UI → Use-Cases → Domain → Infrastructure)
- **Data Model**: `.docs/03-data-model.md` - Sales schema (sales, sale_lines, sale_payments, audit_ledger)
- **Workflows**: `.docs/05-workflows.md` - Sale lifecycle state machine (DRAFT → HELD → PAID → VOIDED)
- **UI/UX**: `.docs/04-ui-ux.md` - Register screen layout, keyboard shortcuts, fast cash sale workflow
- **BIR Compliance**: `.docs/06-bir-compliance-ph.md` - Tax-inclusive pricing, invoice requirements
- **Testing Standards**: `.docs/12-testing-and-quality.md` - Testing requirements, Definition of Done
