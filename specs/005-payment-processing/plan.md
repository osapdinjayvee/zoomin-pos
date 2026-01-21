# Implementation Plan: Payment Processing

**Branch**: `005-payment-processing` | **Date**: 2026-01-21 | **Spec**: [spec.md](./spec.md)

## Summary

Implement comprehensive payment processing system with multi-tender support (Cash, Card, E-Wallet, Split Payments), change calculation, payment validation, and atomic transaction finalization. System executes sale finalization as single database transaction including: sale status update (DRAFT→PAID), BIR-compliant invoice generation, payment record creation, inventory decrement via stock movements, and audit logging. Supports keyboard shortcuts (F1=Cash, F2=Card, F3=E-Wallet, F4=Split) for fast cashier workflow. Manual card terminal and e-wallet integration in Phase 1 (cashier enters reference codes); automated API integration planned for Phase 2.

**Dependencies**: Feature 008 (Stock Movements) - authoritative owner of `stock_movements` table; this feature calls use-cases from Feature 008 for COGS calculations

## Technical Context

**Language/Version**: TypeScript 5.x, Vue 3 (Composition API)
**Primary Dependencies**: Vue 3, Pinia (state management), shadcn-vue (UI components), Vite, better-sqlite3 (Node.js SQLite driver)
**Storage**: SQLite (local database, offline-first with transactional integrity)
**Testing**: Vitest (unit tests), Playwright (E2E tests)
**Target Platform**: Desktop (Electron) - primary, Mobile (Capacitor) - future
**Project Type**: Web application (Vue SPA with future Electron/Capacitor wrappers)
**Performance Goals**: Payment finalization < 2s for 5-item sale, cash payment workflow < 5s from F1 to receipt print, change calculation 100% accurate
**Constraints**: Offline-capable (100% SQLite), atomic transactions (rollback on failure), BIR-compliant invoice generation, print failure non-blocking
**Scale/Scope**: Support 20+ transactions/hour per terminal, handle 5+ payment methods, support up to 5 tenders per split payment

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle Compliance

✅ **I. Offline-First**: All payment operations work 100% offline using local SQLite with atomic transactions
✅ **II. Data Integrity & Auditability**: Payment finalization is single atomic transaction with complete rollback on failure; audit_ledger captures SALE_PAID event with full payload snapshot
✅ **III. Compliance-Oriented**: Invoice generation follows BIR requirements (sequential numbering, immutable records, VAT compliance)
✅ **IV. Test-Driven Development**: Each user story (P1-P5) has acceptance scenarios; tests written before implementation
✅ **V. Extensibility & Modularity**: Card terminal and e-wallet integrations designed as plugins behind interfaces (manual Phase 1, API Phase 2)

### Gates

✅ **Security**: Payment operations logged with actor tracking (user_id, device_id); supervisor approval for manual overrides
✅ **Performance**: Payment finalization optimized with prepared statements, transaction batching, indexes on payment lookups
✅ **Technology**: Vue 3 + shadcn-vue components, SQLite with BEGIN/COMMIT/ROLLBACK transaction support
✅ **Compliance**: Invoice generation uses BIR-compliant series, sequential numbering with unique constraints, immutable after PAID
✅ **Documentation**: References `.docs/05-workflows.md` (sale posting), `.docs/06-bir-compliance-ph.md`, `.docs/03-data-model.md`

**GATE STATUS**: ✅ PASS - No violations. All constitution principles satisfied.

## Project Structure

### Documentation (this feature)

