# Implementation Plan: Returns & Refunds

**Branch**: `009-returns-refunds` | **Date**: 2026-01-21 | **Spec**: [spec.md](./spec.md)

## Summary

Implement comprehensive returns and refunds system with original invoice lookup, partial returns, multiple refund methods (cash, card, e-wallet, store credit), no-receipt returns with supervisor approval, automatic stock restoration via compensating movements, and BIR-compliant return invoices. Offline-first with < 5 second return finalization, atomic database transactions for return creation + stock movements + refund payments, and complete audit logging.

## Technical Context

**Language/Version**: TypeScript 5.x, Vue 3 (Composition API)
**Primary Dependencies**: Vue 3, Pinia, Vue Router, shadcn-vue, Vite, better-sqlite3
**Storage**: SQLite (local database, offline-first)
**Testing**: Vitest (unit tests), Playwright (E2E tests)
**Target Platform**: Desktop (Electron) - primary, Mobile (Capacitor) - future
**Project Type**: Web application (Vue SPA with future Electron/Capacitor wrappers)
**Performance Goals**: Invoice lookup < 500ms, return finalization < 5s, receipt print < 3s
**Constraints**: Offline-capable (100% SQLite), atomic transactions, BIR compliance, append-only fiscal records
**Scale/Scope**: Support 50,000+ sales, handle partial returns, multi-payment refunds, configurable return policies

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle Compliance

✅ **I. Offline-First**: All return operations work 100% offline using local SQLite with invoice lookup and refund processing
✅ **II. Data Integrity & Auditability**: All returns logged to audit_ledger with dual-user IDs for supervisor approvals; return transactions are immutable
✅ **III. Compliance-Oriented**: Return invoices follow BIR requirements; returns affect Z-reading and eSales Journal; fiscal data integrity maintained
✅ **IV. Test-Driven Development**: Each user story (P1-P5) has test scenarios; tests written before implementation
✅ **V. Extensibility & Modularity**: Returns is a bounded context extending Sales module; configurable return policies per store

### Gates

✅ **Security**: Supervisor approval for no-receipt returns, policy overrides logged with both user IDs
✅ **Performance**: Invoice lookup < 500ms (indexed queries), return finalization < 5s (atomic transactions)
✅ **Technology**: Vue 3 + Pinia for state, shadcn-vue Dialog/DataTable for UI, SQLite transactions for atomicity
✅ **Compliance**: Return invoices are BIR-compliant, stock movements are append-only, refunds tracked in fiscal journal
✅ **Documentation**: References `.docs/05-workflows.md`, `.docs/03-data-model.md`, `.docs/06-bir-compliance-ph.md`

**GATE STATUS**: ✅ PASS - No violations. All constitution principles satisfied.

## Project Structure

### Documentation (this feature)

```text
specs/009-returns-refunds/
├── plan.md              # This file
├── research.md          # Phase 0: Return policy patterns, refund routing, stock reversal
├── data-model.md        # Phase 1: Return transaction model, refund policies table
├── quickstart.md        # Phase 1: Developer setup, test returns
├── contracts/           # Phase 1: API contracts
│   ├── composables.ts   # useReturns, useReturnPolicy, useRefundProcessor
│   └── use-cases.ts     # ProcessReturn, LookupInvoice, ValidateReturnPolicy
└── tasks.md             # Phase 2: Implementation tasks (created by /tasks command)
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── ui/                              # shadcn-vue base components (reused)
│   │   ├── data-table/                  # Reusable DataTable (for return history)
│   │   ├── dialog/
│   │   ├── form/
│   │   ├── input/
│   │   ├── button/
│   │   ├── alert/
│   │   ├── select/
│   │   ├── checkbox/
│   │   └── badge/
│   ├── returns/                         # Return components
│   │   ├── InvoiceLookupDialog.vue      # Search original sale by invoice/date/customer
│   │   ├── ReturnItemSelector.vue       # Select items & quantities from original sale
│   │   ├── RefundMethodSelector.vue     # Choose refund method (cash/card/e-wallet/store credit)
│   │   ├── ReturnReasonDialog.vue       # Select return reason code + notes
│   │   ├── SupervisorApprovalOverlay.vue # Supervisor approval for no-receipt/policy overrides (reused from auth)
│   │   ├── ReturnSummaryView.vue        # Review return before finalization
│   │   ├── ReturnReceiptPreview.vue     # Preview return receipt
│   │   ├── PolicyViolationWarning.vue   # Display policy warnings (date, category, amount)
│   │   ├── NoReceiptReturnForm.vue      # No-receipt return workflow
│   │   └── ExchangeWorkflow.vue         # Exchange (return + new sale) UI
│   ├── sales/
│   │   └── SaleSearchDialog.vue         # Reusable sale search (used by invoice lookup)
│   └── shared/
│       ├── MoneyDisplay.vue             # Formatted currency display
│       ├── StatusBadge.vue              # Status indicators (reused)
│       └── QuantityAdjuster.vue         # +/- quantity controls
│
├── composables/
│   ├── useReturns.ts                    # Return workflow management
│   ├── useReturnPolicy.ts               # Return policy validation
│   ├── useRefundProcessor.ts            # Refund payment processing
│   ├── useInvoiceLookup.ts              # Invoice search and retrieval
│   ├── useStockRestoration.ts           # Stock movement creation for returns
│   └── useAuditLogger.ts                # Log return events (reused)
│
├── use-cases/
│   ├── returns/
│   │   ├── ProcessReturn.ts             # Create return transaction + stock + refund (atomic)
│   │   ├── LookupInvoice.ts             # Search sales by invoice/date/barcode
│   │   ├── ValidateReturnPolicy.ts      # Check return eligibility (time, category, quantity)
│   │   ├── CalculateRefundAmount.ts     # Compute refund from selected items
│   │   ├── CreateReturnInvoice.ts       # Generate BIR-compliant return invoice
│   │   ├── RestoreStock.ts              # Create RETURN stock movements
│   │   ├── ProcessRefundPayment.ts      # Create refund payment records
│   │   ├── ProcessNoReceiptReturn.ts    # No-receipt return with supervisor approval
│   │   ├── ProcessExchange.ts           # Exchange workflow (return + sale)
│   │   └── ValidateReturnQuantity.ts    # Prevent over-returning (track returned qty)
│
├── stores/
│   ├── returnsStore.ts                  # Pinia store for active return workflow state
│   └── returnHistoryStore.ts            # Pinia store for return history queries
│
├── db/
│   ├── schema/
│   │   ├── returns.sql                  # Return-specific tables (return policies, etc.)
│   │   └── migrations/
│   │       └── 009_add_return_tracking.sql
│   └── repositories/
│       ├── SaleRepository.ts            # Extended for return sale queries (reused)
│       ├── ReturnRepository.ts          # Return-specific queries (returned quantities, history)
│       └── ReturnPolicyRepository.ts    # Return policy CRUD
│
├── router/
│   └── index.ts                         # Add /returns route
│
├── views/
│   ├── returns/
│   │   ├── ReturnsView.vue              # Main returns screen (lookup + process)
│   │   ├── ReturnHistoryView.vue        # Return history list & filters
│   │   └── ReturnDetailsView.vue        # View completed return details
│   └── sales/
│       └── ExchangeView.vue             # Exchange workflow screen
│
├── utils/
│   ├── returnPolicyEvaluator.ts         # Return policy validation logic
│   ├── refundCalculator.ts              # Refund amount calculation (proportional tax, discounts)
│   └── returnReceiptFormatter.ts        # Format return receipt text
│
└── types/
    ├── returns.ts                       # Return, ReturnLine, ReturnPolicy, RefundPayment interfaces
    └── refundMethods.ts                 # RefundMethod enum, payment routing types

tests/
├── unit/
│   ├── composables/
│   │   ├── useReturns.spec.ts           # Test return workflow
│   │   └── useReturnPolicy.spec.ts      # Test policy validation
│   ├── use-cases/
│   │   ├── ProcessReturn.spec.ts        # Test atomic return creation
│   │   ├── ValidateReturnPolicy.spec.ts # Test policy rules
│   │   └── CalculateRefundAmount.spec.ts # Test refund calculation
│   └── utils/
│       └── refundCalculator.spec.ts     # Test refund math
│
└── e2e/
    ├── return-with-receipt.spec.ts      # Full return workflow with invoice
    ├── partial-return.spec.ts           # Partial quantity returns
    ├── no-receipt-return.spec.ts        # No-receipt with supervisor approval
    ├── refund-routing.spec.ts           # Refund method selection and processing
    └── exchange.spec.ts                 # Exchange workflow
```

