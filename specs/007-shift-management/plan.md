# Implementation Plan: Shift Management

**Branch**: `007-shift-management` | **Date**: 2026-01-21 | **Spec**: [spec.md](./spec.md)

## Summary

Implement comprehensive shift management system with cash accountability for cashier work sessions. Features include shift open/close workflow with cash counting, mid-shift cash in/out events (cash drops, payouts), variance tracking and reconciliation with supervisor approval, and shift history management. System enforces that all cash sales must be associated with an OPEN shift, calculates expected cash based on opening cash + cash sales + cash-in events - cash-out/payout/drop events, and provides end-of-shift reconciliation with variance detection. Supports shift reopen for error correction, overdue shift flagging (open > 12 hours), and comprehensive audit logging of all shift lifecycle events. Integrates with Z-reading for end-of-day fiscal reporting and provides shift summary reports with sales breakdown by tender type.

## Technical Context

**Language/Version**: TypeScript 5.x, Vue 3 (Composition API)
**Primary Dependencies**: Vue 3, Pinia (state management), Vue Router, shadcn-vue (UI components), Vite, better-sqlite3 (Node.js SQLite driver)
**Storage**: SQLite (local database, offline-first)
**Testing**: Vitest (unit tests), Playwright (E2E tests)
**Target Platform**: Desktop (Electron) - primary, Mobile (Capacitor) - future
**Project Type**: Web application (Vue SPA with future Electron/Capacitor wrappers)
**Performance Goals**: Shift open < 3s, cash event creation < 2s, shift close variance calculation < 1s, supervisor approval < 10s
**Constraints**: Offline-capable (100% SQLite), all operations atomic (SQL transactions), audit all shift events, prevent sales without open shift
**Scale/Scope**: Support 50+ shifts per terminal per month, 100+ cash events per shift, variance reconciliation with configurable thresholds

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle Compliance

✅ **I. Offline-First**: All shift operations (open, close, cash events) work 100% offline using local SQLite
✅ **II. Data Integrity & Auditability**: All shift lifecycle events logged to audit_ledger; shift data append-only after closure; reopens explicitly logged
✅ **III. Compliance-Oriented**: Shift data contributes to Z-reading and BIR end-of-day reports; cash variance tracking for audit defense
✅ **IV. Test-Driven Development**: Each user story (P1-P4) has test scenarios; tests written before implementation
✅ **V. Extensibility & Modularity**: Shift management is a bounded context within Cash Management module; integrates with Sales Register via shift status checks

### Gates

✅ **Security**: Shift close with variance requires supervisor approval (threshold-based); shift reopen restricted to `shifts:reopen` permission
✅ **Performance**: Expected cash calculation optimized with indexed queries; shift history filters use compound indexes
✅ **Technology**: Vue 3 + Pinia for shift state, shadcn-vue Dialog/Form components, SQLite transactions
✅ **Compliance**: Supervisor approval workflow with dual-user audit trail; shift summary reports integrate with Z-reading
✅ **Documentation**: References `.docs/05-workflows.md` (Section 6: Shift workflow), `.docs/03-data-model.md` (Section 5.7: Shifts & cash events)

**GATE STATUS**: ✅ PASS - No violations. All constitution principles satisfied.

## Project Structure

### Documentation (this feature)