```text
specs/005-payment-processing/
├── plan.md              # This file
├── research.md          # Phase 0: Technical research (transaction patterns, Vue payment flows, SQLite atomicity)
├── data-model.md        # Phase 1: Database schema (sale_payments, payment_methods, payment_terminals)
├── quickstart.md        # Phase 1: Developer setup guide
├── contracts/           # Phase 1: API contracts (composables interface, use-case signatures)
│   ├── composables.ts   # Vue composable interfaces (usePaymentProcessor, useCashTender, useMultiTender)
│   └── use-cases.ts     # Use-case signatures (ProcessPayment, CalculateChange, ValidatePayment, ProcessMultiTender)
└── tasks.md             # Phase 2: Implementation tasks (created by /tasks command)
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── ui/                              # shadcn-vue base components (reused)
│   │   ├── dialog/                      # Dialog components
│   │   ├── form/                        # Form components (Input, Button, etc.)
│   │   ├── card/
│   │   ├── badge/
│   │   └── alert/
│   ├── payment/                         # Feature-specific components
│   │   ├── PaymentModal.vue             # Main payment modal (triggered by F1/F2/F3/F4)
│   │   ├── CashPaymentForm.vue          # Cash tender with amount entry, change display
│   │   ├── CardPaymentForm.vue          # Card payment (manual terminal reference entry)
│   │   ├── EWalletPaymentForm.vue       # E-wallet payment (provider selection, reference entry)
│   │   ├── SplitPaymentForm.vue         # Multi-tender payment (add multiple tenders)
│   │   ├── ChangeDisplay.vue            # Large change amount display (₱55.00)
│   │   ├── PaymentSummary.vue           # Payment breakdown (total, tendered, change)
│   │   ├── PaymentMethodSelector.vue    # F1/F2/F3/F4 button grid
│   │   └── PaymentStatusIndicator.vue   # Processing/success/error indicator
│   └── shared/
│       ├── CurrencyDisplay.vue          # Format PHP currency
│       ├── KeyboardShortcut.vue         # Display keyboard hints (F1, F2, etc.)
│       └── LoadingSpinner.vue           # Loading indicator
│
├── composables/
│   ├── usePaymentProcessor.ts           # Core payment processing logic
│   ├── useCashTender.ts                 # Cash payment workflow (tendered, change calculation)
│   ├── useCardPayment.ts                # Card payment workflow (manual terminal integration)
│   ├── useEWalletPayment.ts             # E-wallet payment workflow (GCash, Maya, etc.)
│   ├── useMultiTender.ts                # Split payment logic (track remaining balance)
│   ├── useChangeCalculator.ts           # Change calculation utility
│   ├── usePaymentValidation.ts          # Payment validation (sufficient funds, tender >= total)
│   └── useDatabase.ts                   # SQLite database access (reused)
│
├── use-cases/
│   ├── payment/
│   │   ├── ProcessPayment.ts            # Core payment finalization use-case
│   │   ├── CalculateChange.ts           # Change calculation logic
│   │   ├── ValidatePayment.ts           # Payment validation (amount, method, references)
│   │   ├── ProcessCashPayment.ts        # Cash-specific payment logic
│   │   ├── ProcessCardPayment.ts        # Card-specific payment logic (Phase 1: manual)
│   │   ├── ProcessEWalletPayment.ts     # E-wallet-specific payment logic
│   │   ├── ProcessMultiTender.ts        # Split payment finalization
│   │   ├── FinalizeSale.ts              # Atomic sale finalization (PAID, invoice, stock, audit)
│   │   └── RollbackPayment.ts           # Payment rollback on error
│
├── stores/
│   ├── paymentStore.ts                  # Pinia store for active payment state
│   └── registerStore.ts                 # (existing) Extended with payment integration
│
├── db/
│   ├── schema/
│   │   ├── payments.sql                 # sale_payments, payment_methods, payment_terminals tables
│   │   └── migrations/
│   │       └── 005_add_payment_tables.sql
│   └── repositories/
│       ├── PaymentRepository.ts         # Payment CRUD
│       ├── SaleRepository.ts            # (existing) Extended with finalization logic
│       ├── StockMovementRepository.ts   # Stock movement creation for sales
│       └── AuditLedgerRepository.ts     # (existing) Audit logging
│
├── views/
│   ├── register/
│   │   └── RegisterView.vue             # (existing) Enhanced with payment modal triggers
│   └── transactions/
│       └── TransactionHistoryView.vue   # (existing) View payment details, reprint receipts
│
├── utils/
│   ├── paymentCalculations.ts          # Pure functions for payment math
│   ├── changeCalculator.ts             # Change calculation algorithms
│   ├── currencyFormatter.ts            # PHP currency formatting
│   └── transactionManager.ts           # SQLite transaction helper (BEGIN/COMMIT/ROLLBACK)
│
└── types/
    ├── payment.ts                       # TypeScript interfaces (Payment, PaymentMethod, PaymentResult)
    ├── tender.ts                        # TenderType enum, TenderEntry, MultiTenderState
    └── transaction.ts                   # TransactionResult, FinalizationPayload

tests/
├── unit/
│   ├── composables/
│   │   ├── usePaymentProcessor.spec.ts  # Test payment processing logic
│   │   ├── useCashTender.spec.ts        # Test change calculation
│   │   └── useMultiTender.spec.ts       # Test split payment validation
│   ├── use-cases/
│   │   ├── ProcessPayment.spec.ts
│   │   ├── CalculateChange.spec.ts      # Test change accuracy (edge cases)
│   │   ├── FinalizeSale.spec.ts         # Test atomic transaction
│   │   └── RollbackPayment.spec.ts      # Test rollback on error
│   └── utils/
│       ├── paymentCalculations.spec.ts  # Test pure payment functions
│       └── changeCalculator.spec.ts     # Test change algorithms
│
└── e2e/
    ├── cash-payment.spec.ts             # Cash payment workflow (P1)
    ├── card-payment.spec.ts             # Card payment workflow (P2)
    ├── ewallet-payment.spec.ts          # E-wallet payment workflow (P3)
    ├── split-payment.spec.ts            # Multi-tender workflow (P4)
    ├── payment-rollback.spec.ts         # Payment failure and rollback (P5)
    └── keyboard-shortcuts.spec.ts       # Test F1/F2/F3/F4 shortcuts
```