**Structure Decision**: Vue 3 SPA with layered architecture. Returns is an extension of the Sales bounded context, reusing sales tables (`sales`, `sale_lines`, `sale_payments`) with `sale_type=RETURN`. Returns module adds return-specific validation, policy enforcement, and stock restoration logic. Atomic database transactions ensure consistency across return transaction, stock movements, refund payments, and audit logs.

## Complexity Tracking

> No constitution violations. This section is not applicable.

---

## Phase 0: Research

**Output**: `research.md`

### Research Tasks

1. **Return Data Model Patterns**
   - Research return transaction modeling: separate table vs sale_type=RETURN in sales table
   - Study return line representation: negative quantities vs separate return_lines table
   - Investigate linking returns to original sales (original_sale_id foreign key)
   - Decision: Reuse `sales` table with `sale_type=RETURN` for fiscal consistency

2. **Return Policy Configuration**
   - Research configurable return policies: time windows, category restrictions, amount limits
   - Study return policy enforcement points (pre-approval, post-selection)
   - Investigate policy override mechanisms (supervisor approval + reason codes)
   - Deliverable: Return policy schema and validation patterns

3. **Stock Restoration Strategies**
   - Research compensating stock movements (RETURN movement_type)
   - Study stock restoration for damaged vs resaleable items
   - Investigate stock location handling (return to original location vs default)
   - Deliverable: Stock movement creation pattern for returns

4. **Refund Payment Routing**
   - Research refund method matching (original payment method vs customer preference)
   - Study split payment refund proration (₱500 cash + ₱500 card → how to refund?)
   - Investigate store credit implementation (balance vs voucher)
   - Deliverable: Refund payment processing logic

5. **Returned Quantity Tracking**
   - Research preventing duplicate/over-returns (track returned qty per sale line)
   - Study return history queries (which items already returned from invoice)
   - Investigate partial return tracking (qty 5 sold → qty 2 returned → qty 3 remaining returnable)
   - Deliverable: Returned quantity aggregation queries

6. **BIR Compliance for Returns**
   - Research BIR return invoice requirements (format, fields, numbering)
   - Study return impact on fiscal journal (eSales, Z-readings: gross sales - returns = net sales)
   - Investigate return invoice series (separate series vs same as sales)
   - Deliverable: Return invoice generation patterns

**Research Deliverables**:
- Return transaction model: `sale_type=RETURN` with `original_sale_id` link
- Return policy schema: `return_policies` table with time_window, category_restrictions, etc.
- Stock restoration: Automatic RETURN movements with positive quantity, linked to return_sale_id
- Refund routing: Match original payment method with override option (supervisor approval)
- Returned quantity: Aggregate query `SUM(returned_qty) GROUP BY original_sale_line_id`
- Return invoice: BIR-compliant invoice with "RETURN" indicator, links to original invoice

---

## Phase 1: Design & Contracts

**Prerequisites**: `research.md` complete

### Data Model (`data-model.md`)

**Entities**:

1. **sales** (extended for returns)
   ```sql
   -- Existing sales table reused for returns
   -- When sale_type='RETURN', additional semantics apply:

   CREATE TABLE sales (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     device_id TEXT NOT NULL REFERENCES devices(id),
     cashier_user_id TEXT NOT NULL REFERENCES users(id),

     status TEXT NOT NULL,              -- PAID (returns are immediately PAID)
     sale_type TEXT NOT NULL,           -- 'SALE' | 'RETURN' | 'EXCHANGE'

     subtotal INTEGER NOT NULL,  -- centavos
     discount_total INTEGER NOT NULL,  -- centavos
     tax_total INTEGER NOT NULL,  -- centavos
     total INTEGER NOT NULL,  -- centavos

     -- Return-specific fields
     original_sale_id TEXT REFERENCES sales(id),  -- NULL for no-receipt returns
     return_reason_code TEXT,           -- 'DEFECTIVE', 'WRONG_ITEM', 'CHANGED_MIND', 'NO_RECEIPT', etc.
     approved_by_user_id TEXT REFERENCES users(id),  -- Supervisor for no-receipt/overrides

     customer_id TEXT,
     notes TEXT,

     opened_at TEXT NOT NULL,
     completed_at TEXT,

     invoice_id TEXT,                   -- Links to return invoice

     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   );

   CREATE INDEX idx_sales_original_sale ON sales(original_sale_id);
   CREATE INDEX idx_sales_return_type ON sales(sale_type, status);
   ```

2. **sale_lines** (extended for return lines)
   ```sql
   -- Return lines reference original sale lines for tracking

   CREATE TABLE sale_lines (
     id TEXT PRIMARY KEY,
     sale_id TEXT NOT NULL REFERENCES sales(id),
     product_id TEXT NOT NULL REFERENCES products(id),
     description TEXT NOT NULL,         -- Snapshot of product name
     quantity REAL NOT NULL,            -- Positive quantity (items returned)
     unit_price INTEGER NOT NULL,  -- centavos
     discount_amount INTEGER NOT NULL DEFAULT 0,  -- centavos
     tax_amount INTEGER NOT NULL DEFAULT 0,  -- centavos
     line_total INTEGER NOT NULL,  -- centavos
     tax_class_id TEXT REFERENCES tax_classes(id),

     -- Return-specific field
     original_sale_line_id TEXT REFERENCES sale_lines(id),  -- Links to original sale line

     created_at TEXT NOT NULL
   );

   CREATE INDEX idx_sale_lines_original ON sale_lines(original_sale_line_id);
   ```

3. **sale_payments** (extended for refund payments)
   ```sql
   -- Refund payments use negative amounts or positive amounts with is_refund flag

   CREATE TABLE sale_payments (
     id TEXT PRIMARY KEY,
     sale_id TEXT NOT NULL REFERENCES sales(id),
     payment_method TEXT NOT NULL,      -- 'CASH', 'CARD', 'EWALLET', 'STORE_CREDIT'
     amount INTEGER NOT NULL,  -- centavos
     reference TEXT,                    -- Card terminal ref, GCash ref, voucher ID
     is_refund INTEGER NOT NULL DEFAULT 0,  -- 1 for refunds, 0 for payments
     created_at TEXT NOT NULL
   );

   CREATE INDEX idx_sale_payments_refund ON sale_payments(sale_id, is_refund);
   ```

