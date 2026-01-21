# Implementation Plan: Stock Movements & Tracking

**Branch**: `008-stock-movements` | **Date**: 2026-01-21 | **Spec**: [spec.md](./spec.md)

## Summary

Implement comprehensive inventory tracking system with automatic stock movements for sales/returns, manual receiving (GRN), stock adjustments (damage, shrinkage, recount), and location-based transfers. System maintains real-time stock balances with append-only movement history, supports variance reporting, and provides audit trail for all inventory changes. Includes reusable DataTable component for movement history, supervisor approval for large adjustments, and offline-first operation with atomic database transactions ensuring zero data loss.

## Technical Context

**Language/Version**: TypeScript 5.x, Vue 3 (Composition API)
**Primary Dependencies**: Vue 3, Pinia (state management), shadcn-vue (UI components), Vite, better-sqlite3 (Node.js SQLite driver)
**Storage**: SQLite (local database, offline-first)
**Testing**: Vitest (unit tests), Playwright (E2E tests)
**Target Platform**: Desktop (Electron) - primary, Mobile (Capacitor) - future
**Project Type**: Web application (Vue SPA with future Electron/Capacitor wrappers)
**Performance Goals**: Stock movement creation < 100ms, balance updates < 50ms (single product) / < 200ms (10+ products), balance queries < 100ms for 10,000 products, receiving 20 products < 3s
**Constraints**: Offline-capable (100% SQLite), atomic transactions, append-only movements, zero balance drift, audit logging for all manual operations
**Scale/Scope**: Support 10,000+ products, 100+ daily stock movements, 10+ inventory locations, multi-year movement history

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle Compliance

✅ **I. Offline-First**: All inventory operations (sales decrements, returns, receiving, adjustments, transfers) work 100% offline using local SQLite
✅ **II. Data Integrity & Auditability**: Stock movements are append-only, all manual operations logged to audit_ledger, stock balances reconcilable from movement history
✅ **III. Compliance-Oriented**: Stock movements provide audit trail for COGS calculations and BIR inventory valuations
✅ **IV. Test-Driven Development**: Each user story (P1-P5) has test scenarios; tests written before implementation
✅ **V. Extensibility & Modularity**: Inventory is a bounded context, movement types extensible (e.g., future: LOT_EXPIRE, CONSIGNMENT_IN)

### Gates

✅ **Security**: Stock adjustments require `inventory:adjust` permission, large adjustments require supervisor approval
✅ **Performance**: Indexes on (product_id, location_id), (reference_type, reference_id), denormalized stock_balances for fast queries
✅ **Technology**: Vue 3 + shadcn-vue components, SQLite with transactions
✅ **Compliance**: Append-only movements, audit logging, supervisor approval workflow
✅ **Documentation**: References `.docs/03-data-model.md` (stock_movements, stock_balances), `.docs/05-workflows.md` (receiving, transfers)

**GATE STATUS**: ✅ PASS - No violations. All constitution principles satisfied.

## Project Structure

### Documentation (this feature)