```text
specs/007-shift-management/
├── plan.md              # This file
├── research.md          # Phase 0: Shift state machine patterns, cash reconciliation algorithms, Vue composables
├── data-model.md        # Phase 1: Database schema (shifts, shift_events with indexes and constraints)
├── quickstart.md        # Phase 1: Developer setup guide, test scenarios, keyboard shortcuts (F9, F10)
├── contracts/           # Phase 1: API contracts
│   ├── composables.ts   # useShiftManager, useCashEvents, useShiftReconciliation
│   └── use-cases.ts     # OpenShift, CloseShift, CreateCashEvent, ReopenShift
└── tasks.md             # Phase 2: Implementation tasks (created by /tasks command)
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── ui/                              # shadcn-vue base components (reused)
│   │   ├── data-table/                  # Reusable DataTable component
│   │   │   ├── DataTable.vue            # Main table with sorting, filtering, pagination
│   │   │   ├── DataTablePagination.vue  # Pagination controls
│   │   │   ├── DataTableToolbar.vue     # Search/filter toolbar
│   │   │   └── columns.ts               # Column definition helpers
│   │   ├── dialog/                      # Dialog components
│   │   ├── form/                        # Form components (Input, Select, Label)
│   │   ├── button/
│   │   ├── card/
│   │   ├── badge/
│   │   ├── alert/
│   │   └── separator/
│   ├── shift/                           # Feature-specific components
│   │   ├── ShiftStatusIndicator.vue     # Display current shift status (OPEN/CLOSED) in header
│   │   ├── OpenShiftDialog.vue          # Open shift form (opening cash input)
│   │   ├── CloseShiftDialog.vue         # Close shift form (counted cash, variance display)
│   │   ├── CashEventDialog.vue          # Cash in/out/payout/drop event form
│   │   ├── CashEventTypeSelector.vue    # Radio group for event types
│   │   ├── VarianceDisplay.vue          # Variance calculation display (positive/negative indicators)
│   │   ├── ShiftSummaryCard.vue         # Shift summary (opening/closing/expected/variance)
│   │   ├── ShiftHistoryTable.vue        # Shift history list (uses DataTable)
│   │   ├── ShiftDetailView.vue          # Detailed shift view (events, sales summary)
│   │   ├── ShiftEventsTimeline.vue      # Timeline of cash events during shift
│   │   └── SupervisorVarianceApproval.vue # Supervisor approval for variance > threshold
│   └── shared/
│       ├── CurrencyDisplay.vue          # Format PHP currency (reused)
│       ├── StatusBadge.vue              # Status indicators (OPEN/CLOSED/OVERDUE)
│       └── DateRangePicker.vue          # Date range selector (reused)
│
├── composables/
│   ├── useShiftManager.ts               # Shift lifecycle (open, close, current shift)
│   ├── useCashEvents.ts                 # Cash in/out/payout/drop operations
│   ├── useShiftReconciliation.ts        # Expected cash calculation, variance logic
│   ├── useShiftHistory.ts               # Shift history queries, filters, pagination
│   ├── useShiftValidation.ts            # Validation rules (opening cash > 0, counted cash, etc.)
│   └── useDatabase.ts                   # SQLite database access (reused)
│
├── use-cases/
│   ├── shift/
│   │   ├── OpenShift.ts                 # Open shift with opening cash (creates OPEN shift)
│   │   ├── CloseShift.ts                # Close shift with counted cash, variance calculation
│   │   ├── CreateCashEvent.ts           # Create cash in/out/payout/drop event
│   │   ├── ReopenShift.ts               # Reopen closed shift (manager permission required)
│   │   ├── CalculateExpectedCash.ts     # Calculate expected cash from sales + events
│   │   ├── RequestVarianceApproval.ts   # Request supervisor approval for variance
│   │   ├── ValidateShiftClosure.ts      # Validate shift can be closed (no DRAFT sales)
│   │   └── GenerateShiftSummary.ts      # Generate shift summary report
│
├── stores/
│   ├── shiftStore.ts                    # Pinia store for current shift, shift status
│   ├── cashEventStore.ts                # Pinia store for cash events (current shift)
│   └── salesStore.ts                    # (existing) Extended with shift_id association
│
├── db/
│   ├── schema/
│   │   ├── shifts.sql                   # Shifts and shift_events tables
│   │   └── migrations/
│   │       └── 007_add_shift_tables.sql
│   └── repositories/
│       ├── ShiftRepository.ts           # Shift CRUD (open, close, reopen)
│       ├── ShiftEventRepository.ts      # Shift events CRUD
│       └── ShiftQueryRepository.ts      # Complex queries (shift history, expected cash)
│
├── router/
│   ├── index.ts                         # Vue Router (existing)
│   └── guards/
│       └── shiftGuard.ts                # Require OPEN shift for cash sales routes
│
├── views/
│   ├── shift/
│   │   ├── ShiftManagementView.vue      # Shift history screen (manager view)
│   │   └── ShiftDetailView.vue          # Detailed shift view (drill-down from history)
│   └── register/
│       └── RegisterView.vue             # (existing) Enhanced with shift requirement check
│
├── utils/
│   ├── shiftCalculations.ts            # Pure functions for expected cash, variance
│   ├── shiftValidation.ts               # Validation rules (opening cash, counted cash)
│   └── currencyFormatter.ts            # PHP currency formatting (reused)
│
└── types/
    ├── shift.ts                         # Shift, ShiftEvent, ShiftStatus interfaces
    ├── cashEvent.ts                     # CashEventType, CashEventInput interfaces
    └── shiftSummary.ts                  # ShiftSummaryReport, VarianceInfo interfaces

tests/
├── unit/
│   ├── composables/
│   │   ├── useShiftManager.spec.ts      # Test shift lifecycle (open, close)
│   │   ├── useCashEvents.spec.ts        # Test cash event creation
│   │   └── useShiftReconciliation.spec.ts # Test expected cash calculation
│   ├── use-cases/
│   │   ├── OpenShift.spec.ts            # Test shift open validation
│   │   ├── CloseShift.spec.ts           # Test variance calculation, supervisor approval
│   │   └── CalculateExpectedCash.spec.ts # Test expected cash formula
│   └── utils/
│       └── shiftCalculations.spec.ts    # Test pure calculation functions
│
└── e2e/
    ├── shift-open-close.spec.ts         # Open shift, process sales, close shift workflow
    ├── cash-events.spec.ts              # Cash in/out/payout/drop during shift
    ├── variance-approval.spec.ts        # Shift close with variance > threshold
    ├── shift-history.spec.ts            # View shift history, filters, drill-down
    └── shift-reopen.spec.ts             # Reopen closed shift (manager permission)
```

**Structure Decision**: Vue 3 SPA with layered architecture (UI → Composables → Use-Cases → Repositories → Database). Shift Management is a bounded context within the Cash Management module. Follows existing project patterns with shadcn-vue components. Reusable DataTable component for shift history. Offline-first with 100% SQLite storage and atomic transactions. Integrates with Sales Register via shift status checks (prevent sales without OPEN shift).

## Complexity Tracking

> No constitution violations. This section is not applicable.

---

## Phase 0: Research

**Output**: `research.md`

### Research Tasks

1. **Shift State Machine Patterns**
   - Research shift lifecycle state transitions (CLOSED → OPEN → CLOSED, reopen edge cases)
   - Study state machine implementation in Vue 3 composables (reactive state management)
   - Investigate guard conditions for state transitions (e.g., prevent open if shift already OPEN)