4. **return_policies**
   ```sql
   CREATE TABLE return_policies (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),

     -- Time window rules
     return_window_days INTEGER NOT NULL DEFAULT 30,

     -- Category restrictions (JSON array of category_ids)
     restricted_categories TEXT,         -- JSON: ["cat_id_1", "cat_id_2"]

     -- No-receipt return rules
     require_supervisor_for_no_receipt INTEGER NOT NULL DEFAULT 1,
     no_receipt_max_amount INTEGER NOT NULL DEFAULT 50000,  -- centavos
     no_receipt_allowed_categories TEXT, -- JSON: ["cat_id_x"] or NULL for all

     -- High-value return threshold
     high_value_return_threshold INTEGER NOT NULL DEFAULT 500000,  -- centavos
     require_supervisor_for_high_value INTEGER NOT NULL DEFAULT 1,

     -- General settings
     allow_opened_products INTEGER NOT NULL DEFAULT 1,
     allow_partial_returns INTEGER NOT NULL DEFAULT 1,

     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,

     UNIQUE(store_id)  -- One policy per store
   );
   ```

5. **return_quantity_tracking** (view for returned quantities)
   ```sql
   -- This is a VIEW to aggregate returned quantities per original sale line
   CREATE VIEW return_quantity_tracking AS
   SELECT
     osl.id AS original_sale_line_id,
     osl.sale_id AS original_sale_id,
     osl.product_id,
     osl.quantity AS original_quantity,
     COALESCE(SUM(rsl.quantity), 0) AS total_returned_quantity,
     osl.quantity - COALESCE(SUM(rsl.quantity), 0) AS remaining_returnable_quantity
   FROM sale_lines osl
   LEFT JOIN sale_lines rsl ON rsl.original_sale_line_id = osl.id
   LEFT JOIN sales rs ON rs.id = rsl.sale_id AND rs.sale_type = 'RETURN' AND rs.status = 'PAID'
   GROUP BY osl.id, osl.sale_id, osl.product_id, osl.quantity;
   ```

6. **stock_movements** (extended for RETURN movements)
   ```sql
   -- Existing stock_movements table supports movement_type='RETURN'

   CREATE TABLE stock_movements (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     product_id TEXT NOT NULL REFERENCES products(id),
     location_id TEXT REFERENCES inventory_locations(id),
     movement_type TEXT NOT NULL,        -- 'SALE', 'RETURN', 'RECEIVE', 'ADJUST', etc.
     quantity REAL NOT NULL,             -- Positive for RETURN (restores stock)
     unit_cost INTEGER,  -- centavos
     reference_type TEXT,                -- 'SALE_ID'
     reference_id TEXT,                  -- Return sale_id
     reason_code TEXT,                   -- Return reason
     created_by_user_id TEXT REFERENCES users(id),
     created_at TEXT NOT NULL
   );

   CREATE INDEX idx_stock_movements_return ON stock_movements(movement_type, reference_id);
   ```

7. **invoices** (extended for return invoices)
   ```sql
   -- Existing invoices table supports return invoices

   CREATE TABLE invoices (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     series_id TEXT NOT NULL REFERENCES invoice_series(id),
     invoice_number TEXT NOT NULL,        -- Unique return invoice number
     invoice_date TEXT NOT NULL,

     -- Return-specific fields
     invoice_type TEXT NOT NULL DEFAULT 'SALE',  -- 'SALE' | 'RETURN'
     original_invoice_id TEXT REFERENCES invoices(id),  -- Links to original sale invoice

     buyer_name TEXT,
     buyer_tin TEXT,
     buyer_address TEXT,
     vat_status TEXT NOT NULL,            -- VAT / NON_VAT
     subtotal INTEGER NOT NULL,  -- centavos
     discount_total INTEGER NOT NULL,  -- centavos
     tax_total INTEGER NOT NULL,  -- centavos
     total INTEGER NOT NULL,  -- centavos
     linked_sale_id TEXT,                 -- Return sale_id
     status TEXT NOT NULL,                -- 'ISSUED', 'VOIDED'
     issued_at TEXT NOT NULL,
     created_at TEXT NOT NULL,
     UNIQUE(store_id, invoice_number)
   );

   CREATE INDEX idx_invoices_return_type ON invoices(invoice_type, status);
   CREATE INDEX idx_invoices_original ON invoices(original_invoice_id);
   ```

8. **audit_ledger** (extend event types for returns)
   ```sql
   -- Add return event types:
   -- 'RETURN_PROCESSED', 'RETURN_VOIDED', 'NO_RECEIPT_RETURN_APPROVED',
   -- 'RETURN_POLICY_OVERRIDE', 'EXCHANGE_COMPLETED'

   -- Example audit entry for return:
   -- {
   --   event_type: 'RETURN_PROCESSED',
   --   entity_type: 'SALE',
   --   entity_id: 'return_sale_id',
   --   payload_json: {
   --     original_sale_id: 'xxx',
   --     original_invoice_number: 'SI-2026-00123',
   --     refund_amount: 450.00,
   --     refund_method: 'CASH',
   --     return_reason_code: 'DEFECTIVE',
   --     cashier_user_id: 'user_1',
   --     approved_by_user_id: 'user_2'  // if supervisor approval
   --   }
   -- }
   ```

**Validation Rules**:
- Return sales: `sale_type='RETURN'`, `status='PAID'`, `total > 0`, `completed_at NOT NULL`
- Return lines: `quantity > 0`, `unit_price` matches original sale line price
- Return quantities: `SUM(returned_qty) <= original_qty` per sale line (enforced by ValidateReturnQuantity use-case)
- Return policy: `return_window_days >= 0`, `no_receipt_max_amount >= 0`
- Refund payments: `amount > 0` (or negative if accounting convention), `is_refund=1`

**State Transitions**:
- Return sale: Immediately created as `status=PAID` (no DRAFT state for returns)
- Original sale: Status does not change when returned (remains PAID), but returned quantities tracked separately
- Stock movements: RETURN movements created atomically with return finalization

### API Contracts (`contracts/`)

**Composables Interface** (`composables.ts`):