**Structure Decision**: Vue 3 SPA with layered architecture (UI → Composables → Use-Cases → Repositories → Database). Follows existing project structure with shadcn-vue components. Payment processing is a bounded context within the Sales module. Offline-first with 100% SQLite storage and atomic transaction support. Payment methods are extensible via plugin interfaces (manual Phase 1, API integration Phase 2).

## Complexity Tracking

> No constitution violations. This section is not applicable.

---

## Phase 0: Research

**Output**: `research.md`

### Research Tasks

1. **SQLite Transaction Patterns**
   - Research SQLite BEGIN/COMMIT/ROLLBACK transaction handling in better-sqlite3
   - Study transaction isolation levels and deadlock prevention
   - Investigate nested transaction patterns (savepoints)
   - Research best practices for atomic multi-step operations

2. **Payment Processing Workflows**
   - Research cash tender workflows (amount entry, change calculation, exact cash detection)
   - Study card terminal integration patterns (manual vs API, reference tracking)
   - Investigate e-wallet payment flows (QR generation, reference validation)
   - Research split payment validation (remaining balance tracking, overpayment prevention)

3. **Change Calculation Algorithms**
   - Research floating-point precision issues in currency calculations
   - Study rounding strategies (exact vs nearest ₱0.05)
   - Investigate change validation patterns (prevent negative change)

4. **Vue Composable Patterns for Payment Flows**
   - Research stateful composables for payment workflows (state machine pattern)
   - Study event handling for keyboard shortcuts (F1/F2/F3/F4)
   - Investigate reactive change calculation (computed properties)

5. **Error Handling and Rollback Strategies**
   - Research graceful degradation (print failure, network failure)
   - Study error message UX (specific vs generic errors)
   - Investigate retry patterns (automatic vs manual retry)

6. **Receipt/Invoice Printing Integration**
   - Research ESC/POS printer commands for cash drawer open
   - Study print queue management (async vs blocking)
   - Investigate reprint workflow from transaction history

**Research Deliverables**:
- Decision on transaction manager implementation (wrapper around better-sqlite3 transactions)
- Composable design pattern for payment state machine (pending → processing → paid/failed)
- Change calculation algorithm (Decimal.js for precision or native with rounding)
- Error handling strategy (rollback entire transaction, specific error messages, reprint option)
- Keyboard shortcut implementation (global event listener vs component-level)

---

## Phase 1: Design & Contracts

**Prerequisites**: `research.md` complete

### Data Model (`data-model.md`)

**Entities** (from spec Key Entities section):

1. **sale_payments**
   ```sql
   CREATE TABLE sale_payments (
     id TEXT PRIMARY KEY,                    -- UUID
     sale_id TEXT NOT NULL REFERENCES sales(id),
     payment_method TEXT NOT NULL,           -- CASH, CARD, EWALLET, STORE_CREDIT, CHECK, BANK_TRANSFER
     amount INTEGER NOT NULL,  -- centavos
     change_amount INTEGER DEFAULT 0,  -- centavos
     reference TEXT,                         -- Terminal reference (card), transaction ID (ewallet)
     provider TEXT,                          -- E.g., "GCash", "PayMaya" (for ewallet)
     card_last4 TEXT,                        -- Last 4 digits of card (optional)
     approval_code TEXT,                     -- Card approval code (optional)
     created_at TEXT NOT NULL,               -- ISO8601 timestamp
     created_by_user_id TEXT NOT NULL REFERENCES users(id),
     CHECK (amount > 0),
     CHECK (payment_method IN ('CASH', 'CARD', 'EWALLET', 'STORE_CREDIT', 'CHECK', 'BANK_TRANSFER'))
   );
   CREATE INDEX idx_sale_payments_sale ON sale_payments(sale_id);
   CREATE INDEX idx_sale_payments_method ON sale_payments(payment_method);
   CREATE INDEX idx_sale_payments_created ON sale_payments(created_at);
   ```