2. **Cash Reconciliation Algorithms**
   - Research expected cash calculation formulas (opening + cash_sales + cash_in - cash_out - refunds - payouts - drops)
   - Study variance detection algorithms (absolute variance, percentage variance, threshold-based approval)
   - Investigate cash counting best practices (denomination breakdown, multiple currency support)

3. **SQLite Transaction Patterns for Shift Operations**
   - Research atomic shift operations (shift creation + audit log + state updates in single transaction)
   - Study transaction isolation levels for concurrent shift operations
   - Investigate rollback strategies for failed shift close (e.g., database error during variance save)

4. **Vue 3 Composable Patterns for Shift Management**
   - Research composable design for shift lifecycle (useShiftManager with reactive current shift)
   - Study composable patterns for complex calculations (useShiftReconciliation with computed expected cash)
   - Investigate composable reusability for cash event workflows

5. **Keyboard Shortcuts for Cashier Workflows**
   - Research keyboard shortcut implementation in Vue 3 (event listeners, prevent conflicts)
   - Study F-key shortcuts for POS operations (F9 for Cash In/Out, F10 for Close Shift)
   - Investigate accessibility concerns for keyboard shortcuts (screen reader compatibility)

6. **shadcn-vue Dialog Component Patterns**
   - Research Dialog component usage for shift open/close workflows (modal dialogs)
   - Study form validation patterns in Dialog components (prevent close on validation error)
   - Investigate nested dialogs for supervisor approval (dialog within dialog)

**Research Deliverables**:
- Shift state machine diagram (Mermaid stateDiagram)
- Expected cash calculation formula (documented with examples)
- SQLite transaction strategy for shift operations (BEGIN TRANSACTION → multiple INSERTs → COMMIT)
- Composable architecture for shift management (reactive current shift, computed expected cash)
- Keyboard shortcut mapping (F9 → Cash In/Out, F10 → Close Shift)
- Dialog component patterns for shift workflows (OpenShiftDialog, CloseShiftDialog, CashEventDialog)

---

## Phase 1: Design & Contracts

**Prerequisites**: `research.md` complete

### Data Model (`data-model.md`)

**Entities** (from spec Key Entities section):

1. **shifts**
   ```sql
   CREATE TABLE shifts (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     device_id TEXT NOT NULL REFERENCES devices(id),
     cashier_user_id TEXT NOT NULL REFERENCES users(id),
     opened_at TEXT NOT NULL,             -- ISO8601 timestamp
     closed_at TEXT,                      -- ISO8601 timestamp, NULL if OPEN
     opening_cash INTEGER NOT NULL,  -- centavos
     closing_cash_counted INTEGER,  -- centavos
     expected_cash INTEGER,  -- centavos
     cash_variance INTEGER,  -- centavos
     variance_notes TEXT,                 -- Supervisor notes if variance >= threshold
     approved_by_user_id TEXT REFERENCES users(id), -- Supervisor who approved variance
     status TEXT NOT NULL,                -- OPEN, CLOSED
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     CHECK (status IN ('OPEN', 'CLOSED')),
     CHECK (opening_cash >= 0),
     CHECK (closing_cash_counted IS NULL OR closing_cash_counted >= 0)
   );
   CREATE INDEX idx_shifts_store ON shifts(store_id);
   CREATE INDEX idx_shifts_device ON shifts(device_id);
   CREATE INDEX idx_shifts_cashier ON shifts(cashier_user_id);
   CREATE INDEX idx_shifts_status ON shifts(status);
   CREATE INDEX idx_shifts_opened_at ON shifts(opened_at);
   -- Unique constraint: only one OPEN shift per device at a time (enforced in application logic)
   ```

2. **shift_events**
   ```sql
   CREATE TABLE shift_events (
     id TEXT PRIMARY KEY,
     shift_id TEXT NOT NULL REFERENCES shifts(id),
     event_type TEXT NOT NULL,            -- CASH_IN, CASH_OUT, PAYOUT, CASH_DROP
     amount INTEGER NOT NULL,  -- centavos
     reason TEXT NOT NULL,                -- Min 5 characters (enforced in application)
     cashier_user_id TEXT NOT NULL REFERENCES users(id), -- User who created event
     approved_by_user_id TEXT REFERENCES users(id), -- Supervisor if approval required
     created_at TEXT NOT NULL,
     CHECK (event_type IN ('CASH_IN', 'CASH_OUT', 'PAYOUT', 'CASH_DROP')),
     CHECK (amount > 0),
     CHECK (length(reason) >= 5)
   );
   CREATE INDEX idx_shift_events_shift ON shift_events(shift_id);
   CREATE INDEX idx_shift_events_type ON shift_events(event_type);
   CREATE INDEX idx_shift_events_created_at ON shift_events(created_at);
   ```

3. **sales** (extend existing table)
   ```sql
   ALTER TABLE sales ADD COLUMN shift_id TEXT REFERENCES shifts(id);
   CREATE INDEX idx_sales_shift ON sales(shift_id);
   -- Application logic: Prevent sales with payment_method=CASH if no OPEN shift on device
   ```