```text
specs/008-stock-movements/
├── plan.md              # This file
├── research.md          # Phase 0: Transaction patterns, concurrency handling, reconciliation algorithms
├── data-model.md        # Phase 1: stock_movements, stock_balances, inventory_locations, receiving_transactions, transfer_transactions
├── quickstart.md        # Phase 1: Developer setup, test data seeding
├── contracts/           # Phase 1: API contracts
│   ├── composables.ts   # useStockMovements, useStockBalance, useReceiving, useStockAdjustment, useStockTransfer
│   └── use-cases.ts     # CreateStockMovement, UpdateStockBalance, CreateReceiving, CreateAdjustment, CreateTransfer, ReconcileStockBalance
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
│   │   ├── dialog/
│   │   ├── form/                        # Input, Select, DatePicker, etc.
│   │   ├── button/
│   │   ├── card/
│   │   ├── badge/
│   │   ├── alert/
│   │   └── table/
│   ├── inventory/                       # Stock movement components
│   │   ├── StockMovementHistory.vue     # Movement history table (uses DataTable)
│   │   ├── StockBalanceCard.vue         # Current stock display with variance
│   │   ├── ReceiveStockForm.vue         # Receiving transaction form
│   │   ├── ReceiveStockLineItems.vue    # Receiving line items (product, qty, cost)
│   │   ├── StockAdjustmentForm.vue      # Adjustment form (qty, reason, notes)
│   │   ├── ReasonCodeSelector.vue       # Reason code dropdown (Damage, Theft, etc.)
│   │   ├── StockTransferForm.vue        # Transfer between locations
│   │   ├── LocationSelector.vue         # Source/destination location picker
│   │   ├── VarianceReportTable.vue      # Variance analysis (uses DataTable)
│   │   ├── ShrinkageReportTable.vue     # Shrinkage summary (uses DataTable)
│   │   ├── NegativeStockWarning.vue     # Warning for negative stock balances
│   │   └── SupervisorApprovalDialog.vue # Supervisor approval for large adjustments (reused from auth)
│   └── shared/
│       ├── ProductSearchInput.vue       # Product search/barcode scanner
│       ├── QuantityInput.vue            # Numeric quantity input with +/- buttons
│       ├── CurrencyDisplay.vue          # Format PHP currency
│       ├── DateRangePicker.vue          # Date range selector
│       └── ExportButton.vue             # CSV export button
│
├── composables/
│   ├── useStockMovements.ts             # Query movement history, create movements
│   ├── useStockBalance.ts               # Get current stock, check availability
│   ├── useReceiving.ts                  # Receiving workflow (create transaction, post)
│   ├── useStockAdjustment.ts            # Adjustment workflow with supervisor approval
│   ├── useStockTransfer.ts              # Transfer workflow (validate source, create paired movements)
│   ├── useInventoryLocations.ts         # CRUD for inventory locations
│   ├── useStockReconciliation.ts        # Recalculate balances from movements
│   └── useDatabase.ts                   # SQLite database access (reused)
│
├── use-cases/
│   ├── inventory/
│   │   ├── CreateStockMovement.ts       # Core use-case: create single movement + update balance
│   │   ├── CreateBulkMovements.ts       # Batch movements (for sales with multiple lines)
│   │   ├── UpdateStockBalance.ts        # Increment/decrement balance atomically
│   │   ├── CreateReceivingTransaction.ts # Post receiving (multiple products)
│   │   ├── CreateStockAdjustment.ts     # Create adjustment movement with approval
│   │   ├── CreateStockTransfer.ts       # Create transfer (TRANSFER_OUT + TRANSFER_IN)
│   │   ├── ReconcileStockBalance.ts     # Rebuild balance from movement history
│   │   ├── GenerateVarianceReport.ts    # Calculate stock variance (expected vs actual)
│   │   ├── GenerateShrinkageReport.ts   # Calculate shrinkage (ADJUST movements with negative qty)
│   │   └── ValidateStockAvailability.ts # Check if sufficient stock for sale/transfer
│
├── stores/
│   ├── inventoryStore.ts                # Pinia store for current stock balances, locations
│   ├── receivingStore.ts                # Pinia store for in-progress receiving transactions
│   └── cartStore.ts                     # (existing) Extended to create SALE movements on finalization
│
├── db/
│   ├── schema/
│   │   ├── inventory.sql                # stock_movements, stock_balances, inventory_locations, receiving_transactions, transfer_transactions
│   │   └── migrations/
│   │       └── 008_add_stock_movements.sql
│   └── repositories/
│       ├── StockMovementRepository.ts   # Movement CRUD (append-only, no delete)
│       ├── StockBalanceRepository.ts    # Balance queries and updates
│       ├── InventoryLocationRepository.ts # Location CRUD
│       ├── ReceivingTransactionRepository.ts # Receiving CRUD
│       └── TransferTransactionRepository.ts # Transfer CRUD
│
├── views/
│   ├── inventory/
│   │   ├── StockMovementsView.vue       # Movement history screen (search, filter, export)
│   │   ├── ReceiveStockView.vue         # Receive stock screen (create receiving)
│   │   ├── StockAdjustmentsView.vue     # Stock adjustment screen (requires permission)
│   │   ├── StockTransfersView.vue       # Transfer between locations screen
│   │   ├── InventoryLocationsView.vue   # Manage locations (FLOOR, BACKROOM, WAREHOUSE)
│   │   ├── VarianceReportView.vue       # Variance analysis and reconciliation
│   │   └── ShrinkageReportView.vue      # Shrinkage summary and details
│   └── register/
│       └── RegisterView.vue             # (existing) Enhanced to create SALE movements on finalization
│
├── utils/
│   ├── stockCalculations.ts            # Pure functions: calculate expected stock, variance
│   ├── movementValidation.ts           # Validate movement data (qty != 0, reason required for ADJUST)
│   ├── csvExporter.ts                   # Export movement history to CSV
│   └── dateHelpers.ts                   # ISO8601 date formatting
│
└── types/
    ├── inventory.ts                     # StockMovement, StockBalance, InventoryLocation interfaces
    ├── receiving.ts                     # ReceivingTransaction, ReceivingLine interfaces
    ├── transfer.ts                      # TransferTransaction, TransferLine interfaces
    └── enums.ts                         # MovementType, ReasonCode, LocationKind enums

tests/
├── unit/
│   ├── composables/
│   │   ├── useStockMovements.spec.ts    # Test movement creation, history queries
│   │   ├── useStockBalance.spec.ts      # Test balance queries, availability checks
│   │   └── useStockReconciliation.spec.ts # Test reconciliation logic
│   ├── use-cases/
│   │   ├── CreateStockMovement.spec.ts  # Test movement + balance update atomicity
│   │   ├── CreateReceivingTransaction.spec.ts # Test receiving workflow
│   │   ├── CreateStockAdjustment.spec.ts # Test adjustment with supervisor approval
│   │   └── CreateStockTransfer.spec.ts  # Test paired TRANSFER_OUT/TRANSFER_IN
│   └── utils/
│       └── stockCalculations.spec.ts    # Test variance, shrinkage calculations
│
└── e2e/
    ├── stock-receiving.spec.ts          # E2E receiving workflow (scan products, enter costs, post)
    ├── stock-adjustments.spec.ts        # E2E adjustment workflow (select product, enter qty, reason)
    ├── stock-transfers.spec.ts          # E2E transfer workflow (source → destination)
    ├── sale-stock-decrement.spec.ts     # E2E sale creates SALE movements
    ├── return-stock-increment.spec.ts   # E2E return creates RETURN movements
    └── stock-reconciliation.spec.ts     # E2E reconciliation and variance reporting
```

**Structure Decision**: Vue 3 SPA with layered architecture (UI → Composables → Use-Cases → Repositories → Database). Stock movements are a core bounded context within the Inventory module. Reusable DataTable component used for all list views (movement history, variance reports, shrinkage reports). All operations use SQLite transactions to ensure atomic movement creation + balance updates. Movements are append-only (no delete); corrections via compensating ADJUST movements.

## Complexity Tracking

> No constitution violations. This section is not applicable.

---

## Phase 0: Research

**Output**: `research.md`

### Research Tasks