```typescript
// composables/useReturns.ts
interface ProcessReturnInput {
  originalSaleId?: string  // NULL for no-receipt returns
  returnLines: Array<{
    originalSaleLineId?: string
    productId: string
    quantity: number
    unitPrice: number
    lineTotal: number
  }>
  refundMethod: 'CASH' | 'CARD' | 'EWALLET' | 'STORE_CREDIT'
  refundReference?: string  // Terminal ref, voucher ID
  returnReasonCode: string
  notes?: string
  approvedByUserId?: string  // For no-receipt/overrides
}

interface ProcessReturnOutput {
  success: boolean
  returnSale?: Sale
  returnInvoice?: Invoice
  stockMovements?: StockMovement[]
  refundPayment?: SalePayment
  error?: string
}

export function useReturns() {
  const activeReturn: Ref<ProcessReturnInput | null>
  const isProcessing: Ref<boolean>

  const lookupInvoice: (invoiceNumber: string) => Promise<Sale | null>
  const searchSales: (criteria: SaleSearchCriteria) => Promise<Sale[]>
  const selectReturnItems: (originalSale: Sale, items: ReturnItemSelection[]) => void
  const calculateRefundAmount: (returnLines: ReturnLine[]) => number
  const processReturn: (input: ProcessReturnInput) => Promise<ProcessReturnOutput>
  const printReturnReceipt: (returnSaleId: string) => Promise<void>

  return {
    activeReturn,
    isProcessing,
    lookupInvoice,
    searchSales,
    selectReturnItems,
    calculateRefundAmount,
    processReturn,
    printReturnReceipt
  }
}

// composables/useReturnPolicy.ts
interface ReturnPolicyValidationInput {
  originalSale?: Sale
  returnLines: ReturnLine[]
  returnReasonCode: string
  hasReceipt: boolean
}

interface ReturnPolicyValidationOutput {
  isValid: boolean
  violations: Array<{
    type: 'TIME_WINDOW' | 'CATEGORY_RESTRICTED' | 'QUANTITY_EXCEEDED' | 'AMOUNT_LIMIT'
    message: string
    requiresSupervisorOverride: boolean
  }>
  requiresSupervisorApproval: boolean
}

export function useReturnPolicy() {
  const returnPolicy: Ref<ReturnPolicy | null>

  const fetchReturnPolicy: () => Promise<ReturnPolicy>
  const validateReturn: (input: ReturnPolicyValidationInput) => Promise<ReturnPolicyValidationOutput>
  const checkTimeWindow: (saleDate: string) => boolean
  const checkCategoryRestrictions: (productIds: string[]) => boolean
  const checkQuantityLimits: (originalSaleLineId: string, returnQty: number) => Promise<boolean>

  return {
    returnPolicy,
    fetchReturnPolicy,
    validateReturn,
    checkTimeWindow,
    checkCategoryRestrictions,
    checkQuantityLimits
  }
}

// composables/useRefundProcessor.ts
interface RefundPaymentInput {
  returnSaleId: string
  refundMethod: 'CASH' | 'CARD' | 'EWALLET' | 'STORE_CREDIT'
  amount: number
  reference?: string
  originalPayments?: SalePayment[]  // For refund routing
}

export function useRefundProcessor() {
  const suggestRefundMethod: (originalPayments: SalePayment[]) => string
  const createRefundPayment: (input: RefundPaymentInput) => Promise<SalePayment>
  const prorateRefund: (originalPayments: SalePayment[], refundAmount: number) => Array<{ method: string; amount: number }>

  return {
    suggestRefundMethod,
    createRefundPayment,
    prorateRefund
  }
}

// composables/useInvoiceLookup.ts
interface SaleSearchCriteria {
  invoiceNumber?: string
  dateFrom?: string
  dateTo?: string
  customerName?: string
  productBarcode?: string
  saleId?: string
}

export function useInvoiceLookup() {
  const searchResults: Ref<Sale[]>
  const isSearching: Ref<boolean>

  const searchSales: (criteria: SaleSearchCriteria) => Promise<Sale[]>
  const getSaleDetails: (saleId: string) => Promise<Sale & { lines: SaleLine[]; payments: SalePayment[] }>
  const getReturnHistory: (originalSaleId: string) => Promise<Sale[]>

  return {
    searchResults,
    isSearching,
    searchSales,
    getSaleDetails,
    getReturnHistory
  }
}
```

**Use-Case Signatures** (`use-cases.ts`):

```typescript
// use-cases/returns/ProcessReturn.ts
interface ProcessReturnInput {
  storeId: string
  deviceId: string
  cashierUserId: string
  originalSaleId?: string  // NULL for no-receipt
  returnLines: Array<{
    originalSaleLineId?: string
    productId: string
    description: string
    quantity: number
    unitPrice: number
    discountAmount: number
    taxAmount: number
    lineTotal: number
  }>
  refundMethod: 'CASH' | 'CARD' | 'EWALLET' | 'STORE_CREDIT'
  refundAmount: number
  refundReference?: string
  returnReasonCode: string
  notes?: string
  approvedByUserId?: string
}

interface ProcessReturnOutput {
  success: boolean
  returnSale?: Sale
  returnInvoice?: Invoice
  stockMovements?: StockMovement[]
  refundPayment?: SalePayment
  error?: string  // 'POLICY_VIOLATION' | 'QUANTITY_EXCEEDED' | 'INSUFFICIENT_CASH' | 'INVALID_SALE'
}

export class ProcessReturn {
  async execute(input: ProcessReturnInput): Promise<ProcessReturnOutput>

  // Implementation:
  // 1. Validate return policy (if originalSaleId provided)
  // 2. Validate return quantities (not exceeding original - already returned)
  // 3. Begin SQLite transaction
  // 4. Create return sale (sale_type=RETURN, status=PAID)
  // 5. Create return sale_lines (with original_sale_line_id links)
  // 6. Create return invoice (invoice_type=RETURN, link to original invoice)
  // 7. Create RETURN stock movements (positive quantity)
  // 8. Update stock_balances (add returned quantity)
  // 9. Create refund sale_payment (is_refund=1)
  // 10. Update shift expected_cash (if cash refund)
  // 11. Create audit_ledger entry (RETURN_PROCESSED)
  // 12. Commit transaction
  // 13. Return success + entities
}

// use-cases/returns/LookupInvoice.ts
interface LookupInvoiceInput {
  storeId: string
  invoiceNumber: string
}

interface LookupInvoiceOutput {
  success: boolean
  sale?: Sale & { lines: SaleLine[]; payments: SalePayment[]; invoice?: Invoice }
  error?: string  // 'NOT_FOUND' | 'ALREADY_FULLY_RETURNED'
}

export class LookupInvoice {
  async execute(input: LookupInvoiceInput): Promise<LookupInvoiceOutput>
}

// use-cases/returns/ValidateReturnPolicy.ts
interface ValidateReturnPolicyInput {
  storeId: string
  originalSaleId?: string
  saleDate?: string
  returnLines: Array<{ productId: string; categoryId?: string; quantity: number; lineTotal: number }>
  hasReceipt: boolean
}

interface ValidateReturnPolicyOutput {
  isValid: boolean
  violations: Array<{
    type: string
    message: string
    requiresSupervisorOverride: boolean
  }>
}

export class ValidateReturnPolicy {
  async execute(input: ValidateReturnPolicyInput): Promise<ValidateReturnPolicyOutput>

  // Checks:
  // - Time window (sale_date within return_window_days)
  // - Category restrictions (products not in restricted_categories)
  // - No-receipt limits (amount <= no_receipt_max_amount if !hasReceipt)
  // - High-value threshold (amount >= high_value_return_threshold)
}

// use-cases/returns/CalculateRefundAmount.ts
interface CalculateRefundAmountInput {
  returnLines: Array<{
    quantity: number
    unitPrice: number
    discountAmount: number
    taxAmount: number
  }>
}

interface CalculateRefundAmountOutput {
  subtotal: number
  discountTotal: number
  taxTotal: number
  total: number
}

export class CalculateRefundAmount {
  execute(input: CalculateRefundAmountInput): CalculateRefundAmountOutput

  // Calculation:
  // subtotal = SUM(quantity * unitPrice)
  // discountTotal = SUM(discountAmount * (returned_qty / original_qty))  // Proportional
  // taxTotal = SUM(taxAmount * (returned_qty / original_qty))  // Proportional
  // total = subtotal - discountTotal + taxTotal
}

// use-cases/returns/ValidateReturnQuantity.ts
interface ValidateReturnQuantityInput {
  originalSaleLineId: string
  requestedReturnQuantity: number
}

interface ValidateReturnQuantityOutput {
  isValid: boolean
  originalQuantity: number
  alreadyReturnedQuantity: number
  remainingReturnableQuantity: number
  error?: string  // 'QUANTITY_EXCEEDED'
}

export class ValidateReturnQuantity {
  async execute(input: ValidateReturnQuantityInput): Promise<ValidateReturnQuantityOutput>

  // Query return_quantity_tracking view
  // Check: requestedReturnQuantity <= remaining_returnable_quantity
}

// use-cases/returns/CreateReturnInvoice.ts
interface CreateReturnInvoiceInput {
  storeId: string
  returnSaleId: string
  originalInvoiceId?: string
  returnLines: InvoiceLine[]
  subtotal: number
  discountTotal: number
  taxTotal: number
  total: number
}

interface CreateReturnInvoiceOutput {
  success: boolean
  invoice?: Invoice
  error?: string
}

export class CreateReturnInvoice {
  async execute(input: CreateReturnInvoiceInput): Promise<CreateReturnInvoiceOutput>

  // 1. Get next invoice number from invoice_series
  // 2. Create invoice with invoice_type=RETURN, original_invoice_id link
  // 3. Create invoice_lines
  // 4. Increment invoice_series.next_number
  // 5. Return invoice
}

// use-cases/returns/RestoreStock.ts
interface RestoreStockInput {
  storeId: string
  returnSaleId: string
  returnLines: Array<{
    productId: string
    quantity: number
    unitCost?: number
  }>
  returnReasonCode: string
  cashierUserId: string
}

interface RestoreStockOutput {
  success: boolean
  stockMovements?: StockMovement[]
  error?: string
}

export class RestoreStock {
  async execute(input: RestoreStockInput): Promise<RestoreStockOutput>

  // For each return line:
  // 1. Create stock_movement (movement_type=RETURN, quantity=positive, reference_id=returnSaleId)
  // 2. Update stock_balances (add quantity)
}

// use-cases/returns/ProcessRefundPayment.ts
interface ProcessRefundPaymentInput {
  returnSaleId: string
  refundMethod: 'CASH' | 'CARD' | 'EWALLET' | 'STORE_CREDIT'
  amount: number
  reference?: string
}

interface ProcessRefundPaymentOutput {
  success: boolean
  refundPayment?: SalePayment
  error?: string  // 'INSUFFICIENT_CASH'
}

export class ProcessRefundPayment {
  async execute(input: ProcessRefundPaymentInput): Promise<ProcessRefundPaymentOutput>

  // 1. Create sale_payment (is_refund=1, positive amount)
  // 2. If CASH: Check shift cash balance, update expected_cash
  // 3. If STORE_CREDIT: Create store credit voucher/balance (future feature)
  // 4. Return refund payment
}

// use-cases/returns/ProcessNoReceiptReturn.ts
interface ProcessNoReceiptReturnInput {
  storeId: string
  deviceId: string
  cashierUserId: string
  approvedByUserId: string  // Supervisor (required)
  productId: string
  quantity: number
  currentCatalogPrice: number  // Use current price (no original sale)
  refundMethod: 'CASH' | 'CARD' | 'EWALLET' | 'STORE_CREDIT'
  returnReasonCode: string
  notes?: string
}

interface ProcessNoReceiptReturnOutput {
  success: boolean
  returnSale?: Sale
  error?: string
}

export class ProcessNoReceiptReturn {
  async execute(input: ProcessNoReceiptReturnInput): Promise<ProcessNoReceiptReturnOutput>

  // 1. Validate supervisor has 'returns:no_receipt' permission
  // 2. Validate amount <= no_receipt_max_amount
  // 3. Create return sale (original_sale_id=NULL)
  // 4. Use currentCatalogPrice for refund calculation
  // 5. Create stock movement, refund payment, audit log (with both user IDs)
}

// use-cases/returns/ProcessExchange.ts
interface ProcessExchangeInput {
  returnInput: ProcessReturnInput
  newSaleInput: {
    productId: string
    quantity: number
    unitPrice: number
  }
}

interface ProcessExchangeOutput {
  success: boolean
  returnSale?: Sale
  newSale?: Sale
  priceDifference: number  // Positive = customer pays, Negative = customer refund
  error?: string
}

export class ProcessExchange {
  async execute(input: ProcessExchangeInput): Promise<ProcessExchangeOutput>

  // 1. Process return (call ProcessReturn use-case)
  // 2. Process new sale (call PerformSale use-case from sales module)
  // 3. Link both transactions with exchange_transaction_id (optional field)
  // 4. Calculate price difference, collect/refund difference
}
```

