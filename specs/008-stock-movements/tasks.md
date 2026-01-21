# Tasks: Stock Movements & Tracking

**Input**: Design documents from `/specs/008-stock-movements/`
**Prerequisites**: plan.md (required), spec.md (required for user stories)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4, US5)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create inventory module directory structure at `src/use-cases/inventory/`, `src/components/inventory/`, `src/composables/`, `src/stores/`
- [ ] T002 [P] Configure inventory routes in `src/router/routes/inventory.ts`
- [ ] T003 [P] Add inventory navigation menu item in main navigation component

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Create inventory database schema migration at `src/db/schema/migrations/008_add_inventory_tables.sql` with stock_movements, stock_balances, inventory_locations tables
- [ ] T005 [P] Create TypeScript interfaces for StockMovement, StockBalance, InventoryLocation in `src/types/inventory.ts`
- [ ] T006 [P] Create movement type enum in `src/types/inventory.ts` (RECEIVE, SALE, RETURN, ADJUST, TRANSFER, COUNT)
- [ ] T007 Create StockMovementRepository in `src/db/repositories/StockMovementRepository.ts` with create and query operations
- [ ] T008 [P] Create StockBalanceRepository in `src/db/repositories/StockBalanceRepository.ts` with update and query operations
- [ ] T009 [P] Create InventoryLocationRepository in `src/db/repositories/InventoryLocationRepository.ts` with CRUD operations
- [ ] T010 Create stock balance updater utility in `src/utils/stockBalanceUpdater.ts` with updateBalance() using INSERT ON CONFLICT pattern
- [ ] T011 [P] Create movement ID generator utility in `src/utils/movementIdGenerator.ts` with format MOV-{type}-{timestamp}
- [ ] T012 Seed default inventory locations: MAIN_FLOOR, STOCKROOM, DEFECTIVE, RETURNS with is_sellable flags
- [ ] T013 [P] Create stock validation rules in `src/utils/stockValidator.ts` (quantity > 0, unit_cost >= 0, etc.)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Receive Stock from Supplier (Priority: P1) 🎯 MVP

**Goal**: Enable receiving clerks to log incoming stock shipments with quantities and unit costs for accurate inventory tracking

**Independent Test**: Create receiving transaction for Product A (qty 50, unit cost ₱100), verify stock movement created and stock balance increased

### Implementation for User Story 1

- [ ] T014 [P] [US1] Create ReceiveStock use-case in `src/use-cases/inventory/ReceiveStock.ts` with movement creation and stock balance update
- [ ] T015 [P] [US1] Create ValidateStockReceiving use-case in `src/use-cases/inventory/ValidateStockReceiving.ts` checking quantity and cost validity
- [ ] T016 [US1] Create useStockReceiving composable in `src/composables/useStockReceiving.ts` with receiveStock(), getRecentReceipts()
- [ ] T017 [US1] Create stockMovementStore in `src/stores/stockMovementStore.ts` with Pinia state for movements and balances
- [ ] T018 [P] [US1] Create ReceiveStockForm component in `src/components/inventory/ReceiveStockForm.vue` with product selector, quantity, unit cost inputs
- [ ] T019 [P] [US1] Create ProductSearchDialog component in `src/components/inventory/ProductSearchDialog.vue` for product selection by barcode or name
- [ ] T020 [P] [US1] Create ReceivingLineItem component in `src/components/inventory/ReceivingLineItem.vue` showing product, quantity, cost per line
- [ ] T021 [US1] Create ReceiveStockView in `src/views/inventory/ReceiveStockView.vue` integrating form and line items
- [ ] T022 [US1] Implement atomic transaction: create stock_movement + update stock_balances in single transaction
- [ ] T023 [US1] Add reference_id field to link receiving movements to purchase_order_id (optional, for future PO integration)
- [ ] T024 [US1] Create audit ledger entry for STOCK_RECEIVED event with product_id, quantity, unit_cost in ReceiveStock use-case
- [ ] T025 [P] [US1] Add permission check: only users with inventory:receive can access receiving screen

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Stock Adjustments with Reason Codes (Priority: P2)

**Goal**: Track inventory corrections (damage, theft, miscounts) with mandatory reason codes and supervisor approval for accountability

**Independent Test**: Create adjustment for Product B (-5 qty, reason: DAMAGED), verify movement created, stock reduced, and audit logged

### Implementation for User Story 2