1. **SQLite Transaction Patterns for Stock Movements**
   - Research BEGIN TRANSACTION / COMMIT / ROLLBACK patterns
   - Study atomic operations: insert movement + update balance in single transaction
   - Investigate rollback handling for failed sales (ensure movements not created)
   - Research transaction isolation levels (SQLite default: SERIALIZABLE)

2. **Concurrency and Race Conditions**
   - Research concurrent sale scenarios (two cashiers sell last unit)
   - Study optimistic locking vs pessimistic locking (SQLite row-level locking)
   - Investigate stock balance drift prevention (atomic increment/decrement)
   - Research reconciliation strategies (periodic recalculation from movements)

3. **Denormalized Stock Balance Optimization**
   - Research denormalization patterns (stock_balances as materialized view)
   - Study balance update strategies (trigger-based vs application-managed)
   - Investigate query performance: balance table vs SUM(movements) query
   - Research drift detection (periodic SUM(movements) = stock_balance validation)

4. **Movement History Querying and Indexing**
   - Research compound indexes for movement queries (product_id + created_at)
   - Study filtering patterns (date range, movement type, location)
   - Investigate pagination strategies for large movement history (10,000+ records)
   - Research SQLite EXPLAIN QUERY PLAN for optimization

5. **Supervisor Approval Workflow**
   - Research inline approval patterns (modal dialog with context)
   - Study approval timeout mechanisms (auto-reject after N seconds)
   - Investigate dual-user audit logging (requestor + approver user_id)
   - Research approval threshold configuration (percentage vs absolute quantity)

**Research Deliverables**:
- Transaction pattern: BEGIN → INSERT movement → UPDATE balance → COMMIT (with ROLLBACK on error)
- Concurrency strategy: Allow negative stock, flag in reports (no locking, avoid deadlocks)
- Denormalization approach: Application-managed stock_balances with reconciliation function
- Index strategy: Compound indexes on (product_id, created_at), (reference_type, reference_id), (location_id, product_id)
- Supervisor approval: Modal dialog with configurable threshold (default: 10% or 50 units)

---

## Phase 1: Design & Contracts

**Prerequisites**: `research.md` complete

### Data Model (`data-model.md`)

**Entities** (from spec Key Entities section):

1. **inventory_locations**
   ```sql
   CREATE TABLE inventory_locations (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     name TEXT NOT NULL,
     kind TEXT NOT NULL,                -- FLOOR, BACKROOM, WAREHOUSE
     is_active INTEGER NOT NULL DEFAULT 1,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     UNIQUE(store_id, name)
   );
   CREATE INDEX idx_inventory_locations_store ON inventory_locations(store_id, is_active);

   -- Seed default location "MAIN" for stores without multi-location tracking
   INSERT INTO inventory_locations (id, store_id, name, kind, created_at, updated_at)
   SELECT 'MAIN-' || id, id, 'MAIN', 'FLOOR', datetime('now'), datetime('now')
   FROM stores;
   ```

2. **stock_movements**
   ```sql
   CREATE TABLE stock_movements (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     product_id TEXT NOT NULL REFERENCES products(id),
     location_id TEXT NOT NULL REFERENCES inventory_locations(id),
     movement_type TEXT NOT NULL,        -- SALE, RETURN, RECEIVE, TRANSFER_OUT, TRANSFER_IN, ADJUST
     quantity REAL NOT NULL,             -- Signed: negative for decrements, positive for increments
     unit_cost INTEGER,  -- centavos
     reference_type TEXT,                -- SALE_ID, RETURN_ID, PO_ID, TRANSFER_ID, MANUAL_RECEIVE, NO_RECEIPT_RETURN
     reference_id TEXT,                  -- Link to originating transaction
     reason_code TEXT,                   -- Required for ADJUST: Damage, Theft, Expired, Recount Variance, Found Stock, Other
     notes TEXT,                         -- Optional details
     created_by_user_id TEXT NOT NULL REFERENCES users(id),
     created_at TEXT NOT NULL,
     CHECK (quantity != 0),              -- Prevent zero-quantity movements
     CHECK (movement_type IN ('SALE', 'RETURN', 'RECEIVE', 'TRANSFER_OUT', 'TRANSFER_IN', 'ADJUST'))
   );
   CREATE INDEX idx_stock_movements_product ON stock_movements(product_id, created_at DESC);
   CREATE INDEX idx_stock_movements_location ON stock_movements(location_id, created_at DESC);
   CREATE INDEX idx_stock_movements_reference ON stock_movements(reference_type, reference_id);
   CREATE INDEX idx_stock_movements_type ON stock_movements(movement_type, created_at DESC);
   CREATE INDEX idx_stock_movements_created_at ON stock_movements(created_at DESC);
   ```

3. **stock_balances**
   ```sql
   CREATE TABLE stock_balances (
     store_id TEXT NOT NULL REFERENCES stores(id),
     product_id TEXT NOT NULL REFERENCES products(id),
     location_id TEXT NOT NULL REFERENCES inventory_locations(id),
     quantity REAL NOT NULL DEFAULT 0,
     updated_at TEXT NOT NULL,
     PRIMARY KEY(store_id, product_id, location_id)
   );
   CREATE INDEX idx_stock_balances_product ON stock_balances(product_id);
   CREATE INDEX idx_stock_balances_location ON stock_balances(location_id);
   CREATE INDEX idx_stock_balances_negative ON stock_balances(quantity) WHERE quantity < 0;
   ```

4. **receiving_transactions**
   ```sql
   CREATE TABLE receiving_transactions (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     location_id TEXT NOT NULL REFERENCES inventory_locations(id),
     po_id TEXT,                         -- Optional: link to purchase order
     posted_by_user_id TEXT NOT NULL REFERENCES users(id),
     posted_at TEXT NOT NULL,
     notes TEXT,
     created_at TEXT NOT NULL
   );
   CREATE INDEX idx_receiving_transactions_store ON receiving_transactions(store_id, posted_at DESC);
   ```