### Quickstart Guide (`quickstart.md`)

**Developer Setup**:

1. Database migration: Run `009_add_return_tracking.sql`
2. Seed data: Configure default return policy
   ```sql
   INSERT INTO return_policies (id, store_id, return_window_days, no_receipt_max_amount, high_value_return_threshold)
   VALUES ('policy_1', 'store_1', 30, 500.00, 5000.00);
   ```
3. Create test sales for returns:
   - Create sale #SI-2026-00123 with 3 items (₱450 total)
   - Create sale #SI-2026-00124 with 1 item (₱89.75 total)
4. Run tests: `npm run test:unit -- --grep "returns"`
5. Start dev server: `npm run dev`
6. Navigate to `/returns` to test return processing

**Testing**:
- Unit tests: `npm run test:unit -- src/use-cases/returns`
- E2E tests: `npm run test:e2e -- tests/e2e/return-with-receipt.spec.ts`

**Key Workflows**:
1. Return with receipt → Invoice lookup → Select items → Process refund → Print return receipt
2. Partial return → Select subset of items/quantities → Validate remaining returnable → Process partial refund
3. No-receipt return → Scan product → Request supervisor approval → Process with current price
4. Exchange → Process return → Process new sale → Collect/refund price difference

**Test Scenarios**:
```typescript
// Test data: Create original sale
const originalSale = {
  id: 'sale_123',
  invoice_number: 'SI-2026-00123',
  completed_at: '2026-01-15T10:30:00Z',
  total: 450.00,
  lines: [
    { id: 'line_1', product_id: 'prod_1', quantity: 2, unit_price: 100, line_total: 200 },
    { id: 'line_2', product_id: 'prod_2', quantity: 1, unit_price: 250, line_total: 250 }
  ]
}

// Test 1: Full return
const fullReturn = {
  originalSaleId: 'sale_123',
  returnLines: originalSale.lines.map(line => ({
    originalSaleLineId: line.id,
    productId: line.product_id,
    quantity: line.quantity,
    unitPrice: line.unit_price,
    lineTotal: line.line_total
  })),
  refundMethod: 'CASH',
  refundAmount: 450.00,
  returnReasonCode: 'CHANGED_MIND'
}

// Test 2: Partial return (1 item from line_1, 2 items total)
const partialReturn = {
  originalSaleId: 'sale_123',
  returnLines: [
    {
      originalSaleLineId: 'line_1',
      productId: 'prod_1',
      quantity: 1,  // Only 1 of 2
      unitPrice: 100,
      lineTotal: 100
    }
  ],
  refundMethod: 'CASH',
  refundAmount: 100.00,
  returnReasonCode: 'DEFECTIVE'
}

// Test 3: Validate over-return prevention
// After partialReturn, attempting to return 2 more from line_1 should fail
// (original qty=2, already returned=1, max returnable=1)
```

---

## Phase 2: Tasks (Not Created by /plan)

Phase 2 tasks will be generated by the `/tasks` command. Expected task categories:
- P1: Return with receipt (invoice lookup, item selection, refund processing)
- P2: Partial returns (quantity tracking, validation, proportional refunds)
- P3: Refund routing (payment method matching, split payment proration)
- P4: No-receipt returns (supervisor approval, policy enforcement)
- P5: Exchange workflow (return + new sale, price difference handling)
- Testing: Unit tests, E2E tests for each priority
- BIR Compliance: Return invoice generation, fiscal journal impact

---

## Implementation Notes

### Return Transaction Data Model

**Design Decision**: Reuse `sales` table with `sale_type='RETURN'` instead of separate `returns` table.

**Rationale**:
- Fiscal consistency: Returns are inverse sales transactions, use same invoice/journal infrastructure
- Simplicity: Avoid duplication of sale structure (header, lines, payments)
- Referential integrity: `original_sale_id` foreign key links returns to original sales
- Query flexibility: `SELECT * FROM sales WHERE sale_type='RETURN'` for return history