4. **audit_ledger** (extend existing table with new event types)
   ```sql
   -- Add event types to audit_ledger:
   -- SHIFT_OPEN: shift opened with opening_cash
   -- SHIFT_CLOSE: shift closed with closing_cash_counted, expected_cash, variance
   -- SHIFT_REOPEN: closed shift reopened by manager
   -- CASH_IN: cash added to drawer
   -- CASH_OUT: cash removed from drawer
   -- PAYOUT: cash paid out for expense
   -- CASH_DROP: cash removed to safe
   ```

**Validation Rules** (from FR requirements):
- Shifts:
  - `opening_cash` must be non-negative decimal (FR-004)
  - `status` must be OPEN or CLOSED
  - Only one OPEN shift per device at any time (FR-002, FR-005)
  - `closing_cash_counted` required when status=CLOSED
  - `variance_notes` required if |cash_variance| >= threshold and approved_by_user_id present (FR-017)
- Shift Events:
  - `event_type` must be CASH_IN, CASH_OUT, PAYOUT, or CASH_DROP (FR-007)
  - `amount` must be positive
  - `reason` min length 5 characters (FR-008)
  - `approved_by_user_id` required if amount > approval threshold (FR-010)
- Sales:
  - `shift_id` required for sales with `payment_method` = CASH (FR-001)

**State Transitions**:
- Shifts: CLOSED (initial) → OPEN (shift opened) → CLOSED (shift closed)
- Shift reopen: CLOSED → OPEN (manager action, logged to audit_ledger)
- Sales: Cannot transition to PAID with CASH payment unless shift status=OPEN (FR-001)

**Expected Cash Formula** (FR-013):
```
expected_cash = opening_cash
                + SUM(cash_sales)
                + SUM(cash_in events)
                - SUM(cash_out events)
                - SUM(cash_refunds)
                - SUM(payout events)
                - SUM(cash_drop events)
```

### API Contracts (`contracts/`)

**Composables Interface** (`composables.ts`):

```typescript
// composables/useShiftManager.ts
interface Shift {
  id: string
  store_id: string
  device_id: string
  cashier_user_id: string
  cashier_name?: string
  opened_at: string
  closed_at?: string
  opening_cash: number
  closing_cash_counted?: number
  expected_cash?: number
  cash_variance?: number
  variance_notes?: string
  approved_by_user_id?: string
  approved_by_name?: string
  status: 'OPEN' | 'CLOSED'
  created_at: string
  updated_at: string
}

interface OpenShiftInput {
  device_id: string
  cashier_user_id: string
  opening_cash: number
}

interface CloseShiftInput {
  shift_id: string
  closing_cash_counted: number
  variance_notes?: string  // Required if variance >= threshold
  approved_by_user_id?: string  // Required if variance >= threshold
}

export function useShiftManager() {
  const currentShift: Ref<Shift | null>
  const isShiftOpen: Ref<boolean>
  const shiftStatus: Ref<'OPEN' | 'CLOSED'>

  const openShift: (input: OpenShiftInput) => Promise<Shift>
  const closeShift: (input: CloseShiftInput) => Promise<Shift>
  const fetchCurrentShift: (device_id: string) => Promise<Shift | null>
  const refreshShift: () => Promise<void>

  return { currentShift, isShiftOpen, shiftStatus, openShift, closeShift, fetchCurrentShift, refreshShift }
}

// composables/useCashEvents.ts
interface ShiftEvent {
  id: string
  shift_id: string
  event_type: 'CASH_IN' | 'CASH_OUT' | 'PAYOUT' | 'CASH_DROP'
  amount: number
  reason: string
  cashier_user_id: string
  cashier_name?: string
  approved_by_user_id?: string
  approved_by_name?: string
  created_at: string
}

interface CreateCashEventInput {
  shift_id: string
  event_type: 'CASH_IN' | 'CASH_OUT' | 'PAYOUT' | 'CASH_DROP'
  amount: number
  reason: string
  cashier_user_id: string
  approved_by_user_id?: string  // Required if amount > threshold
}

export function useCashEvents() {
  const shiftEvents: Ref<ShiftEvent[]>
  const isCreatingEvent: Ref<boolean>

  const createCashEvent: (input: CreateCashEventInput) => Promise<ShiftEvent>
  const fetchShiftEvents: (shift_id: string) => Promise<ShiftEvent[]>
  const requiresApproval: (event_type: string, amount: number) => boolean

  return { shiftEvents, isCreatingEvent, createCashEvent, fetchShiftEvents, requiresApproval }
}

// composables/useShiftReconciliation.ts
interface ExpectedCashBreakdown {
  opening_cash: number
  cash_sales: number
  cash_in: number
  cash_out: number
  cash_refunds: number
  payouts: number
  cash_drops: number
  expected_cash: number
}

interface VarianceInfo {
  expected_cash: number
  counted_cash: number
  variance: number
  variance_percentage: number
  requires_approval: boolean
  threshold: number
}

export function useShiftReconciliation() {
  const expectedCashBreakdown: Ref<ExpectedCashBreakdown | null>
  const isCalculating: Ref<boolean>

  const calculateExpectedCash: (shift_id: string) => Promise<ExpectedCashBreakdown>
  const calculateVariance: (shift_id: string, counted_cash: number) => Promise<VarianceInfo>
  const getVarianceThreshold: () => number  // Default 500.00

  return { expectedCashBreakdown, isCalculating, calculateExpectedCash, calculateVariance, getVarianceThreshold }
}

// composables/useShiftHistory.ts
interface ShiftHistoryFilters {
  date_from?: string
  date_to?: string
  cashier_user_id?: string
  status?: 'OPEN' | 'CLOSED'
  has_variance?: boolean
  min_variance?: number
}

interface ShiftHistoryItem {
  id: string
  cashier_name: string
  device_name: string
  opened_at: string
  closed_at?: string
  duration?: number  // minutes
  opening_cash: number
  closing_cash_counted?: number
  expected_cash?: number
  cash_variance?: number
  status: 'OPEN' | 'CLOSED'
  is_overdue: boolean  // true if OPEN > 12 hours
  sales_count: number
  cash_events_count: number
}

export function useShiftHistory() {
  const shifts: Ref<ShiftHistoryItem[]>
  const isLoading: Ref<boolean>
  const pagination: Ref<{ page: number; limit: number; total: number }>

  const fetchShifts: (filters?: ShiftHistoryFilters) => Promise<void>
  const reopenShift: (shift_id: string, reason: string) => Promise<Shift>
  const exportShiftHistory: (filters?: ShiftHistoryFilters) => Promise<Blob>  // CSV export

  return { shifts, isLoading, pagination, fetchShifts, reopenShift, exportShiftHistory }
}
```