2. **payment_methods** (configuration table)
   ```sql
   CREATE TABLE payment_methods (
     id TEXT PRIMARY KEY,                    -- CASH, CARD, EWALLET, etc.
     name TEXT NOT NULL,                     -- Display name
     is_active INTEGER NOT NULL DEFAULT 1,   -- Enabled/disabled
     requires_reference INTEGER NOT NULL DEFAULT 0,  -- Requires reference number
     requires_approval INTEGER NOT NULL DEFAULT 0,   -- Requires supervisor approval
     allow_change INTEGER NOT NULL DEFAULT 0,        -- Can give change (cash only)
     keyboard_shortcut TEXT,                 -- E.g., "F1", "F2"
     display_order INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   );
   -- Pre-populate with standard methods
   INSERT INTO payment_methods (id, name, keyboard_shortcut, allow_change, display_order) VALUES
     ('CASH', 'Cash', 'F1', 1, 1),
     ('CARD', 'Card', 'F2', 0, 2),
     ('EWALLET', 'E-Wallet', 'F3', 0, 3),
     ('STORE_CREDIT', 'Store Credit', NULL, 0, 4),
     ('CHECK', 'Check', NULL, 0, 5),
     ('BANK_TRANSFER', 'Bank Transfer', NULL, 0, 6);
   ```

3. **payment_terminals** (card terminal configuration)
   ```sql
   CREATE TABLE payment_terminals (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     terminal_name TEXT NOT NULL,
     terminal_type TEXT NOT NULL,            -- MANUAL, API_INTEGRATED
     provider TEXT,                          -- E.g., "BDO", "BPI", "Paymaya Terminal"
     api_endpoint TEXT,                      -- For Phase 2 API integration
     api_credentials TEXT,                   -- Encrypted credentials (Phase 2)
     is_active INTEGER NOT NULL DEFAULT 1,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   );
   CREATE INDEX idx_payment_terminals_store ON payment_terminals(store_id, is_active);
   ```

4. **stock_movements** (authoritative schema owned by Feature 008 - Stock Movements)
   ```sql
   -- This table is used during sale finalization but owned by Feature 008
   -- See specs/008-stock-movements/plan.md for complete schema definition
   -- This feature creates stock_movements records via Feature 008 use-cases
   -- Movement type SALE with negative quantities for inventory decrement
   ```

5. **sales** (extend existing table)
   ```sql
   -- Add payment-related fields
   ALTER TABLE sales ADD COLUMN completed_at TEXT;  -- Timestamp when sale finalized (PAID)
   ALTER TABLE sales ADD COLUMN payment_count INTEGER DEFAULT 0;  -- Number of payment entries (split tender)
   CREATE INDEX idx_sales_completed ON sales(completed_at);
   ```

6. **audit_ledger** (existing table, used for SALE_PAID events)
   ```sql
   -- No schema changes; SALE_PAID events logged here
   -- event_type = 'SALE_PAID'
   -- entity_type = 'SALE'
   -- entity_id = sale_id
   -- payload = JSON snapshot of sale + payments + invoice
   ```

**Validation Rules** (from FR requirements):
- sale_payments: amount > 0, payment_method must be valid enum, reference required for card/ewallet
- Cash payment: change_amount = tendered_amount - sale_total (must be >= 0)
- Split payment: SUM(payment.amount) - SUM(payment.change_amount) = sale.total_amount (exact match)
- Stock movements: quantity must be negative for SALE type (decrement inventory)

**State Transitions**:
- Sale status: DRAFT → PAID (on successful finalization) or DRAFT → DRAFT (on payment cancellation/rollback)
- Payment states: not started → processing → completed/failed

### API Contracts (`contracts/`)

**Composables Interface** (`composables.ts`):