**Return Sale Attributes**:
```typescript
interface ReturnSale extends Sale {
  sale_type: 'RETURN'
  status: 'PAID'  // Returns are immediately finalized (no DRAFT state)
  original_sale_id: string | null  // NULL for no-receipt returns
  return_reason_code: string  // 'DEFECTIVE', 'WRONG_ITEM', 'CHANGED_MIND', 'NO_RECEIPT'
  approved_by_user_id: string | null  // Supervisor for no-receipt/overrides
  subtotal: number  // Positive refund amount
  total: number  // Positive total refund
}
```

### Returned Quantity Tracking

**Problem**: Prevent duplicate/over-returns (customer returns same item twice from one invoice).

**Solution**: Aggregate query to track returned quantities per original sale line.

```sql
-- Query to check returnable quantity for a sale line
SELECT
  osl.id,
  osl.quantity AS original_qty,
  COALESCE(SUM(rsl.quantity), 0) AS returned_qty,
  osl.quantity - COALESCE(SUM(rsl.quantity), 0) AS returnable_qty
FROM sale_lines osl
LEFT JOIN sale_lines rsl ON rsl.original_sale_line_id = osl.id
LEFT JOIN sales rs ON rs.id = rsl.sale_id
WHERE osl.id = :original_sale_line_id
  AND (rs.sale_type = 'RETURN' AND rs.status = 'PAID' OR rs.id IS NULL)
GROUP BY osl.id;
```

**Validation**: Before processing return, validate `requested_return_qty <= returnable_qty`.

**View**: Create `return_quantity_tracking` view for reusable queries.

### Refund Amount Calculation

**Formula**:
```typescript
function calculateRefundAmount(returnLines: ReturnLine[]): RefundAmount {
  let subtotal = 0
  let discountTotal = 0
  let taxTotal = 0

  for (const line of returnLines) {
    // Proportional calculation based on returned quantity
    const returnRatio = line.quantity / line.originalQuantity

    subtotal += line.quantity * line.unitPrice
    discountTotal += line.originalDiscountAmount * returnRatio
    taxTotal += line.originalTaxAmount * returnRatio
  }

  const total = subtotal - discountTotal + taxTotal

  return { subtotal, discountTotal, taxTotal, total }
}
```

**Example**:
- Original sale: Product A (qty=5, unit_price=100, discount=50, tax=45, total=545)
- Return: qty=2 (40% return ratio)
- Refund: subtotal=200, discount=20 (50*0.4), tax=18 (45*0.4), total=218

### Refund Payment Routing

**Match Original Payment Method**:
```typescript
function suggestRefundMethod(originalPayments: SalePayment[]): string {
  // If single payment method, suggest same method
  if (originalPayments.length === 1) {
    return originalPayments[0].payment_method
  }

  // If split payment, suggest proration or allow cashier override
  return 'MULTIPLE'  // Triggers proration or manual selection
}

function prorateRefund(
  originalPayments: SalePayment[],
  refundAmount: number
): Array<{ method: string; amount: number }> {
  const totalPaid = originalPayments.reduce((sum, p) => sum + p.amount, 0)

  return originalPayments.map(payment => ({
    method: payment.payment_method,
    amount: (payment.amount / totalPaid) * refundAmount
  }))
}
```

**Example**:
- Original sale: ₱1,000 (₱600 cash + ₱400 card)
- Partial return: ₱300 refund
- Prorated refund: ₱180 cash (60%) + ₱120 card (40%)

**Override**: Cashier can select single refund method (e.g., all cash) with optional supervisor approval.

### Stock Restoration

**RETURN Stock Movements**:
```typescript
async function createReturnMovements(
  storeId: string,
  returnSaleId: string,
  returnLines: ReturnLine[],
  returnReasonCode: string,
  userId: string
): Promise<StockMovement[]> {
  const movements: StockMovement[] = []

  for (const line of returnLines) {
    const movement = {
      id: generateId(),
      store_id: storeId,
      product_id: line.product_id,
      location_id: null,  // Default location or prompt user
      movement_type: 'RETURN',
      quantity: line.quantity,  // Positive quantity (restores stock)
      unit_cost: null,  // Optional: use original cost from sale
      reference_type: 'SALE_ID',
      reference_id: returnSaleId,
      reason_code: returnReasonCode,
      created_by_user_id: userId,
      created_at: new Date().toISOString()
    }

    await db.insert('stock_movements', movement)

    // Update stock balance
    await db.run(`
      INSERT INTO stock_balances (store_id, product_id, location_id, quantity, updated_at)
      VALUES (:store_id, :product_id, :location_id, :quantity, :updated_at)
      ON CONFLICT (store_id, product_id, location_id)
      DO UPDATE SET
        quantity = quantity + :quantity,
        updated_at = :updated_at
    `, {
      store_id: storeId,
      product_id: line.product_id,
      location_id: movement.location_id,
      quantity: line.quantity,
      updated_at: movement.created_at
    })

    movements.push(movement)
  }

  return movements
}
```

**Damaged Items**: Stock is always restored via RETURN movement. If item is damaged/unsellable, manager creates separate ADJUST movement with negative quantity and reason "Damaged - not resaleable".

### Return Policy Validation

**Policy Configuration**:
```typescript
interface ReturnPolicy {
  return_window_days: number  // e.g., 30
  restricted_categories: string[]  // e.g., ['perishables', 'clearance']
  require_supervisor_for_no_receipt: boolean
  no_receipt_max_amount: number  // e.g., 500.00
  high_value_return_threshold: number  // e.g., 5000.00
}
```

**Validation Logic**:
```typescript
async function validateReturnPolicy(
  policy: ReturnPolicy,
  originalSale: Sale | null,
  returnLines: ReturnLine[],
  hasReceipt: boolean
): Promise<PolicyValidationResult> {
  const violations: PolicyViolation[] = []

  // Check time window (if original sale exists)
  if (originalSale) {
    const saleDateMs = new Date(originalSale.completed_at).getTime()
    const nowMs = Date.now()
    const daysSinceSale = (nowMs - saleDateMs) / (1000 * 60 * 60 * 24)

    if (daysSinceSale > policy.return_window_days) {
      violations.push({
        type: 'TIME_WINDOW',
        message: `Return window expired (${Math.floor(daysSinceSale)} days, max ${policy.return_window_days} days)`,
        requiresSupervisorOverride: true
      })
    }
  }

  // Check category restrictions
  const productIds = returnLines.map(l => l.product_id)
  const products = await db.query(`
    SELECT p.id, p.category_id, c.name AS category_name
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.id IN (${productIds.map(() => '?').join(',')})
  `, productIds)

  for (const product of products) {
    if (policy.restricted_categories.includes(product.category_id)) {
      violations.push({
        type: 'CATEGORY_RESTRICTED',
        message: `Product "${product.name}" is in restricted category "${product.category_name}"`,
        requiresSupervisorOverride: true
      })
    }
  }

  // Check no-receipt limits
  if (!hasReceipt) {
    const refundAmount = returnLines.reduce((sum, l) => sum + l.line_total, 0)

    if (refundAmount > policy.no_receipt_max_amount) {
      violations.push({
        type: 'AMOUNT_LIMIT',
        message: `No-receipt return exceeds limit (₱${refundAmount.toFixed(2)}, max ₱${policy.no_receipt_max_amount.toFixed(2)})`,
        requiresSupervisorOverride: true
      })
    }
  }

  // Check high-value threshold
  const refundAmount = returnLines.reduce((sum, l) => sum + l.line_total, 0)
  if (refundAmount >= policy.high_value_return_threshold) {
    violations.push({
      type: 'HIGH_VALUE',
      message: `High-value return (₱${refundAmount.toFixed(2)}, threshold ₱${policy.high_value_return_threshold.toFixed(2)})`,
      requiresSupervisorOverride: true
    })
  }

  return {
    isValid: violations.length === 0,
    violations,
    requiresSupervisorApproval: violations.some(v => v.requiresSupervisorOverride)
  }
}
```