**Use-Case Signatures** (`use-cases.ts`):

```typescript
// use-cases/shift/OpenShift.ts
interface OpenShiftInput {
  store_id: string
  device_id: string
  cashier_user_id: string
  opening_cash: number
}

interface OpenShiftOutput {
  shift: Shift
  audit_log_id: string
}

export class OpenShift {
  async execute(input: OpenShiftInput): Promise<OpenShiftOutput>
  // 1. Validate opening_cash >= 0
  // 2. Check no OPEN shift exists on device
  // 3. BEGIN TRANSACTION
  // 4. INSERT shifts (status=OPEN)
  // 5. INSERT audit_ledger (event_type=SHIFT_OPEN)
  // 6. COMMIT
  // 7. Return shift and audit_log_id
}

// use-cases/shift/CloseShift.ts
interface CloseShiftInput {
  shift_id: string
  closing_cash_counted: number
  variance_notes?: string
  approved_by_user_id?: string
}

interface CloseShiftOutput {
  shift: Shift
  variance_info: VarianceInfo
  audit_log_id: string
}

export class CloseShift {
  async execute(input: CloseShiftInput): Promise<CloseShiftOutput>
  // 1. Fetch shift (must be status=OPEN)
  // 2. Validate no DRAFT sales for shift
  // 3. Calculate expected_cash (CalculateExpectedCash use-case)
  // 4. Calculate variance (counted - expected)
  // 5. If |variance| >= threshold, require approved_by_user_id and variance_notes
  // 6. BEGIN TRANSACTION
  // 7. UPDATE shifts (status=CLOSED, closed_at, closing_cash_counted, expected_cash, cash_variance, variance_notes, approved_by_user_id)
  // 8. INSERT audit_ledger (event_type=SHIFT_CLOSE)
  // 9. COMMIT
  // 10. Return shift, variance_info, audit_log_id
}

// use-cases/shift/CreateCashEvent.ts
interface CreateCashEventInput {
  shift_id: string
  event_type: 'CASH_IN' | 'CASH_OUT' | 'PAYOUT' | 'CASH_DROP'
  amount: number
  reason: string
  cashier_user_id: string
  approved_by_user_id?: string
}

interface CreateCashEventOutput {
  shift_event: ShiftEvent
  audit_log_id: string
}

export class CreateCashEvent {
  async execute(input: CreateCashEventInput): Promise<CreateCashEventOutput>
  // 1. Fetch shift (must be status=OPEN)
  // 2. Validate amount > 0, reason length >= 5
  // 3. Check if approval required (amount > threshold)
  // 4. BEGIN TRANSACTION
  // 5. INSERT shift_events
  // 6. INSERT audit_ledger (event_type=event_type)
  // 7. COMMIT
  // 8. Return shift_event, audit_log_id
}

// use-cases/shift/ReopenShift.ts
interface ReopenShiftInput {
  shift_id: string
  manager_user_id: string
  reason: string
}

interface ReopenShiftOutput {
  shift: Shift
  audit_log_id: string
}

export class ReopenShift {
  async execute(input: ReopenShiftInput): Promise<ReopenShiftOutput>
  // 1. Fetch shift (must be status=CLOSED)
  // 2. Validate manager has 'shifts:reopen' permission
  // 3. BEGIN TRANSACTION
  // 4. UPDATE shifts (status=OPEN, closed_at=NULL, closing_cash_counted=NULL, expected_cash=NULL, cash_variance=NULL, variance_notes=NULL, approved_by_user_id=NULL)
  // 5. INSERT audit_ledger (event_type=SHIFT_REOPEN, user_id=manager_user_id, details=reason)
  // 6. COMMIT
  // 7. Return shift, audit_log_id
}

// use-cases/shift/CalculateExpectedCash.ts
interface CalculateExpectedCashInput {
  shift_id: string
}

interface CalculateExpectedCashOutput {
  breakdown: ExpectedCashBreakdown
}

export class CalculateExpectedCash {
  async execute(input: CalculateExpectedCashInput): Promise<CalculateExpectedCashOutput>
  // 1. Fetch shift
  // 2. Query SUM(cash_sales) WHERE shift_id AND payment_method=CASH
  // 3. Query SUM(cash_refunds) WHERE shift_id AND payment_method=CASH AND sale_type=RETURN
  // 4. Query SUM(amount) WHERE shift_id AND event_type=CASH_IN
  // 5. Query SUM(amount) WHERE shift_id AND event_type=CASH_OUT
  // 6. Query SUM(amount) WHERE shift_id AND event_type=PAYOUT
  // 7. Query SUM(amount) WHERE shift_id AND event_type=CASH_DROP
  // 8. Calculate: expected_cash = opening_cash + cash_sales + cash_in - cash_out - cash_refunds - payouts - cash_drops
  // 9. Return breakdown
}

// use-cases/shift/ValidateShiftClosure.ts
interface ValidateShiftClosureInput {
  shift_id: string
}

interface ValidateShiftClosureOutput {
  can_close: boolean
  errors: string[]  // e.g., "Cannot close shift - 1 sale in progress"
}

export class ValidateShiftClosure {
  async execute(input: ValidateShiftClosureInput): Promise<ValidateShiftClosureOutput>
  // 1. Query sales WHERE shift_id AND status=DRAFT
  // 2. If count > 0, return { can_close: false, errors: ["Cannot close shift - X sales in progress"] }
  // 3. Return { can_close: true, errors: [] }
}

// use-cases/shift/GenerateShiftSummary.ts
interface GenerateShiftSummaryInput {
  shift_id: string
}

interface ShiftSummaryReport {
  shift: Shift
  cashier_name: string
  device_name: string
  duration_minutes: number
  sales_summary: {
    total_count: number
    cash_sales_count: number
    card_sales_count: number
    ewallet_sales_count: number
    total_cash: number
    total_card: number
    total_ewallet: number
  }
  cash_events_summary: {
    cash_in_total: number
    cash_in_count: number
    cash_out_total: number
    cash_out_count: number
    payout_total: number
    payout_count: number
    cash_drop_total: number
    cash_drop_count: number
  }
  cash_reconciliation: ExpectedCashBreakdown
  variance_info?: VarianceInfo
}

export class GenerateShiftSummary {
  async execute(input: GenerateShiftSummaryInput): Promise<ShiftSummaryReport>
  // 1. Fetch shift with cashier and device details
  // 2. Calculate duration (closed_at - opened_at)
  // 3. Query sales summary (count, total by tender type)
  // 4. Query cash events summary (total and count by event type)
  // 5. Call CalculateExpectedCash use-case
  // 6. If shift closed, include variance_info
  // 7. Return comprehensive report
}
```