```typescript
// composables/usePaymentProcessor.ts
interface PaymentProcessorOptions {
  saleId: string
}

interface PaymentResult {
  success: boolean
  saleId: string
  invoiceNumber?: string
  paymentIds: string[]
  error?: string
}

export function usePaymentProcessor(options: PaymentProcessorOptions) {
  const isProcessing: Ref<boolean>
  const error: Ref<string | null>
  const result: Ref<PaymentResult | null>

  const initiateCashPayment: () => void
  const initiateCardPayment: () => void
  const initiateEWalletPayment: () => void
  const initiateSplitPayment: () => void
  const cancelPayment: () => void

  return { isProcessing, error, result, initiateCashPayment, initiateCardPayment, initiateEWalletPayment, initiateSplitPayment, cancelPayment }
}

// composables/useCashTender.ts
interface CashTenderState {
  saleTotal: number
  tenderedAmount: number
  change: number
}

export function useCashTender(saleTotal: number) {
  const tenderedAmount: Ref<number>
  const change: ComputedRef<number>  // Reactive: tenderedAmount - saleTotal
  const isValid: ComputedRef<boolean>  // Reactive: tenderedAmount >= saleTotal
  const isExact: ComputedRef<boolean>  // Reactive: change === 0

  const setTenderedAmount: (amount: number) => void
  const setExactCash: () => void  // Sets tenderedAmount = saleTotal
  const confirmPayment: () => Promise<PaymentResult>

  return { tenderedAmount, change, isValid, isExact, setTenderedAmount, setExactCash, confirmPayment }
}

// composables/useCardPayment.ts
interface CardPaymentData {
  terminalReference: string
  cardLast4?: string
  approvalCode?: string
}

export function useCardPayment(saleTotal: number) {
  const terminalReference: Ref<string>
  const cardLast4: Ref<string>
  const approvalCode: Ref<string>
  const isValid: ComputedRef<boolean>  // Reactive: terminalReference.length > 0

  const confirmPayment: () => Promise<PaymentResult>

  return { terminalReference, cardLast4, approvalCode, isValid, confirmPayment }
}

// composables/useEWalletPayment.ts
interface EWalletPaymentData {
  provider: 'GCash' | 'PayMaya' | 'Other'
  transactionReference: string
}

export function useEWalletPayment(saleTotal: number) {
  const provider: Ref<string>
  const transactionReference: Ref<string>
  const isValid: ComputedRef<boolean>  // Reactive: transactionReference.length > 0

  const confirmPayment: () => Promise<PaymentResult>

  return { provider, transactionReference, isValid, confirmPayment }
}

// composables/useMultiTender.ts
interface TenderEntry {
  id: string
  paymentMethod: 'CASH' | 'CARD' | 'EWALLET'
  amount: number
  reference?: string
  provider?: string
  cardLast4?: string
}

export function useMultiTender(saleTotal: number) {
  const tenderEntries: Ref<TenderEntry[]>
  const totalTendered: ComputedRef<number>  // Reactive: SUM(entries.amount)
  const remainingBalance: ComputedRef<number>  // Reactive: saleTotal - totalTendered
  const isFullyPaid: ComputedRef<boolean>  // Reactive: remainingBalance === 0
  const canFinalize: ComputedRef<boolean>  // Reactive: isFullyPaid

  const addTenderEntry: (entry: TenderEntry) => void
  const removeTenderEntry: (id: string) => void
  const finalizeSplitPayment: () => Promise<PaymentResult>

  return { tenderEntries, totalTendered, remainingBalance, isFullyPaid, canFinalize, addTenderEntry, removeTenderEntry, finalizeSplitPayment }
}

// composables/useChangeCalculator.ts
export function useChangeCalculator() {
  const calculateChange: (tendered: number, total: number) => number
  const formatChange: (amount: number) => string  // E.g., "₱55.00"

  return { calculateChange, formatChange }
}

// composables/usePaymentValidation.ts
interface PaymentValidationResult {
  isValid: boolean
  errors: string[]
}

export function usePaymentValidation() {
  const validateCashPayment: (tendered: number, total: number) => PaymentValidationResult
  const validateCardPayment: (reference: string) => PaymentValidationResult
  const validateEWalletPayment: (reference: string) => PaymentValidationResult
  const validateSplitPayment: (entries: TenderEntry[], total: number) => PaymentValidationResult

  return { validateCashPayment, validateCardPayment, validateEWalletPayment, validateSplitPayment }
}
```

**Use-Case Signatures** (`use-cases.ts`):