- [ ] T026 [P] [US2] Create AdjustStock use-case in `src/use-cases/inventory/AdjustStock.ts` with positive/negative quantity support and audit logging
- [ ] T027 [P] [US2] Create ValidateStockAdjustment use-case in `src/use-cases/inventory/ValidateStockAdjustment.ts` checking sufficient stock for negative adjustments
- [ ] T028 [US2] Create useStockAdjustment composable in `src/composables/useStockAdjustment.ts` with adjustStock(), getAdjustmentHistory()
- [ ] T029 [P] [US2] Create StockAdjustmentForm component in `src/components/inventory/StockAdjustmentForm.vue` with product, quantity (signed), reason selection
- [ ] T030 [P] [US2] Create ReasonCodeSelector component in `src/components/inventory/ReasonCodeSelector.vue` with dropdown for DAMAGED, EXPIRED, THEFT, FOUND, MISCOUNT
- [ ] T031 [P] [US2] Create AdjustmentSummary component in `src/components/inventory/AdjustmentSummary.vue` showing before/after balance and variance
- [ ] T032 [US2] Create StockAdjustmentView in `src/views/inventory/StockAdjustmentView.vue` integrating form and summary
- [ ] T033 [US2] Implement supervisor approval for adjustments > 10 items or value > ₱5,000 using SupervisorApprovalDialog
- [ ] T034 [US2] Add notes field (mandatory for adjustments) in StockAdjustmentForm component
- [ ] T035 [US2] Prevent negative stock balances: validate current_balance + adjustment_quantity >= 0 in ValidateStockAdjustment
- [ ] T036 [US2] Create audit ledger entry for STOCK_ADJUSTED event with reason_code, approved_by_user_id in AdjustStock use-case
- [ ] T037 [P] [US2] Add permission check: only users with inventory:adjust can access adjustment screen

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Stock Transfers Between Locations (Priority: P3)

**Goal**: Move inventory between locations (MAIN_FLOOR ↔ STOCKROOM) with audit trail for multi-location stores

**Independent Test**: Transfer Product C from STOCKROOM to MAIN_FLOOR (qty 10), verify two movements created (negative source, positive destination) and balances updated

### Implementation for User Story 3

- [ ] T038 [P] [US3] Create TransferStock use-case in `src/use-cases/inventory/TransferStock.ts` creating two movements (source negative, destination positive)
- [ ] T039 [P] [US3] Create ValidateStockTransfer use-case in `src/use-cases/inventory/ValidateStockTransfer.ts` checking source location has sufficient stock
- [ ] T040 [US3] Create useStockTransfer composable in `src/composables/useStockTransfer.ts` with transferStock(), getTransferHistory()
- [ ] T041 [P] [US3] Create StockTransferForm component in `src/components/inventory/StockTransferForm.vue` with product, quantity, source/destination location selectors
- [ ] T042 [P] [US3] Create LocationSelector component in `src/components/inventory/LocationSelector.vue` dropdown for inventory locations
- [ ] T043 [P] [US3] Create TransferSummary component in `src/components/inventory/TransferSummary.vue` showing source/destination balances before/after
- [ ] T044 [US3] Create StockTransferView in `src/views/inventory/StockTransferView.vue` integrating form and summary
- [ ] T045 [US3] Implement atomic transaction: create source movement (negative) + destination movement (positive) + update two stock_balances in single transaction
- [ ] T046 [US3] Link source and destination movements using transfer_pair_id field for traceability
- [ ] T047 [US3] Add auto-calculation of destination balance in TransferSummary based on source quantity
- [ ] T048 [US3] Create audit ledger entry for STOCK_TRANSFERRED event with source/destination locations in TransferStock use-case
- [ ] T049 [P] [US3] Add permission check: only users with inventory:transfer can access transfer screen

**Checkpoint**: At this point, User Stories 1, 2, AND 3 should all work independently

---

## Phase 6: User Story 4 - Current Stock Balance Queries (Priority: P4)

**Goal**: Enable instant stock lookup by product/location for sales and inventory decisions without manual counting

**Independent Test**: Query stock balance for Product D, verify shows qty 45 at MAIN_FLOOR, qty 30 at STOCKROOM, total 75

### Implementation for User Story 4

- [ ] T050 [P] [US4] Create GetStockBalance use-case in `src/use-cases/inventory/GetStockBalance.ts` querying stock_balances by product and location
- [ ] T051 [P] [US4] Create GetStockBalanceByProduct use-case in `src/use-cases/inventory/GetStockBalanceByProduct.ts` aggregating all locations for a product
- [ ] T052 [P] [US4] Create SearchLowStock use-case in `src/use-cases/inventory/SearchLowStock.ts` finding products below reorder point
- [ ] T053 [US4] Create useStockBalance composable in `src/composables/useStockBalance.ts` with getBalance(), searchProducts(), getLowStock()
- [ ] T054 [US4] Create stockBalanceStore in `src/stores/stockBalanceStore.ts` with cached balance queries
- [ ] T055 [P] [US4] Create StockBalanceTable component in `src/components/inventory/StockBalanceTable.vue` using DataTable with columns: product, location, quantity, unit_cost, total_value
- [ ] T056 [P] [US4] Create StockSearchPanel component in `src/components/inventory/StockSearchPanel.vue` with product search, location filter, low-stock filter
- [ ] T057 [P] [US4] Create StockLevelIndicator component in `src/components/inventory/StockLevelIndicator.vue` with color-coded badges (green > reorder_point, yellow <= reorder_point, red = 0)
- [ ] T058 [US4] Create StockBalanceView in `src/views/inventory/StockBalanceView.vue` with search panel and balance table
- [ ] T059 [US4] Add total value calculation: SUM(quantity * unit_cost) for stock valuation
- [ ] T060 [US4] Implement stock availability check in Sales Register: prevent selling products with 0 stock at MAIN_FLOOR
- [ ] T061 [P] [US4] Add export functionality for stock balance report (CSV export)
- [ ] T062 [US4] Create real-time stock balance update: refresh stockBalanceStore when movements occur