### Quickstart Guide (`quickstart.md`)

**Developer Setup**:

1. Database migration: Run `007_add_shift_tables.sql`
2. Verify database schema:
   ```bash
   sqlite3 zoomin.db ".schema shifts"
   sqlite3 zoomin.db ".schema shift_events"
   ```
3. Create test shift data (optional):
   ```sql
   -- Open shift for testing
   INSERT INTO shifts (id, store_id, device_id, cashier_user_id, opened_at, opening_cash, status, created_at, updated_at)
   VALUES ('shift-test-001', 'store-001', 'device-001', 'user-cash01', datetime('now'), 5000.00, 'OPEN', datetime('now'), datetime('now'));
   ```
4. Run tests: `npm run test:unit -- --grep "shift"`
5. Start dev server: `npm run dev`
6. Navigate to `/shift/management` (manager view) or press F9/F10 in register view

**Testing**:
- Unit tests: `npm run test:unit -- src/use-cases/shift`
- E2E tests: `npm run test:e2e -- tests/e2e/shift-open-close.spec.ts`

**Key Workflows**:
1. Open shift → Enter opening cash → Sales Register unlocked
2. During shift → Press F9 → Create cash event (CASH_IN/OUT/PAYOUT/DROP)
3. End of shift → Press F10 → Count cash → Enter counted cash → Variance display → Close shift
4. Variance > threshold → Supervisor approval → Enter PIN + variance notes → Approve → Shift closed
5. Manager view → Shift Management → View history → Filter by date/cashier → Drill down to shift details → Reopen shift (if needed)

**Keyboard Shortcuts**:
- F9: Open Cash In/Out dialog (during open shift)
- F10: Open Close Shift dialog (during open shift)

**Configuration**:
- Variance approval threshold: Default ₱500.00 (configurable in settings)
- Cash event approval thresholds: CASH_OUT/PAYOUT > ₱10,000 requires supervisor approval (configurable)
- Overdue shift threshold: 12 hours (configurable)

---

## Phase 2: Tasks (Not Created by /plan)

Phase 2 tasks will be generated by the `/tasks` command based on user stories in `spec.md`. This phase is **NOT** part of the `/plan` command output.

Expected task categories:
- P1: Open shift to start workday (shift open validation, opening cash input, sales register unlock)
- P2: Cash in/out events during shift (CASH_IN, CASH_OUT, PAYOUT, CASH_DROP with supervisor approval)
- P3: Close shift and reconcile cash (expected cash calculation, variance detection, supervisor approval)
- P4: View shift history and reopen closed shift (shift history table, filters, reopen workflow)
- Testing: Unit tests, E2E tests for each priority

---

## Implementation Notes

### Shift Workflow State Machine