### BIR Compliance - Return Invoices

**Return Invoice Format**:
```typescript
interface ReturnInvoice extends Invoice {
  invoice_type: 'RETURN'
  invoice_number: string  // Unique return invoice number (e.g., "RET-2026-00001")
  original_invoice_id: string  // Links to original sale invoice
  original_invoice_number: string  // Original invoice number for printing
}
```

**Return Invoice Fields** (BIR requirements):
- Return invoice number (unique)
- Original invoice number (reference)
- Return date
- Seller details (TIN, name, address, PTU/MIN)
- Buyer details (if available)
- Returned items with quantities, unit prices, totals
- VAT breakdown (if applicable)
- Total refund amount
- "RETURN" indicator

**Fiscal Journal Impact**:
- eSales Journal: Returns are reported as negative sales or separate return entries
- Z-reading: Gross Sales - Returns = Net Sales
- Return amounts reduce daily totals

**Example Return Invoice**:
```text
========================================
        RETURN INVOICE
========================================
Store Name: ZoomIn Store 1
TIN: 123-456-789-000
Address: 123 Main St, Manila
PTU: PTU-2024-001 | MIN: MIN12345

Return Invoice: RET-2026-00001
Original Invoice: SI-2026-00123
Date: 2026-01-21 14:30:00

========================================
RETURNED ITEMS
========================================
Shampoo 500ml
  Qty: 1 @ ₱89.75        ₱89.75

----------------------------------------
Subtotal:                ₱89.75
VAT (12%):              ₱9.62
Total Refund:           ₱99.37

Refund Method: CASH
Cashier: Juan Dela Cruz
========================================
Thank you!
========================================
```

### Atomic Transaction Pattern

**Return Finalization Transaction**:
```typescript
async function processReturnTransaction(input: ProcessReturnInput): Promise<ProcessReturnOutput> {
  const db = await getDatabase()

  try {
    // Begin SQLite transaction
    await db.run('BEGIN TRANSACTION')

    // 1. Create return sale
    const returnSale = {
      id: generateId(),
      store_id: input.storeId,
      device_id: input.deviceId,
      cashier_user_id: input.cashierUserId,
      status: 'PAID',
      sale_type: 'RETURN',
      original_sale_id: input.originalSaleId || null,
      return_reason_code: input.returnReasonCode,
      approved_by_user_id: input.approvedByUserId || null,
      subtotal: input.refundAmount,
      discount_total: 0,
      tax_total: 0,
      total: input.refundAmount,
      opened_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
    await db.insert('sales', returnSale)

    // 2. Create return sale_lines
    for (const line of input.returnLines) {
      await db.insert('sale_lines', {
        id: generateId(),
        sale_id: returnSale.id,
        product_id: line.product_id,
        description: line.description,
        quantity: line.quantity,
        unit_price: line.unitPrice,
        discount_amount: line.discountAmount,
        tax_amount: line.taxAmount,
        line_total: line.lineTotal,
        original_sale_line_id: line.originalSaleLineId || null,
        created_at: new Date().toISOString()
      })
    }

    // 3. Create return invoice
    const returnInvoice = await createReturnInvoice(db, returnSale, input.returnLines)

    // 4. Create RETURN stock movements
    const stockMovements = await createReturnStockMovements(db, returnSale, input.returnLines)

    // 5. Create refund payment
    const refundPayment = {
      id: generateId(),
      sale_id: returnSale.id,
      payment_method: input.refundMethod,
      amount: input.refundAmount,
      reference: input.refundReference || null,
      is_refund: 1,
      created_at: new Date().toISOString()
    }
    await db.insert('sale_payments', refundPayment)

    // 6. Update shift expected_cash (if cash refund)
    if (input.refundMethod === 'CASH') {
      const currentShift = await getCurrentShift(db, input.deviceId)
      if (currentShift) {
        await db.run(`
          UPDATE shifts
          SET expected_cash = expected_cash - :refund_amount
          WHERE id = :shift_id
        `, {
          shift_id: currentShift.id,
          refund_amount: input.refundAmount
        })
      }
    }

    // 7. Create audit ledger entry
    await db.insert('audit_ledger', {
      id: generateId(),
      store_id: input.storeId,
      device_id: input.deviceId,
      actor_user_id: input.cashierUserId,
      event_type: 'RETURN_PROCESSED',
      entity_type: 'SALE',
      entity_id: returnSale.id,
      payload_json: JSON.stringify({
        original_sale_id: input.originalSaleId,
        refund_amount: input.refundAmount,
        refund_method: input.refundMethod,
        return_reason_code: input.returnReasonCode,
        approved_by_user_id: input.approvedByUserId
      }),
      created_at: new Date().toISOString()
    })

    // Commit transaction
    await db.run('COMMIT')

    return {
      success: true,
      returnSale,
      returnInvoice,
      stockMovements,
      refundPayment
    }

  } catch (error) {
    // Rollback on any error
    await db.run('ROLLBACK')

    return {
      success: false,
      error: error.message
    }
  }
}
```

### Reusable Components

**ReturnItemSelector Component**:
```vue
<!-- components/returns/ReturnItemSelector.vue -->
<template>
  <div class="space-y-4">
    <h3 class="text-lg font-semibold">Select Items to Return</h3>

    <div v-for="line in originalSaleLines" :key="line.id" class="border rounded-lg p-4">
      <div class="flex items-center justify-between">
        <div class="flex-1">
          <p class="font-medium">{{ line.description }}</p>
          <p class="text-sm text-muted-foreground">
            Original qty: {{ line.quantity }} @ ₱{{ line.unit_price.toFixed(2) }}
          </p>
          <p class="text-sm text-muted-foreground">
            Already returned: {{ line.returnedQuantity }}
          </p>
        </div>

        <div class="flex items-center gap-4">
          <Checkbox
            :id="`select-${line.id}`"
            v-model="selectedLines[line.id]"
            @update:model-value="(checked) => toggleLine(line, checked)"
          />

          <div v-if="selectedLines[line.id]" class="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              @click="decrementQuantity(line)"
              :disabled="returnQuantities[line.id] <= 1"
            >
              <MinusIcon class="h-4 w-4" />
            </Button>

            <Input
              type="number"
              :value="returnQuantities[line.id]"
              @input="(e) => updateQuantity(line, e.target.value)"
              :max="line.quantity - line.returnedQuantity"
              class="w-20 text-center"
            />

            <Button
              variant="outline"
              size="icon"
              @click="incrementQuantity(line)"
              :disabled="returnQuantities[line.id] >= (line.quantity - line.returnedQuantity)"
            >
              <PlusIcon class="h-4 w-4" />
            </Button>
          </div>

          <p class="font-semibold w-24 text-right">
            ₱{{ calculateLineRefund(line).toFixed(2) }}
          </p>
        </div>
      </div>
    </div>

    <Alert v-if="totalRefund > 0" class="bg-primary/10">
      <AlertDescription>
        <div class="flex items-center justify-between">
          <span class="font-semibold">Total Refund:</span>
          <span class="text-2xl font-bold">₱{{ totalRefund.toFixed(2) }}</span>
        </div>
      </AlertDescription>
    </Alert>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Checkbox, Input, Button, Alert, AlertDescription } from '@/components/ui'
import { MinusIcon, PlusIcon } from 'lucide-vue-next'

interface SaleLine {
  id: string
  product_id: string
  description: string
  quantity: number
  unit_price: number
  line_total: number
  returnedQuantity: number  // Already returned from previous returns
}

const props = defineProps<{
  originalSaleLines: SaleLine[]
}>()

const emit = defineEmits<{
  (e: 'update:returnLines', lines: Array<{ lineId: string; quantity: number; refundAmount: number }>): void
}>()

const selectedLines = ref<Record<string, boolean>>({})
const returnQuantities = ref<Record<string, number>>({})

function toggleLine(line: SaleLine, checked: boolean) {
  if (checked) {
    returnQuantities.value[line.id] = 1  // Default to 1
  } else {
    delete returnQuantities.value[line.id]
  }
  emitUpdate()
}

function incrementQuantity(line: SaleLine) {
  const current = returnQuantities.value[line.id] || 0
  const max = line.quantity - line.returnedQuantity
  if (current < max) {
    returnQuantities.value[line.id] = current + 1
    emitUpdate()
  }
}

function decrementQuantity(line: SaleLine) {
  const current = returnQuantities.value[line.id] || 0
  if (current > 1) {
    returnQuantities.value[line.id] = current - 1
    emitUpdate()
  }
}

function updateQuantity(line: SaleLine, value: string) {
  const qty = parseInt(value, 10)
  const max = line.quantity - line.returnedQuantity
  if (!isNaN(qty) && qty >= 1 && qty <= max) {
    returnQuantities.value[line.id] = qty
    emitUpdate()
  }
}

function calculateLineRefund(line: SaleLine): number {
  const qty = returnQuantities.value[line.id] || 0
  const returnRatio = qty / line.quantity
  return line.line_total * returnRatio
}

const totalRefund = computed(() => {
  return props.originalSaleLines.reduce((sum, line) => {
    if (selectedLines.value[line.id]) {
      return sum + calculateLineRefund(line)
    }
    return sum
  }, 0)
})

function emitUpdate() {
  const returnLines = props.originalSaleLines
    .filter(line => selectedLines.value[line.id])
    .map(line => ({
      lineId: line.id,
      quantity: returnQuantities.value[line.id],
      refundAmount: calculateLineRefund(line)
    }))

  emit('update:returnLines', returnLines)
}
</script>
```