```typescript
// use-cases/payment/ProcessPayment.ts
interface ProcessPaymentInput {
  saleId: string
  paymentMethod: 'CASH' | 'CARD' | 'EWALLET' | 'STORE_CREDIT' | 'CHECK' | 'BANK_TRANSFER'
  amount: number
  tenderedAmount?: number  // For cash (if different from amount)
  reference?: string  // For card/ewallet
  provider?: string  // For ewallet
  cardLast4?: string  // For card
  approvalCode?: string  // For card
  userId: string
  deviceId: string
}

interface ProcessPaymentResult {
  success: boolean
  saleId: string
  invoiceNumber?: string
  paymentId?: string
  changeAmount?: number
  error?: string
  canRetry: boolean
}

export class ProcessPayment {
  async execute(input: ProcessPaymentInput): Promise<ProcessPaymentResult>
}

// use-cases/payment/CalculateChange.ts
interface CalculateChangeInput {
  tenderedAmount: number
  saleTotal: number
}

interface CalculateChangeResult {
  change: number
  isExact: boolean
}

export class CalculateChange {
  execute(input: CalculateChangeInput): CalculateChangeResult
}

// use-cases/payment/ValidatePayment.ts
interface ValidatePaymentInput {
  paymentMethod: string
  amount: number
  saleTotal: number
  reference?: string
}

interface ValidatePaymentResult {
  isValid: boolean
  errors: string[]
}

export class ValidatePayment {
  execute(input: ValidatePaymentInput): ValidatePaymentResult
}

// use-cases/payment/ProcessMultiTender.ts
interface ProcessMultiTenderInput {
  saleId: string
  tenderEntries: Array<{
    paymentMethod: string
    amount: number
    reference?: string
    provider?: string
    cardLast4?: string
  }>
  userId: string
  deviceId: string
}

export class ProcessMultiTender {
  async execute(input: ProcessMultiTenderInput): Promise<ProcessPaymentResult>
}

// use-cases/payment/FinalizeSale.ts
interface FinalizeSaleInput {
  saleId: string
  paymentIds: string[]  // IDs of payment records created
  userId: string
  deviceId: string
}

interface FinalizeSaleResult {
  success: boolean
  invoiceNumber?: string
  stockMovementIds: string[]
  auditLogId: string
  error?: string
}

export class FinalizeSale {
  async execute(input: FinalizeSaleInput): Promise<FinalizeSaleResult>
  // Executes in single transaction:
  // 1. Update sale status → PAID, set completed_at
  // 2. Generate invoice with next serial number
  // 3. Create stock movement records (negative quantities)
  // 4. Write audit ledger entry (SALE_PAID event)
  // 5. Rollback entire transaction if any step fails
}

// use-cases/payment/RollbackPayment.ts
interface RollbackPaymentInput {
  saleId: string
  reason: string
}

export class RollbackPayment {
  async execute(input: RollbackPaymentInput): Promise<void>
  // Rollback entire transaction, leave sale as DRAFT
}
```

### Quickstart Guide (`quickstart.md`)

**Developer Setup**:

1. Database migration: Run `005_add_payment_tables.sql`
2. Install dependencies (if new): None (uses existing Vue, Vite, SQLite stack)
3. Run tests: `npm run test:unit -- --grep "payment"`
4. Start dev server: `npm run dev`
5. Navigate to Sales Register and build a cart to test payment flows

**Testing**:
- Unit tests: `npm run test:unit -- src/use-cases/payment`
- E2E tests: `npm run test:e2e -- tests/e2e/cash-payment.spec.ts`

**Key Workflows**:
1. Cash payment: Build cart → F1 → Enter tendered amount → Confirm → Receipt prints
2. Card payment: Build cart → F2 → Process card on terminal → Enter reference → Confirm
3. E-wallet payment: Build cart → F3 → Customer pays via app → Enter reference → Confirm
4. Split payment: Build cart → F4 → Add Cash ₱200 → Add Card ₱300 → Finalize

**Payment Finalization Transaction Flow**:
```typescript
// Pseudocode for atomic transaction
BEGIN TRANSACTION
  1. UPDATE sales SET status='PAID', completed_at=NOW() WHERE id=saleId
  2. INSERT INTO invoices (invoice_number, sale_id, ...) VALUES (...)
  3. INSERT INTO sale_payments (sale_id, payment_method, amount, ...) VALUES (...)
  4. INSERT INTO stock_movements (product_id, quantity, reference_type, reference_id) VALUES (...)
  5. INSERT INTO audit_ledger (event_type='SALE_PAID', entity_id=saleId, payload) VALUES (...)
COMMIT
-- If any step fails → ROLLBACK, sale remains DRAFT
```

---

## Phase 2: Tasks (Not Created by /plan)

Phase 2 tasks will be generated by the `/tasks` command based on user stories in `spec.md`. This phase is **NOT** part of the `/plan` command output.

Expected task categories:
- P1: Cash payment with change calculation (core functionality)
- P2: Card payment with manual terminal integration
- P3: E-wallet payment (GCash, PayMaya, manual reference entry)
- P4: Split/multi-tender payment support
- P5: Payment failure handling and transaction rollback
- Testing: Unit tests, E2E tests for each priority

---

## Implementation Notes

### Multi-Tender Workflow Diagram

```mermaid
graph TD
    A[Cashier presses F4 Split] --> B[Split Payment Screen]
    B --> C{Add Tender Entry}
    C --> D[Select Payment Method]
    D --> E[Enter Amount]
    E --> F[Enter Reference if needed]
    F --> G[Add to Tender List]
    G --> H{Remaining Balance > 0?}
    H -->|Yes| C
    H -->|No| I[Finalize Button Enabled]
    I --> J[Cashier presses Finalize]
    J --> K[Validate Total Tendered = Sale Total]
    K -->|Valid| L[Execute Atomic Transaction]
    K -->|Invalid| M[Show Error: Amount Mismatch]
    L --> N{Transaction Success?}
    N -->|Yes| O[Sale PAID, Invoice Generated]
    N -->|No| P[Rollback, Show Error]
    P --> Q[Allow Retry]
```