```mermaid
stateDiagram-v2
  [*] --> CLOSED
  CLOSED --> OPEN: Open Shift (opening_cash)
  OPEN --> OPEN: Cash In/Out Events
  OPEN --> CLOSED: Close Shift (counted_cash)
  CLOSED --> OPEN: Reopen Shift (manager)
```

**State Transition Rules**:
- CLOSED → OPEN: Requires device_id (no OPEN shift exists on device), cashier_user_id, opening_cash >= 0
- OPEN → CLOSED: Requires closing_cash_counted >= 0, no DRAFT sales for shift, supervisor approval if |variance| >= threshold
- CLOSED → OPEN: Requires manager with `shifts:reopen` permission, reason for reopen

### Expected Cash Calculation Algorithm

**Formula** (FR-013):
```typescript
function calculateExpectedCash(shift: Shift, sales: Sale[], events: ShiftEvent[]): ExpectedCashBreakdown {
  const cash_sales = sales
    .filter(s => s.payment_method === 'CASH' && s.sale_type !== 'RETURN')
    .reduce((sum, s) => sum + s.total, 0)

  const cash_refunds = sales
    .filter(s => s.payment_method === 'CASH' && s.sale_type === 'RETURN')
    .reduce((sum, s) => sum + Math.abs(s.total), 0)

  const cash_in = events
    .filter(e => e.event_type === 'CASH_IN')
    .reduce((sum, e) => sum + e.amount, 0)

  const cash_out = events
    .filter(e => e.event_type === 'CASH_OUT')
    .reduce((sum, e) => sum + e.amount, 0)

  const payouts = events
    .filter(e => e.event_type === 'PAYOUT')
    .reduce((sum, e) => sum + e.amount, 0)

  const cash_drops = events
    .filter(e => e.event_type === 'CASH_DROP')
    .reduce((sum, e) => sum + e.amount, 0)

  const expected_cash = shift.opening_cash
                        + cash_sales
                        + cash_in
                        - cash_out
                        - cash_refunds
                        - payouts
                        - cash_drops

  return {
    opening_cash: shift.opening_cash,
    cash_sales,
    cash_in,
    cash_out,
    cash_refunds,
    payouts,
    cash_drops,
    expected_cash
  }
}
```

**Performance**: Use indexed queries on `shift_id`, `payment_method`, `event_type` for fast aggregation.

### Variance Detection and Approval Workflow

**Variance Calculation**:
```typescript
interface VarianceInfo {
  expected_cash: number
  counted_cash: number
  variance: number  // counted - expected (positive = cash over, negative = cash short)
  variance_percentage: number  // (variance / expected) * 100
  requires_approval: boolean  // true if |variance| >= threshold
  threshold: number  // e.g., 500.00
}

function calculateVariance(expected_cash: number, counted_cash: number, threshold: number): VarianceInfo {
  const variance = counted_cash - expected_cash
  const variance_percentage = expected_cash > 0 ? (variance / expected_cash) * 100 : 0
  const requires_approval = Math.abs(variance) >= threshold

  return {
    expected_cash,
    counted_cash,
    variance,
    variance_percentage,
    requires_approval,
    threshold
  }
}
```

**Approval Workflow** (if `requires_approval === true`):
1. Display `SupervisorVarianceApproval` dialog with variance info
2. Supervisor enters PIN (validates against users with `shifts:approve_variance` permission)
3. Supervisor enters variance_notes (min 10 characters) explaining variance (e.g., "Pricing error on 3 transactions - corrected")
4. On approval: Update shift with `approved_by_user_id` and `variance_notes`
5. On denial: Prevent shift close, cashier must recount or adjust

### Reusable Components

**ShiftStatusIndicator Component** (Header):
- Display current shift status (OPEN/CLOSED) in app header
- Show cashier name and opening time if OPEN
- Click to open shift summary drawer (quick view)
- Color coding: Green (OPEN), Gray (CLOSED), Red (OVERDUE > 12 hours)

**DataTable Component** (Shift History):
- Reuse existing `src/components/ui/data-table/DataTable.vue`
- Columns: cashier_name, device_name, opened_at, closed_at, duration, opening_cash, closing_cash_counted, variance, status
- Filters: date range, cashier, status, has_variance
- Row actions: View details, Reopen (if manager permission)
- Sorting: opened_at desc (default), variance abs desc, duration desc
- Pagination: 20 shifts per page

**CashEventDialog Component** (F9 shortcut):
- Radio group for event type (CASH_IN, CASH_OUT, PAYOUT, CASH_DROP)
- Amount input (positive decimal, 2 decimal places)
- Reason textarea (min 5 characters)
- If amount > threshold → Supervisor approval inline (PIN input + approval confirmation)
- Submit → Create shift_event → Update expected cash display → Close dialog

**CloseShiftDialog Component** (F10 shortcut):
- Display expected cash breakdown (opening, cash_sales, cash_in, cash_out, etc.)
- Counted cash input (positive decimal, 2 decimal places)
- Real-time variance calculation (counted - expected)
- Variance display with color coding (green if within threshold, red if exceeds)
- If variance >= threshold → Supervisor approval section appears (PIN input + variance notes textarea)
- Submit → Validate no DRAFT sales → Close shift → Generate shift summary report → Navigate to shift summary view

### Integration with Sales Register