**Checkpoint**: At this point, User Stories 1, 2, 3, AND 4 should all work independently

---

## Phase 7: User Story 5 - Stock Movement History (Priority: P5)

**Goal**: Provide detailed movement audit trail for investigating discrepancies and tracking product history

**Independent Test**: Query movement history for Product E, verify shows RECEIVE (+100), SALE (-5), ADJUST (-2), TRANSFER (-10) with timestamps and users

### Implementation for User Story 5

- [ ] T063 [P] [US5] Create GetStockMovementHistory use-case in `src/use-cases/inventory/GetStockMovementHistory.ts` with filtering by product, date, movement type
- [ ] T064 [P] [US5] Create GetProductMovementSummary use-case in `src/use-cases/inventory/GetProductMovementSummary.ts` aggregating movements by type
- [ ] T065 [US5] Create useStockHistory composable in `src/composables/useStockHistory.ts` with getHistory(), getMovementsByProduct(), exportHistory()
- [ ] T066 [US5] Create stockHistoryStore in `src/stores/stockHistoryStore.ts` with movement history query state
- [ ] T067 [P] [US5] Create StockMovementTable component in `src/components/inventory/StockMovementTable.vue` using DataTable with columns: date, type, product, quantity, location, reference, user
- [ ] T068 [P] [US5] Create MovementFilterPanel component in `src/components/inventory/MovementFilterPanel.vue` with date range, product, movement type, user filters
- [ ] T069 [P] [US5] Create MovementTypeBadge component in `src/components/inventory/MovementTypeBadge.vue` with color-coded badges for RECEIVE, SALE, RETURN, ADJUST, TRANSFER
- [ ] T070 [US5] Create StockHistoryView in `src/views/inventory/StockHistoryView.vue` with filter panel and movement table
- [ ] T071 [US5] Add sorting by date (newest first) and grouping by product in StockMovementTable
- [ ] T072 [US5] Implement reference link display: show clickable sale_id, adjustment_id, or transfer_id in reference column
- [ ] T073 [P] [US5] Add drill-down detail view: click movement row to show full details (user, notes, linked entities)
- [ ] T074 [US5] Create export functionality for movement history (CSV export with filters applied)
- [ ] T075 [P] [US5] Add permission check: only users with inventory:view_history can access movement history

**Checkpoint**: All user stories should now be independently functional

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T076 [P] Add error handling and user-friendly error messages in inventory components
- [ ] T077 [P] Add loading states and spinners during stock operations (receive, adjust, transfer)
- [ ] T078 Create low-stock notification system alerting managers when stock below reorder point
- [ ] T079 [P] Add accessibility attributes (aria-labels, keyboard navigation) to inventory components
- [ ] T080 [P] Add barcode scanner integration in ProductSearchDialog for fast product lookup
- [ ] T081 Implement batch receiving: accept multiple products in single receiving transaction
- [ ] T082 [P] Create inventory dashboard showing total stock value, low-stock count, recent movements
- [ ] T083 Add stock movement reversal feature (void adjustment with supervisor approval)
- [ ] T084 Performance optimization: index stock_movements by product_id, movement_type, created_at
- [ ] T085 [P] Create stock valuation report showing FIFO cost calculation

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-7)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3 → P4 → P5)
- **Polish (Phase 8)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - Requires stock balance queries but independently testable
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - Requires stock balance queries but independently testable
- **User Story 4 (P4)**: Can start after Foundational (Phase 2) - Queries historical data, independently testable
- **User Story 5 (P5)**: Can start after Foundational (Phase 2) - Queries movement history, independently testable

### Within Each User Story

- Repositories before use-cases
- Use-cases before composables
- Composables before components
- Components before views
- Use-cases can run in parallel with composables (different concerns)
- Core implementation before integration

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows)
- All tasks within a user story marked [P] can run in parallel

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- All stock movements are immutable - use reversal movements for corrections
- Supervisor approval thresholds are configurable per store
- Stock transfers create two movements atomically (source negative, destination positive)