5. **receiving_lines**
   ```sql
   CREATE TABLE receiving_lines (
     id TEXT PRIMARY KEY,
     receiving_id TEXT NOT NULL REFERENCES receiving_transactions(id),
     product_id TEXT NOT NULL REFERENCES products(id),
     quantity REAL NOT NULL,
     unit_cost INTEGER NOT NULL,  -- centavos
     created_at TEXT NOT NULL,
     CHECK (quantity > 0)
   );
   CREATE INDEX idx_receiving_lines_receiving ON receiving_lines(receiving_id);
   ```

6. **transfer_transactions**
   ```sql
   CREATE TABLE transfer_transactions (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     source_location_id TEXT NOT NULL REFERENCES inventory_locations(id),
     destination_location_id TEXT NOT NULL REFERENCES inventory_locations(id),
     posted_by_user_id TEXT NOT NULL REFERENCES users(id),
     posted_at TEXT NOT NULL,
     notes TEXT,
     created_at TEXT NOT NULL,
     CHECK (source_location_id != destination_location_id)
   );
   CREATE INDEX idx_transfer_transactions_store ON transfer_transactions(store_id, posted_at DESC);
   ```

7. **transfer_lines**
   ```sql
   CREATE TABLE transfer_lines (
     id TEXT PRIMARY KEY,
     transfer_id TEXT NOT NULL REFERENCES transfer_transactions(id),
     product_id TEXT NOT NULL REFERENCES products(id),
     quantity REAL NOT NULL,
     created_at TEXT NOT NULL,
     CHECK (quantity > 0)
   );
   CREATE INDEX idx_transfer_lines_transfer ON transfer_lines(transfer_id);
   ```

8. **sale_lines** (extend existing)
   ```sql
   -- Add column to track stock movement link
   ALTER TABLE sale_lines ADD COLUMN stock_movement_id TEXT REFERENCES stock_movements(id);
   ```

9. **audit_ledger** (extend existing)
   ```sql
   -- Add event types: STOCK_RECEIVE, STOCK_ADJUST, STOCK_TRANSFER, STOCK_RECONCILE
   ```

**Validation Rules** (from FR requirements):
- Stock movements: quantity != 0, movement_type required, reference_type + reference_id for traceability
- Receiving: quantity > 0, unit_cost required, product_id must exist
- Adjustments: reason_code required, large adjustments (> 10% or > 50 units) require supervisor approval
- Transfers: source != destination, source must have sufficient stock (warning if negative)
- Stock balances: updated_at auto-updated on each balance change

**State Transitions**:
- Stock movements: created → immutable (append-only, no updates or deletes)
- Receiving transactions: draft (in-memory) → posted (creates movements atomically)
- Transfer transactions: draft (in-memory) → posted (creates paired movements atomically)
- Stock balances: updated atomically with each movement (increment/decrement)

### API Contracts (`contracts/`)

**Composables Interface** (`composables.ts`):

```typescript
// composables/useStockMovements.ts
interface StockMovementFilters {
  productId?: string
  locationId?: string
  movementType?: MovementType
  dateFrom?: Date
  dateTo?: Date
  referenceType?: string
  referenceId?: string
}

export function useStockMovements() {
  const movements: Ref<StockMovement[]>
  const isLoading: Ref<boolean>

  const fetchMovements: (filters: StockMovementFilters) => Promise<void>
  const createMovement: (data: CreateStockMovementInput) => Promise<StockMovement>
  const exportToCSV: (filters: StockMovementFilters) => Promise<void>

  return { movements, isLoading, fetchMovements, createMovement, exportToCSV }
}

// composables/useStockBalance.ts
interface StockBalanceQuery {
  productId: string
  locationId?: string  // Omit to get total across all locations
}

interface StockBalanceResult {
  productId: string
  productName: string
  locationBalances: Array<{ locationId: string; locationName: string; quantity: number }>
  totalQuantity: number
  isNegative: boolean
}

export function useStockBalance() {
  const getBalance: (query: StockBalanceQuery) => Promise<StockBalanceResult>
  const checkAvailability: (productId: string, requiredQty: number, locationId?: string) => Promise<{ available: boolean; currentStock: number }>
  const reconcileBalance: (productId: string, locationId: string) => Promise<{ oldBalance: number; newBalance: number; drift: number }>

  return { getBalance, checkAvailability, reconcileBalance }
}

// composables/useReceiving.ts
interface ReceivingLineItem {
  productId: string
  quantity: number
  unitCost: number
}

interface CreateReceivingInput {
  locationId: string
  poId?: string
  lines: ReceivingLineItem[]
  notes?: string
}

export function useReceiving() {
  const currentReceiving: Ref<CreateReceivingInput | null>
  const isPosting: Ref<boolean>

  const addLine: (line: ReceivingLineItem) => void
  const removeLine: (productId: string) => void
  const postReceiving: () => Promise<{ receivingId: string; movementIds: string[] }>
  const clearReceiving: () => void

  return { currentReceiving, isPosting, addLine, removeLine, postReceiving, clearReceiving }
}

// composables/useStockAdjustment.ts
interface CreateAdjustmentInput {
  productId: string
  locationId: string
  quantity: number  // Signed: negative for shrinkage, positive for found stock
  reasonCode: ReasonCode
  notes?: string
}

export function useStockAdjustment() {
  const createAdjustment: (data: CreateAdjustmentInput) => Promise<{ movementId: string; requiresApproval: boolean }>
  const requestApproval: (adjustmentData: CreateAdjustmentInput) => Promise<{ approved: boolean; supervisorId?: string }>

  return { createAdjustment, requestApproval }
}

// composables/useStockTransfer.ts
interface TransferLineItem {
  productId: string
  quantity: number
}

interface CreateTransferInput {
  sourceLocationId: string
  destinationLocationId: string
  lines: TransferLineItem[]
  notes?: string
}

export function useStockTransfer() {
  const currentTransfer: Ref<CreateTransferInput | null>
  const isPosting: Ref<boolean>

  const addLine: (line: TransferLineItem) => void
  const removeLine: (productId: string) => void
  const validateTransfer: () => Promise<{ valid: boolean; errors: string[] }>
  const postTransfer: () => Promise<{ transferId: string; movementIds: string[] }>
  const clearTransfer: () => void

  return { currentTransfer, isPosting, addLine, removeLine, validateTransfer, postTransfer, clearTransfer }
}

// composables/useStockReconciliation.ts
interface ReconciliationResult {
  productId: string
  locationId: string
  expectedBalance: number  // SUM(stock_movements.quantity)
  currentBalance: number   // stock_balances.quantity
  drift: number            // difference
  reconciled: boolean
}

export function useStockReconciliation() {
  const reconcileAll: (storeId: string) => Promise<ReconciliationResult[]>
  const reconcileProduct: (productId: string, locationId: string) => Promise<ReconciliationResult>

  return { reconcileAll, reconcileProduct }
}
```