**Shift Requirement Guard** (FR-001):
- Sales Register checks for OPEN shift before allowing cash sales
- If no OPEN shift → Display "No shift open" alert + "Open Shift" button
- If shift OPEN but not on current device → Display "Switch to terminal [device_name] or close existing shift"
- Card/E-wallet sales do not require OPEN shift (cash-only requirement)

**Implementation**:
```typescript
// In RegisterView.vue or cartStore.ts
async function validateShiftForCashSale(): Promise<{ valid: boolean; message?: string }> {
  const { currentShift, isShiftOpen } = useShiftManager()

  // Check if shift is open on current device
  if (!isShiftOpen.value) {
    return {
      valid: false,
      message: 'No shift open. Please open shift before processing cash sales.'
    }
  }

  // Check if shift is on current device
  if (currentShift.value.device_id !== getCurrentDeviceId()) {
    return {
      valid: false,
      message: `Shift open on different terminal (${currentShift.value.device_name}). Please close existing shift or switch terminals.`
    }
  }

  return { valid: true }
}

// Before completing cash sale
const validation = await validateShiftForCashSale()
if (!validation.valid) {
  showAlert(validation.message)
  return
}
```

### Performance Optimizations

**Indexes**:
- `idx_shifts_store` on `shifts(store_id)` - Filter shifts by store
- `idx_shifts_device` on `shifts(device_id)` - Find OPEN shift on device
- `idx_shifts_cashier` on `shifts(cashier_user_id)` - Filter shifts by cashier
- `idx_shifts_status` on `shifts(status)` - Filter OPEN shifts
- `idx_shifts_opened_at` on `shifts(opened_at)` - Sort by date
- `idx_shift_events_shift` on `shift_events(shift_id)` - Fetch events for shift
- `idx_sales_shift` on `sales(shift_id)` - Fetch sales for shift

**Query Optimization**:
- Expected cash calculation: Use single query with JOINs and SUM aggregations instead of multiple queries
- Shift history: Use LIMIT/OFFSET for pagination, avoid loading all shifts at once
- Overdue shift detection: Use computed column or query filter `WHERE status='OPEN' AND opened_at < datetime('now', '-12 hours')`

**Caching Strategy**:
- Cache current shift in Pinia store, refresh on shift open/close events
- Cache shift events for current shift, refresh on cash event creation
- Invalidate cache on shift reopen

### Keyboard Shortcuts Implementation

**F9 - Cash In/Out**:
```typescript
// In RegisterView.vue or global keyboard listener
onMounted(() => {
  const handleF9 = (e: KeyboardEvent) => {
    if (e.key === 'F9' && isShiftOpen.value) {
      e.preventDefault()
      openCashEventDialog()
    }
  }
  window.addEventListener('keydown', handleF9)
  onUnmounted(() => window.removeEventListener('keydown', handleF9))
})
```

**F10 - Close Shift**:
```typescript
// In RegisterView.vue or global keyboard listener
onMounted(() => {
  const handleF10 = (e: KeyboardEvent) => {
    if (e.key === 'F10' && isShiftOpen.value) {
      e.preventDefault()
      openCloseShiftDialog()
    }
  }
  window.addEventListener('keydown', handleF10)
  onUnmounted(() => window.removeEventListener('keydown', handleF10))
})
```

---

## Deployment Checklist

- [ ] Database migration 007 applied to production database
- [ ] Indexes created on shifts and shift_events tables
- [ ] sales table extended with shift_id column and index
- [ ] Audit ledger event types added (SHIFT_OPEN, SHIFT_CLOSE, SHIFT_REOPEN, CASH_IN, CASH_OUT, PAYOUT, CASH_DROP)
- [ ] Expected cash calculation tested with edge cases (no sales, only cash-in events, negative variance)
- [ ] Variance approval workflow tested (threshold boundary cases: exactly at threshold, 1 cent above)
- [ ] Shift open validation tested (prevent multiple OPEN shifts on same device, allow sequential shifts)
- [ ] Shift close validation tested (prevent close with DRAFT sales, require counted cash)
- [ ] Shift reopen tested (manager permission check, audit logging, state reset)
- [ ] Overdue shift flagging tested (shifts OPEN > 12 hours display visual indicator)
- [ ] Keyboard shortcuts tested (F9, F10 in Register view)
- [ ] Offline functionality verified (all shift operations work without network, atomic transactions)
- [ ] Permission checks verified (shift reopen requires `shifts:reopen`, variance approval requires `shifts:approve_variance`)
- [ ] Integration with Sales Register tested (cash sales prevented without OPEN shift)
- [ ] Shift summary report generation tested (accurate sales and cash events aggregation)
- [ ] CSV export tested (shift history export with filters)

---

## References

- **Spec**: [spec.md](./spec.md) - Feature requirements and user stories
- **Constitution**: `.specify/memory/constitution.md` - Core principles
- **Architecture**: `.docs/02-architecture.md` - Cash Management module (Section 4)
- **Data Model**: `.docs/03-data-model.md` - Section 5.7 (Shifts & cash events schema)
- **Workflows**: `.docs/05-workflows.md` - Section 6 (Shift workflow, shift state machine, shift close calculations)
- **Requirements**: `.docs/01-requirements.md` - Section 1.6 (Cash management / Shifts)
- **Security**: `.docs/08-security-and-audit.md` - Section 2 (Audit Ledger: shift lifecycle event logging)
- **Testing Standards**: `.docs/12-testing-and-quality.md` - Testing requirements