### Change Calculation Algorithm

```typescript
/**
 * Calculate change for cash payment
 * Uses precise decimal arithmetic to avoid floating-point errors
 *
 * @param tenderedAmount - Amount customer gave cashier
 * @param saleTotal - Total sale amount
 * @returns Change amount (always >= 0)
 */
function calculateChange(tenderedAmount: number, saleTotal: number): number {
  // Convert to cents to avoid floating-point precision issues
  const tenderedCents = Math.round(tenderedAmount * 100)
  const saleCents = Math.round(saleTotal * 100)

  const changeCents = tenderedCents - saleCents

  // Validation: tendered must be >= total
  if (changeCents < 0) {
    throw new Error(`Insufficient amount: tendered ₱${tenderedAmount}, total ₱${saleTotal}`)
  }

  // Convert back to decimal
  return changeCents / 100
}

/**
 * Check if payment is exact cash (no change required)
 */
function isExactCash(tenderedAmount: number, saleTotal: number): boolean {
  return calculateChange(tenderedAmount, saleTotal) === 0
}
```

### Card Terminal Integration Notes (Plugin Architecture)

**Phase 1: Manual Integration**
- Cashier operates separate physical card terminal (BDO, BPI, etc.)
- Cashier manually enters terminal reference/approval code into POS
- System records payment with reference for reconciliation
- No automatic communication with terminal device

**Phase 2: API Integration** (Future)
```typescript
// Plugin interface for card terminal providers
interface CardTerminalProvider {
  readonly providerId: string
  readonly providerName: string

  /**
   * Initialize terminal connection
   */
  connect(config: TerminalConfig): Promise<void>

  /**
   * Request payment authorization
   */
  authorize(request: PaymentAuthRequest): Promise<PaymentAuthResult>

  /**
   * Void previous transaction
   */
  void(transactionId: string): Promise<void>

  /**
   * Disconnect terminal
   */
  disconnect(): Promise<void>
}

// Example implementation
class BDOTerminalProvider implements CardTerminalProvider {
  providerId = 'BDO'
  providerName = 'BDO Terminal'

  async authorize(request: PaymentAuthRequest): Promise<PaymentAuthResult> {
    // API call to BDO terminal
    const response = await fetch(this.apiEndpoint, {
      method: 'POST',
      body: JSON.stringify({
        amount: request.amount,
        reference: request.reference
      })
    })

    return {
      approved: response.approved,
      referenceNumber: response.referenceNumber,
      cardLast4: response.cardLast4,
      approvalCode: response.approvalCode
    }
  }
}

// Plugin registration
const cardTerminalRegistry = new Map<string, CardTerminalProvider>()
cardTerminalRegistry.set('BDO', new BDOTerminalProvider())
cardTerminalRegistry.set('BPI', new BPITerminalProvider())
cardTerminalRegistry.set('PAYMAYA', new PayMayaTerminalProvider())
```

### Atomic Transaction Pattern

```typescript
// utils/transactionManager.ts
import Database from 'better-sqlite3'

export class TransactionManager {
  constructor(private db: Database.Database) {}

  /**
   * Execute operations in single atomic transaction
   * Automatically commits on success, rolls back on error
   */
  async executeTransaction<T>(
    operations: (tx: Database.Transaction) => Promise<T>
  ): Promise<T> {
    const transaction = this.db.transaction(async () => {
      return await operations(this.db)
    })

    try {
      return transaction()
    } catch (error) {
      // Transaction automatically rolled back by better-sqlite3
      console.error('Transaction failed, rolling back:', error)
      throw error
    }
  }
}

// Example usage in FinalizeSale use-case
export class FinalizeSale {
  constructor(private transactionManager: TransactionManager) {}

  async execute(input: FinalizeSaleInput): Promise<FinalizeSaleResult> {
    return this.transactionManager.executeTransaction(async (db) => {
      // Step 1: Update sale status
      const updateSaleStmt = db.prepare(`
        UPDATE sales
        SET status = 'PAID', completed_at = ?, payment_count = ?
        WHERE id = ?
      `)
      updateSaleStmt.run(new Date().toISOString(), input.paymentIds.length, input.saleId)

      // Step 2: Generate invoice
      const invoiceNumber = await this.generateInvoice(db, input.saleId)

      // Step 3: Create stock movements
      const stockMovementIds = await this.createStockMovements(db, input.saleId)

      // Step 4: Write audit log
      const auditLogId = await this.createAuditLog(db, input.saleId, input.paymentIds, invoiceNumber)

      // If any step throws, entire transaction rolls back
      return {
        success: true,
        invoiceNumber,
        stockMovementIds,
        auditLogId
      }
    })
  }
}
```