**Use-Case Signatures** (`use-cases.ts`):

```typescript
// use-cases/inventory/CreateStockMovement.ts
interface CreateStockMovementInput {
  storeId: string
  productId: string
  locationId: string
  movementType: MovementType
  quantity: number  // Signed
  unitCost?: number
  referenceType?: string
  referenceId?: string
  reasonCode?: string
  notes?: string
  userId: string
}

export class CreateStockMovement {
  async execute(input: CreateStockMovementInput): Promise<{ movement: StockMovement; newBalance: number }>
}

// use-cases/inventory/CreateBulkMovements.ts
interface BulkMovementItem {
  productId: string
  quantity: number
  unitCost?: number
}

interface CreateBulkMovementsInput {
  storeId: string
  locationId: string
  movementType: MovementType
  items: BulkMovementItem[]
  referenceType: string
  referenceId: string
  userId: string
}

export class CreateBulkMovements {
  async execute(input: CreateBulkMovementsInput): Promise<{ movements: StockMovement[]; balances: Map<string, number> }>
}

// use-cases/inventory/CreateReceivingTransaction.ts
interface ReceivingLine {
  productId: string
  quantity: number
  unitCost: number
}

interface CreateReceivingTransactionInput {
  storeId: string
  locationId: string
  poId?: string
  lines: ReceivingLine[]
  notes?: string
  userId: string
}

export class CreateReceivingTransaction {
  async execute(input: CreateReceivingTransactionInput): Promise<{ receivingId: string; movementIds: string[] }>
}

// use-cases/inventory/CreateStockAdjustment.ts
interface CreateStockAdjustmentInput {
  storeId: string
  productId: string
  locationId: string
  quantity: number  // Signed
  reasonCode: ReasonCode
  notes?: string
  userId: string
  supervisorUserId?: string  // Required for large adjustments
}

export class CreateStockAdjustment {
  async execute(input: CreateStockAdjustmentInput): Promise<{ movementId: string; requiresApproval: boolean }>
}

// use-cases/inventory/CreateStockTransfer.ts
interface TransferLine {
  productId: string
  quantity: number
}

interface CreateStockTransferInput {
  storeId: string
  sourceLocationId: string
  destinationLocationId: string
  lines: TransferLine[]
  notes?: string
  userId: string
}

export class CreateStockTransfer {
  async execute(input: CreateStockTransferInput): Promise<{ transferId: string; outMovementIds: string[]; inMovementIds: string[] }>
}

// use-cases/inventory/ReconcileStockBalance.ts
interface ReconcileStockBalanceInput {
  storeId: string
  productId: string
  locationId: string
}

interface ReconcileStockBalanceOutput {
  productId: string
  locationId: string
  oldBalance: number
  newBalance: number  // Recalculated from SUM(movements)
  drift: number
  reconciled: boolean
}

export class ReconcileStockBalance {
  async execute(input: ReconcileStockBalanceInput): Promise<ReconcileStockBalanceOutput>
}

// use-cases/inventory/GenerateVarianceReport.ts
interface GenerateVarianceReportInput {
  storeId: string
  dateFrom: Date
  dateTo: Date
  productIds?: string[]
  locationId?: string
}

interface VarianceReportItem {
  productId: string
  productName: string
  locationId: string
  locationName: string
  expectedStock: number
  actualStock: number
  variance: number
  variancePercentage: number
}

export class GenerateVarianceReport {
  async execute(input: GenerateVarianceReportInput): Promise<VarianceReportItem[]>
}

// use-cases/inventory/GenerateShrinkageReport.ts
interface GenerateShrinkageReportInput {
  storeId: string
  dateFrom: Date
  dateTo: Date
  reasonCodes?: string[]
}

interface ShrinkageReportItem {
  reasonCode: string
  totalQuantity: number
  totalCost: number
  movementCount: number
  topProducts: Array<{ productId: string; productName: string; quantity: number; estimatedCost: number }>
}

export class GenerateShrinkageReport {
  async execute(input: GenerateShrinkageReportInput): Promise<ShrinkageReportItem[]>
}

// use-cases/inventory/ValidateStockAvailability.ts
interface ValidateStockAvailabilityInput {
  productId: string
  requiredQuantity: number
  locationId?: string
}

interface ValidateStockAvailabilityOutput {
  available: boolean
  currentStock: number
  deficit: number  // 0 if available, negative number if insufficient
}

export class ValidateStockAvailability {
  async execute(input: ValidateStockAvailabilityInput): Promise<ValidateStockAvailabilityOutput>
}
```