**RefundMethodSelector Component**:
```vue
<!-- components/returns/RefundMethodSelector.vue -->
<template>
  <div class="space-y-4">
    <h3 class="text-lg font-semibold">Select Refund Method</h3>

    <Alert v-if="suggestedMethod" class="bg-blue-50">
      <AlertDescription>
        <p class="text-sm">
          <strong>Suggested:</strong> Refund via {{ formatPaymentMethod(suggestedMethod) }}
          (matches original payment method)
        </p>
      </AlertDescription>
    </Alert>

    <div class="grid grid-cols-2 gap-4">
      <Button
        variant="outline"
        size="lg"
        :class="{ 'border-primary border-2': selectedMethod === 'CASH' }"
        @click="selectMethod('CASH')"
      >
        <BanknoteIcon class="mr-2 h-5 w-5" />
        Cash
      </Button>

      <Button
        variant="outline"
        size="lg"
        :class="{ 'border-primary border-2': selectedMethod === 'CARD' }"
        @click="selectMethod('CARD')"
      >
        <CreditCardIcon class="mr-2 h-5 w-5" />
        Card
      </Button>

      <Button
        variant="outline"
        size="lg"
        :class="{ 'border-primary border-2': selectedMethod === 'EWALLET' }"
        @click="selectMethod('EWALLET')"
      >
        <WalletIcon class="mr-2 h-5 w-5" />
        E-Wallet
      </Button>

      <Button
        variant="outline"
        size="lg"
        :class="{ 'border-primary border-2': selectedMethod === 'STORE_CREDIT' }"
        @click="selectMethod('STORE_CREDIT')"
      >
        <TicketIcon class="mr-2 h-5 w-5" />
        Store Credit
      </Button>
    </div>

    <div v-if="selectedMethod === 'CARD' || selectedMethod === 'EWALLET'" class="mt-4">
      <Label for="refund-reference">Reference Number (Optional)</Label>
      <Input
        id="refund-reference"
        v-model="refundReference"
        placeholder="Terminal ref, GCash ref, etc."
        @update:model-value="emitUpdate"
      />
    </div>

    <Alert v-if="selectedMethod === 'CARD'" variant="warning">
      <AlertDescription>
        <p class="text-sm">
          Process card refund on payment terminal manually, then enter terminal reference number above.
        </p>
      </AlertDescription>
    </Alert>

    <Alert v-if="selectedMethod === 'STORE_CREDIT'" class="bg-yellow-50">
      <AlertDescription>
        <p class="text-sm">
          Store credit voucher will be created for the customer. Customer must provide contact info.
        </p>
      </AlertDescription>
    </Alert>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { Button, Input, Label, Alert, AlertDescription } from '@/components/ui'
import { BanknoteIcon, CreditCardIcon, WalletIcon, TicketIcon } from 'lucide-vue-next'

const props = defineProps<{
  suggestedMethod?: string
  refundAmount: number
}>()

const emit = defineEmits<{
  (e: 'update:refundMethod', method: string): void
  (e: 'update:refundReference', reference: string): void
}>()

const selectedMethod = ref<string>(props.suggestedMethod || 'CASH')
const refundReference = ref<string>('')

watch(() => props.suggestedMethod, (newValue) => {
  if (newValue) {
    selectedMethod.value = newValue
    emitUpdate()
  }
}, { immediate: true })

function selectMethod(method: string) {
  selectedMethod.value = method
  refundReference.value = ''  // Reset reference on method change
  emitUpdate()
}

function emitUpdate() {
  emit('update:refundMethod', selectedMethod.value)
  emit('update:refundReference', refundReference.value)
}

function formatPaymentMethod(method: string): string {
  const map: Record<string, string> = {
    CASH: 'Cash',
    CARD: 'Card',
    EWALLET: 'E-Wallet',
    STORE_CREDIT: 'Store Credit'
  }
  return map[method] || method
}
</script>
```

---

## Deployment Checklist

- [ ] Database migration 009 applied (return policy tables, indexes)
- [ ] Return policy configured per store (time window, category restrictions, limits)
- [ ] `return_quantity_tracking` view created
- [ ] Return invoice series created (or reuse sales invoice series)
- [ ] Test return with receipt (full refund)
- [ ] Test partial return (quantity validation, proportional refund)
- [ ] Test no-receipt return with supervisor approval
- [ ] Test refund routing (cash, card, e-wallet, store credit)
- [ ] Test stock restoration (RETURN movements, stock_balances updated)
- [ ] Test policy violations (time window, category, amount limits)
- [ ] Test return quantity tracking (prevent over-returns)
- [ ] Test exchange workflow (return + new sale)
- [ ] Verify BIR compliance (return invoices, fiscal journal)
- [ ] Verify audit logging (all returns logged with user IDs)
- [ ] Verify atomic transactions (return creation + stock + refund)
- [ ] Test return receipt printing
- [ ] Test offline operation (no network dependency)

---

## References

- **Spec**: [spec.md](./spec.md) - Feature requirements and user stories
- **Constitution**: `.specify/memory/constitution.md` - Core principles
- **Architecture**: `.docs/02-architecture.md` - Sales module, bounded contexts
- **Data Model**: `.docs/03-data-model.md` - Sales, stock_movements, invoices tables
- **Workflows**: `.docs/05-workflows.md` - Return workflow state machine
- **BIR Compliance**: `.docs/06-bir-compliance-ph.md` - Return invoice requirements, fiscal journal
- **Security**: `.docs/08-security-and-audit.md` - Audit logging, immutable records