### Keyboard Shortcut Implementation

```typescript
// composables/usePaymentKeyboardShortcuts.ts
import { onMounted, onUnmounted } from 'vue'

export function usePaymentKeyboardShortcuts(callbacks: {
  onCash: () => void
  onCard: () => void
  onEWallet: () => void
  onSplit: () => void
}) {
  const handleKeydown = (event: KeyboardEvent) => {
    // Only trigger if no input/textarea is focused (prevent interference with form entry)
    const activeElement = document.activeElement
    if (activeElement?.tagName === 'INPUT' || activeElement?.tagName === 'TEXTAREA') {
      return
    }

    switch (event.key) {
      case 'F1':
        event.preventDefault()
        callbacks.onCash()
        break
      case 'F2':
        event.preventDefault()
        callbacks.onCard()
        break
      case 'F3':
        event.preventDefault()
        callbacks.onEWallet()
        break
      case 'F4':
        event.preventDefault()
        callbacks.onSplit()
        break
    }
  }

  onMounted(() => {
    window.addEventListener('keydown', handleKeydown)
  })

  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeydown)
  })
}
```

### Cash Drawer Integration (Future)

**Phase 1**: Manual cash drawer operation (cashier physically opens drawer)

**Phase 2**: Automatic cash drawer open on cash payment via ESC/POS printer command
```typescript
// Future: utils/cashDrawer.ts
export class CashDrawer {
  constructor(private printer: ESCPOSPrinter) {}

  /**
   * Send cash drawer open command via printer
   * Standard ESC/POS command: ESC p m t1 t2
   */
  async open(): Promise<void> {
    const openCommand = Buffer.from([0x1B, 0x70, 0x00, 0x19, 0x19])  // ESC p 0 25 25
    await this.printer.sendRaw(openCommand)
  }
}
```

### Payment Validation Rules

```typescript
// use-cases/payment/ValidatePayment.ts
export class ValidatePayment {
  execute(input: ValidatePaymentInput): ValidatePaymentResult {
    const errors: string[] = []

    // Rule 1: Amount must be positive
    if (input.amount <= 0) {
      errors.push('Payment amount must be greater than zero')
    }

    // Rule 2: For cash, tendered amount must be >= sale total
    if (input.paymentMethod === 'CASH') {
      const tendered = input.amount
      if (tendered < input.saleTotal) {
        const shortage = input.saleTotal - tendered
        errors.push(`Insufficient amount. ₱${shortage.toFixed(2)} short. Please enter at least ₱${input.saleTotal.toFixed(2)}`)
      }
    }

    // Rule 3: Card and E-wallet require reference number
    if ((input.paymentMethod === 'CARD' || input.paymentMethod === 'EWALLET') && !input.reference) {
      errors.push('Reference number is required for card and e-wallet payments')
    }

    // Rule 4: Reference format validation (optional, can be lenient)
    if (input.reference && input.reference.length < 5) {
      errors.push('Reference number too short (minimum 5 characters)')
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }
}
```

---

## Deployment Checklist

- [ ] Database migration 005 applied to production database
- [ ] Payment finalization transaction tested with edge cases (printer failure, invoice conflict, stock validation)
- [ ] Change calculation accuracy verified (100% correct for all test cases)
- [ ] Multi-tender validation tested (exact match, overpayment prevention)
- [ ] Keyboard shortcuts tested (F1/F2/F3/F4 in various contexts)
- [ ] Rollback mechanism tested (transaction failure, partial data prevention)
- [ ] Audit logging verified (SALE_PAID event with complete payload)
- [ ] BIR compliance verified (invoice generation, sequential numbering, immutability)
- [ ] Print failure graceful degradation tested (sale completes, reprint available)
- [ ] Offline functionality verified (all payment operations work without network)
- [ ] Performance tested (payment finalization < 2s for 5-item sale)
- [ ] E2E tests passing for all payment types (cash, card, ewallet, split)

---

## References

- **Spec**: [spec.md](./spec.md) - Feature requirements and user stories
- **Constitution**: `.specify/memory/constitution.md` - Core principles
- **Architecture**: `.docs/02-architecture.md` - Layered design, transactional integrity
- **Data Model**: `.docs/03-data-model.md` - Sales module (sales, sale_payments, stock_movements)
- **Workflows**: `.docs/05-workflows.md` - Sale posting, transaction boundaries
- **BIR Compliance**: `.docs/06-bir-compliance-ph.md` - Invoice generation, sequential numbering
- **Security & Audit**: `.docs/08-security-and-audit.md` - Audit ledger, hash chains
- **Testing Standards**: `.docs/12-testing-and-quality.md` - Testing requirements