**TypeScript Enums and Interfaces**:

```typescript
// types/inventory.ts
export enum MovementType {
  SALE = 'SALE',
  RETURN = 'RETURN',
  RECEIVE = 'RECEIVE',
  TRANSFER_OUT = 'TRANSFER_OUT',
  TRANSFER_IN = 'TRANSFER_IN',
  ADJUST = 'ADJUST'
}

export enum ReasonCode {
  DAMAGE = 'Damage',
  THEFT = 'Theft',
  EXPIRED = 'Expired',
  RECOUNT_VARIANCE = 'Recount Variance',
  FOUND_STOCK = 'Found Stock',
  OTHER = 'Other'
}

export enum LocationKind {
  FLOOR = 'FLOOR',
  BACKROOM = 'BACKROOM',
  WAREHOUSE = 'WAREHOUSE'
}

export interface StockMovement {
  id: string
  storeId: string
  productId: string
  locationId: string
  movementType: MovementType
  quantity: number
  unitCost?: number
  referenceType?: string
  referenceId?: string
  reasonCode?: string
  notes?: string
  createdByUserId: string
  createdAt: string
}

export interface StockBalance {
  storeId: string
  productId: string
  locationId: string
  quantity: number
  updatedAt: string
}

export interface InventoryLocation {
  id: string
  storeId: string
  name: string
  kind: LocationKind
  isActive: boolean
  createdAt: string
  updatedAt: string
}
```

### Quickstart Guide (`quickstart.md`)

**Developer Setup**:

1. Database migration: Run `008_add_stock_movements.sql`
2. Seed data: Run seed script to create default inventory location "MAIN" for each store
3. Create test data:
   - Products: 10 sample products with barcodes
   - Initial stock: Receive 100 units for each product into MAIN location
   - Locations: Create "FLOOR", "BACKROOM" locations for testing transfers
4. Run tests: `npm run test:unit -- --grep "inventory"`
5. Start dev server: `npm run dev`
6. Navigate to `/inventory/movements` to view movement history

**Testing**:
- Unit tests: `npm run test:unit -- src/use-cases/inventory`
- E2E tests: `npm run test:e2e -- tests/e2e/stock-receiving.spec.ts`

**Key Workflows**:
1. **Receiving**: Navigate to `/inventory/receive` → Scan products → Enter qty + cost → Post receiving → Verify movements created
2. **Sale Decrement**: Create sale in register → Add products → Finalize payment → Verify SALE movements created automatically
3. **Adjustment**: Navigate to `/inventory/adjustments` → Select product → Enter qty + reason → Submit (supervisor approval if large)
4. **Transfer**: Navigate to `/inventory/transfers` → Select source/dest locations → Add products → Post transfer → Verify paired movements
5. **Reconciliation**: Navigate to `/inventory/variance` → Select product → Run reconciliation → View drift and corrected balance

---

## Phase 2: Tasks (Not Created by /plan)

Phase 2 tasks will be generated by the `/tasks` command based on user stories in `spec.md`. This phase is **NOT** part of the `/plan` command output.

Expected task categories:
- P1: Automatic stock decrement on sale
- P2: Automatic stock increment on return
- P3: Manual stock receiving
- P4: Stock adjustments for damage, shrinkage, recount
- P5: Stock transfers between locations
- Cross-cutting: Reusable DataTable component, movement history view, variance reporting
- Testing: Unit tests, E2E tests for each priority

---

## Implementation Notes

### Transaction Pattern for Atomic Operations

All stock movements MUST be created within database transactions to ensure atomic movement + balance update:

```typescript
// Pseudocode for atomic stock movement
async function createStockMovementAtomic(data: CreateStockMovementInput) {
  const db = await getDatabase()

  return db.transaction(() => {
    // 1. Insert stock movement record
    const movement = db.insert('stock_movements', {
      id: generateId(),
      store_id: data.storeId,
      product_id: data.productId,
      location_id: data.locationId,
      movement_type: data.movementType,
      quantity: data.quantity,  // Signed
      unit_cost: data.unitCost,
      reference_type: data.referenceType,
      reference_id: data.referenceId,
      reason_code: data.reasonCode,
      notes: data.notes,
      created_by_user_id: data.userId,
      created_at: new Date().toISOString()
    })

    // 2. Update stock balance atomically (INSERT or UPDATE)
    const balance = db.query(`
      INSERT INTO stock_balances (store_id, product_id, location_id, quantity, updated_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(store_id, product_id, location_id)
      DO UPDATE SET
        quantity = quantity + ?,
        updated_at = ?
    `, [
      data.storeId, data.productId, data.locationId, data.quantity, new Date().toISOString(),
      data.quantity, new Date().toISOString()
    ])

    // 3. Return movement and new balance
    const newBalance = db.queryOne(`
      SELECT quantity FROM stock_balances
      WHERE store_id = ? AND product_id = ? AND location_id = ?
    `, [data.storeId, data.productId, data.locationId])

    return { movement, newBalance: newBalance.quantity }
  })
  // If any step fails, entire transaction rolls back
}
```

### Sale Finalization Hook

Sales register MUST create stock movements when sale status changes from DRAFT to PAID:

```typescript
// In cartStore.ts or PerformSale use-case
async function finalizeSale(saleId: string) {
  const db = await getDatabase()

  return db.transaction(() => {
    // 1. Update sale status
    db.update('sales', { id: saleId }, { status: 'PAID', completed_at: new Date().toISOString() })

    // 2. Get sale lines
    const lines = db.query('SELECT * FROM sale_lines WHERE sale_id = ?', [saleId])

    // 3. Create SALE stock movements for each line
    for (const line of lines) {
      const movement = createStockMovement({
        storeId: sale.storeId,
        productId: line.productId,
        locationId: sale.locationId || 'MAIN',
        movementType: MovementType.SALE,
        quantity: -line.quantity,  // Negative for decrement
        referenceType: 'SALE_ID',
        referenceId: saleId,
        userId: sale.cashierUserId
      })

      // Link movement to sale line
      db.update('sale_lines', { id: line.id }, { stock_movement_id: movement.id })
    }

    // 4. Create invoice, process payments, etc.
    // ...
  })
}
```

### Return Processing Hook

Return processing MUST create stock movements with positive quantities:

```typescript
// In ProcessReturn use-case
async function processReturn(returnData: ProcessReturnInput) {
  const db = await getDatabase()

  return db.transaction(() => {
    // 1. Create return sale record
    const returnSale = db.insert('sales', {
      id: generateId(),
      store_id: returnData.storeId,
      status: 'PAID',
      sale_type: 'RETURN',
      // ... other fields
    })

    // 2. Create return lines and RETURN movements
    for (const item of returnData.items) {
      db.insert('sale_lines', {
        sale_id: returnSale.id,
        product_id: item.productId,
        quantity: item.quantity,
        // ...
      })

      createStockMovement({
        storeId: returnData.storeId,
        productId: item.productId,
        locationId: returnData.locationId || 'MAIN',
        movementType: MovementType.RETURN,
        quantity: item.quantity,  // Positive for increment
        referenceType: 'SALE_ID',
        referenceId: returnData.originalSaleId || returnSale.id,
        userId: returnData.userId
      })
    }

    // 3. Process refund payment
    // ...
  })
}
```

### Negative Stock Handling

System allows negative stock balances but displays warnings:

```vue
<!-- NegativeStockWarning.vue -->
<template>
  <Alert v-if="balance < 0" variant="destructive">
    <AlertCircle class="h-4 w-4" />
    <AlertTitle>Negative Stock</AlertTitle>
    <AlertDescription>
      Product "{{ productName }}" has negative stock: {{ balance }} units.
      This may indicate a stock discrepancy or pending receiving.
    </AlertDescription>
  </Alert>
</template>
```

Configuration option (in `store_settings` table):
- `allow_negative_stock`: true (default) | false
- If false, sales/adjustments/transfers that would create negative stock are blocked with error

### Supervisor Approval for Large Adjustments

Large adjustments require supervisor approval:

```typescript
// In useStockAdjustment.ts
async function createAdjustment(data: CreateAdjustmentInput) {
  // 1. Check if adjustment is large
  const currentBalance = await getStockBalance(data.productId, data.locationId)
  const isLarge =
    Math.abs(data.quantity) > 50 ||
    Math.abs(data.quantity / currentBalance.quantity) > 0.1

  if (isLarge) {
    // 2. Request supervisor approval
    const approval = await requestSupervisorApproval({
      action: 'STOCK_ADJUSTMENT',
      requiredPermission: 'inventory:adjust',
      requestorUserId: currentUser.value.id,
      contextData: {
        productId: data.productId,
        currentStock: currentBalance.quantity,
        adjustmentQty: data.quantity,
        reasonCode: data.reasonCode
      }
    })

    if (!approval.approved) {
      throw new Error('Supervisor approval denied')
    }

    // 3. Create movement with supervisor user ID
    return createStockMovement({
      ...data,
      supervisorUserId: approval.supervisorUserId
    })
  } else {
    // Small adjustment, no approval needed
    return createStockMovement(data)
  }
}
```

### Reusable DataTable Component

Create reusable DataTable component based on Tanstack Table (Vue) + shadcn-vue styling:

```vue
<!-- components/ui/data-table/DataTable.vue -->
<template>
  <div class="space-y-4">
    <DataTableToolbar
      v-if="showToolbar"
      :table="table"
      :filters="filters"
      @filter-change="handleFilterChange"
    />

    <div class="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow v-for="headerGroup in table.getHeaderGroups()" :key="headerGroup.id">
            <TableHead v-for="header in headerGroup.headers" :key="header.id">
              <div
                v-if="!header.isPlaceholder"
                :class="{ 'cursor-pointer': header.column.getCanSort() }"
                @click="header.column.getToggleSortingHandler()"
              >
                {{ header.column.columnDef.header }}
                <ArrowUp v-if="header.column.getIsSorted() === 'asc'" class="ml-2 h-4 w-4" />
                <ArrowDown v-if="header.column.getIsSorted() === 'desc'" class="ml-2 h-4 w-4" />
              </div>
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          <template v-if="table.getRowModel().rows?.length">
            <TableRow v-for="row in table.getRowModel().rows" :key="row.id">
              <TableCell v-for="cell in row.getVisibleCells()" :key="cell.id">
                <FlexRender :render="cell.column.columnDef.cell" :props="cell.getContext()" />
              </TableCell>
            </TableRow>
          </template>
          <TableRow v-else>
            <TableCell :colspan="columns.length" class="h-24 text-center">
              No results.
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <DataTablePagination :table="table" />
  </div>
</template>

<script setup lang="ts">
import { useVueTable, getCoreRowModel, getPaginationRowModel, getSortedRowModel, getFilteredRowModel } from '@tanstack/vue-table'
// ... table logic
</script>
```

Usage for stock movement history:

```vue
<!-- StockMovementHistory.vue -->
<template>
  <DataTable
    :columns="movementColumns"
    :data="movements"
    :filters="movementFilters"
    show-toolbar
  />
</template>

<script setup lang="ts">
const movementColumns = [
  { accessorKey: 'created_at', header: 'Date', cell: (info) => formatDate(info.getValue()) },
  { accessorKey: 'movement_type', header: 'Type', cell: (info) => formatMovementType(info.getValue()) },
  { accessorKey: 'product_name', header: 'Product' },
  { accessorKey: 'quantity', header: 'Qty', cell: (info) => formatQuantity(info.getValue()) },
  { accessorKey: 'reference_type', header: 'Reference' },
  { accessorKey: 'created_by_user_name', header: 'User' }
]

const movementFilters = [
  { key: 'movement_type', label: 'Type', options: ['SALE', 'RETURN', 'RECEIVE', 'ADJUST'] },
  { key: 'date_range', label: 'Date Range', type: 'date-range' }
]
</script>
```

### Reconciliation Function

Periodic reconciliation to detect and fix balance drift:

```typescript
// use-cases/inventory/ReconcileStockBalance.ts
export class ReconcileStockBalance {
  async execute(input: ReconcileStockBalanceInput): Promise<ReconcileStockBalanceOutput> {
    const db = await getDatabase()

    // 1. Get current balance from stock_balances
    const currentBalance = await db.queryOne(`
      SELECT quantity FROM stock_balances
      WHERE store_id = ? AND product_id = ? AND location_id = ?
    `, [input.storeId, input.productId, input.locationId])

    // 2. Calculate expected balance from stock_movements
    const expectedBalance = await db.queryOne(`
      SELECT COALESCE(SUM(quantity), 0) as total
      FROM stock_movements
      WHERE store_id = ? AND product_id = ? AND location_id = ?
    `, [input.storeId, input.productId, input.locationId])

    const drift = currentBalance.quantity - expectedBalance.total

    // 3. If drift detected, update balance to match movements
    if (drift !== 0) {
      await db.update('stock_balances',
        { store_id: input.storeId, product_id: input.productId, location_id: input.locationId },
        { quantity: expectedBalance.total, updated_at: new Date().toISOString() }
      )

      // 4. Log reconciliation to audit ledger
      await createAuditLog({
        event_type: 'STOCK_RECONCILE',
        user_id: 'SYSTEM',
        details: {
          productId: input.productId,
          locationId: input.locationId,
          oldBalance: currentBalance.quantity,
          newBalance: expectedBalance.total,
          drift
        }
      })
    }

    return {
      productId: input.productId,
      locationId: input.locationId,
      oldBalance: currentBalance.quantity,
      newBalance: expectedBalance.total,
      drift,
      reconciled: drift !== 0
    }
  }
}
```

### Performance Optimizations

- **Indexes**: Compound indexes on frequently queried columns
  - `(product_id, created_at DESC)` for movement history by product
  - `(reference_type, reference_id)` for linking movements to transactions
  - `(movement_type, created_at DESC)` for filtering by type
  - `(quantity)` partial index WHERE quantity < 0 for negative stock reports

- **Denormalized Balances**: `stock_balances` table provides O(1) stock lookups vs O(n) SUM query
  - Trade-off: Small risk of drift, mitigated by reconciliation function

- **Batch Operations**: Receiving and transfers create multiple movements in single transaction
  - Use prepared statements for batch inserts (better-sqlite3 supports)

- **Query Optimization**: Use `EXPLAIN QUERY PLAN` to verify index usage
  - Example: `EXPLAIN QUERY PLAN SELECT * FROM stock_movements WHERE product_id = ? AND created_at > ?`

---

## Deployment Checklist

- [ ] Database migration 008 applied to production database
- [ ] Default inventory location "MAIN" created for all existing stores
- [ ] Stock movement creation tested with sales (verify SALE movements)
- [ ] Stock movement creation tested with returns (verify RETURN movements)
- [ ] Receiving workflow tested (create receiving → verify RECEIVE movements + balance updates)
- [ ] Adjustment workflow tested (create adjustment → verify supervisor approval for large adjustments → verify ADJUST movements)
- [ ] Transfer workflow tested (create transfer → verify paired TRANSFER_OUT/TRANSFER_IN movements)
- [ ] Negative stock warnings tested (verify display when balance < 0)
- [ ] Reconciliation function tested (verify drift detection and correction)
- [ ] Variance report tested (verify calculation accuracy)
- [ ] Shrinkage report tested (verify ADJUST movement aggregation)
- [ ] Movement history export tested (verify CSV format and data completeness)
- [ ] Permission checks verified (inventory:receive, inventory:adjust, inventory:transfer)
- [ ] Audit logging verified (all manual operations logged with user_id)
- [ ] Offline functionality verified (all operations work without network)
- [ ] Transaction rollback tested (verify movements not created if sale/return fails)

---

## References

- **Spec**: [spec.md](./spec.md) - Feature requirements and user stories
- **Constitution**: `.specify/memory/constitution.md` - Core principles (Offline-First, Data Integrity, Auditability)
- **Architecture**: `.docs/02-architecture.md` - Inventory module, bounded contexts
- **Data Model**: `.docs/03-data-model.md` - Section 3.3 (Inventory: inventory_locations, stock_movements, stock_balances), Section 5.5 (DDL)
- **Workflows**: `.docs/05-workflows.md` - Section 1.2 (Sale finalization creates movements), Section 3 (Return workflow), Section 7 (Receiving), Section 8 (Stock transfer)
- **BIR Compliance**: `.docs/06-bir-compliance-ph.md` - Inventory audit trail requirements
- **Security & Audit**: `.docs/08-security-and-audit.md` - Append-only records, audit logging
- **Testing Standards**: `.docs/12-testing-and-quality.md` - Testing requirements