# Tasks: Shift Management

**Input**: Design documents from `/specs/007-shift-management/`
**Prerequisites**: plan.md (required), spec.md (required for user stories)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4, US5)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create shift management module directory structure at `src/use-cases/shifts/`, `src/components/shifts/`, `src/composables/`, `src/stores/`
- [ ] T002 [P] Configure shift management routes in `src/router/routes/shifts.ts`
- [ ] T003 [P] Add shift management navigation menu item in main navigation component

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Create shift database schema migration at `src/db/schema/migrations/007_add_shifts_tables.sql` with shifts, cash_drawer_events tables
- [ ] T005 [P] Create TypeScript interfaces for Shift, CashDrawerEvent in `src/types/shifts.ts`
- [ ] T006 [P] Create shift status enum in `src/types/shifts.ts` (OPEN, CLOSED, RECONCILED)
- [ ] T007 Create ShiftRepository in `src/db/repositories/ShiftRepository.ts` with CRUD and query operations
- [ ] T008 [P] Create CashDrawerEventRepository in `src/db/repositories/CashDrawerEventRepository.ts` for cash events
- [ ] T009 Create shift ID generator utility in `src/utils/shiftIdGenerator.ts` with format SHIFT-{device}-{YYYYMMDD}-{seq}
- [ ] T010 [P] Create cash variance calculator utility in `src/utils/cashVarianceCalculator.ts` with variance threshold logic
- [ ] T011 Seed shift configuration settings: variance_threshold (100.00), auto_close_enabled (false), require_notes_for_variance (true)
- [ ] T012 [P] Create shift validation rules in `src/utils/shiftValidator.ts` (opening_cash >= 0, closing_cash >= 0, etc.)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Open Shift with Cash Count (Priority: P1) 🎯 MVP

**Goal**: Enable cashiers to start their shift by counting opening cash for accurate daily accountability

**Independent Test**: Log in as cashier, open shift with ₱5,000 opening cash, verify shift record created and expected_cash initialized

### Implementation for User Story 1

- [ ] T013 [P] [US1] Create OpenShift use-case in `src/use-cases/shifts/OpenShift.ts` with shift creation and audit logging
- [ ] T014 [P] [US1] Create ValidateShiftOpen use-case in `src/use-cases/shifts/ValidateShiftOpen.ts` checking for existing open shifts
- [ ] T015 [US1] Create useShift composable in `src/composables/useShift.ts` with openShift(), getCurrentShift(), isShiftOpen
- [ ] T016 [US1] Create shiftStore in `src/stores/shiftStore.ts` with Pinia state for current shift and shift status
- [ ] T017 [P] [US1] Create OpenShiftDialog component in `src/components/shifts/OpenShiftDialog.vue` with cash count input
- [ ] T018 [P] [US1] Create ShiftStatusBadge component in `src/components/shifts/ShiftStatusBadge.vue` displaying OPEN/CLOSED status
- [ ] T019 [US1] Create ShiftOpenView in `src/views/shifts/ShiftOpenView.vue` integrating OpenShiftDialog and validation
- [ ] T020 [US1] Add shift validation in Sales Register: prevent sales if no open shift exists
- [ ] T021 [US1] Implement shift route guard in `src/router/guards/shiftGuard.ts` redirecting to open shift screen if no shift open
- [ ] T022 [US1] Create audit ledger entry for SHIFT_OPENED event with opening_cash, cashier_user_id in OpenShift use-case
- [ ] T023 [P] [US1] Add shift indicator in app header showing current shift ID and status

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Cash Drawer Events (Priority: P2)

**Goal**: Track mid-shift cash movements (cash-in, cash-out, deposit) to maintain accurate expected cash balance

**Independent Test**: Open shift, record cash-in event (₱2,000), verify expected_cash updated and event logged

### Implementation for User Story 2

- [ ] T024 [P] [US2] Create RecordCashIn use-case in `src/use-cases/shifts/RecordCashIn.ts` with expected_cash increment and audit logging
- [ ] T025 [P] [US2] Create RecordCashOut use-case in `src/use-cases/shifts/RecordCashOut.ts` with expected_cash decrement
- [ ] T026 [P] [US2] Create RecordCashDeposit use-case in `src/use-cases/shifts/RecordCashDeposit.ts` with expected_cash decrement for bank deposits
- [ ] T027 [US2] Create useCashDrawer composable in `src/composables/useCashDrawer.ts` with recordCashIn(), recordCashOut(), recordDeposit()
- [ ] T028 [P] [US2] Create CashInDialog component in `src/components/shifts/CashInDialog.vue` with amount input and reason selection
- [ ] T029 [P] [US2] Create CashOutDialog component in `src/components/shifts/CashOutDialog.vue` with amount, reason, and notes
- [ ] T030 [P] [US2] Create CashDepositDialog component in `src/components/shifts/CashDepositDialog.vue` for bank deposit recording
- [ ] T031 [P] [US2] Create CashEventList component in `src/components/shifts/CashEventList.vue` displaying all cash events for current shift
- [ ] T032 [US2] Create CashDrawerView in `src/views/shifts/CashDrawerView.vue` with buttons for cash-in/out/deposit and event list
- [ ] T033 [US2] Add supervisor approval requirement for cash-out events > ₱5,000 using SupervisorApprovalDialog
- [ ] T034 [US2] Update expected_cash calculation in shiftStore to include all cash events (sales + cash-in - cash-out - deposits)
- [ ] T035 [US2] Create audit ledger entries for CASH_IN, CASH_OUT, CASH_DEPOSIT events in respective use-cases

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Close Shift with Variance Detection (Priority: P3)

**Goal**: Close shift by counting actual cash and detecting variances for accountability

**Independent Test**: Close shift with ₱50 variance (₱5,100 actual vs ₱5,050 expected), verify variance detected and flagged for review

### Implementation for User Story 3

- [ ] T036 [P] [US3] Create CloseShift use-case in `src/use-cases/shifts/CloseShift.ts` with variance calculation and status update
- [ ] T037 [P] [US3] Create CalculateShiftVariance use-case in `src/use-cases/shifts/CalculateShiftVariance.ts` comparing actual vs expected cash
- [ ] T038 [US3] Create useShiftClose composable in `src/composables/useShiftClose.ts` with closeShift(), calculateVariance()
- [ ] T039 [P] [US3] Create CloseShiftDialog component in `src/components/shifts/CloseShiftDialog.vue` with actual cash count input
- [ ] T040 [P] [US3] Create ShiftVarianceWarning component in `src/components/shifts/ShiftVarianceWarning.vue` displaying variance amount and threshold comparison
- [ ] T041 [P] [US3] Create ShiftSummaryView component in `src/components/shifts/ShiftSummaryView.vue` showing opening cash, total sales, cash events, expected cash, actual cash, variance
- [ ] T042 [US3] Create CloseShiftView in `src/views/shifts/CloseShiftView.vue` integrating close dialog and variance warning
- [ ] T043 [US3] Implement variance threshold check: flag shifts with variance > ₱100 as VARIANCE_FLAGGED
- [ ] T044 [US3] Add mandatory notes field for shifts with variance in CloseShiftDialog component
- [ ] T045 [US3] Update shift status to CLOSED and set closed_at timestamp in CloseShift use-case
- [ ] T046 [US3] Create audit ledger entry for SHIFT_CLOSED event with variance details in CloseShift use-case
- [ ] T047 [P] [US3] Prevent new sales after shift is closed (add check in Sales Register)

**Checkpoint**: At this point, User Stories 1, 2, AND 3 should all work independently

---

## Phase 6: User Story 4 - Shift History with Manager Review (Priority: P4)

**Goal**: Enable managers to review shift history, investigate variances, and track cash accountability

**Independent Test**: View shift history as manager, filter by cashier and date, view shift details with variance breakdown

### Implementation for User Story 4

- [ ] T048 [P] [US4] Create GetShiftHistory use-case in `src/use-cases/shifts/GetShiftHistory.ts` with filtering by date, cashier, status
- [ ] T049 [P] [US4] Create GetShiftDetails use-case in `src/use-cases/shifts/GetShiftDetails.ts` loading shift with all cash events and sales
- [ ] T050 [P] [US4] Create ReconcileShift use-case in `src/use-cases/shifts/ReconcileShift.ts` updating status to RECONCILED with manager notes
- [ ] T051 [US4] Create useShiftHistory composable in `src/composables/useShiftHistory.ts` with searchShifts(), getShiftDetails(), reconcileShift()
- [ ] T052 [US4] Create shiftHistoryStore in `src/stores/shiftHistoryStore.ts` with shift history query state
- [ ] T053 [P] [US4] Create ShiftHistoryTable component in `src/components/shifts/ShiftHistoryTable.vue` using DataTable with columns: shift_id, cashier, date, opening_cash, closing_cash, variance
- [ ] T054 [P] [US4] Create ShiftDetailDialog component in `src/components/shifts/ShiftDetailDialog.vue` showing full shift breakdown
- [ ] T055 [P] [US4] Create ShiftFilterPanel component in `src/components/shifts/ShiftFilterPanel.vue` with date range, cashier, status filters
- [ ] T056 [P] [US4] Create ReconcileShiftDialog component in `src/components/shifts/ReconcileShiftDialog.vue` for manager review and notes
- [ ] T057 [US4] Create ShiftHistoryView in `src/views/shifts/ShiftHistoryView.vue` with filter panel and shift table
- [ ] T058 [US4] Implement permission check: only users with shifts:view_history can access shift history
- [ ] T059 [US4] Add variance highlighting in ShiftHistoryTable (red for > threshold, yellow for non-zero variance)
- [ ] T060 [US4] Create audit ledger entry for SHIFT_RECONCILED event in ReconcileShift use-case

**Checkpoint**: At this point, User Stories 1, 2, 3, AND 4 should all work independently

---

## Phase 7: User Story 5 - X-Reading (Mid-Shift Summary) (Priority: P5)

**Goal**: Provide real-time mid-shift financial snapshot without closing shift for operational monitoring

**Independent Test**: Open shift, process 3 sales, generate X-reading, verify totals match current shift state without affecting shift status

### Implementation for User Story 5

- [ ] T061 [P] [US5] Create GenerateXReading use-case in `src/use-cases/shifts/GenerateXReading.ts` calculating current shift totals
- [ ] T062 [P] [US5] Create CalculateCurrentExpectedCash use-case in `src/use-cases/shifts/CalculateCurrentExpectedCash.ts` with live expected cash calculation
- [ ] T063 [US5] Create useXReading composable in `src/composables/useXReading.ts` with generateXReading(), printXReading()
- [ ] T064 [P] [US5] Create XReadingReport component in `src/components/shifts/XReadingReport.vue` displaying shift totals, sales count, expected cash, timestamp
- [ ] T065 [P] [US5] Create XReadingDialog component in `src/components/shifts/XReadingDialog.vue` with print preview and print button
- [ ] T066 [US5] Create XReadingView in `src/views/shifts/XReadingView.vue` integrating report generation and print functionality
- [ ] T067 [US5] Calculate live totals: opening_cash + total_sales_cash + cash_in - cash_out - deposits = current_expected_cash
- [ ] T068 [US5] Query current shift sales count, sales total, payment method breakdown in GenerateXReading use-case
- [ ] T069 [US5] Add X-reading button to shift dashboard (accessible during OPEN shift only)
- [ ] T070 [US5] Create audit ledger entry for X_READING_GENERATED event in GenerateXReading use-case
- [ ] T071 [P] [US5] Implement print functionality for X-reading report using thermal printer (reuse printing module)

**Checkpoint**: All user stories should now be independently functional

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T072 [P] Add error handling and user-friendly error messages in shift components
- [ ] T073 [P] Add loading states and spinners during shift operations (open, close, cash events)
- [ ] T074 Create shift notification system for variance alerts and shift reminders
- [ ] T075 [P] Add accessibility attributes (aria-labels, keyboard navigation) to shift components
- [ ] T076 [P] Add currency formatting utility integration in all shift components
- [ ] T077 Implement shift timeout warning (warn cashier if shift open > 8 hours)
- [ ] T078 [P] Create shift analytics dashboard showing variance trends, average shift duration
- [ ] T079 Add export functionality for shift history (CSV export for accounting)
- [ ] T080 Performance optimization: cache current shift in shiftStore to avoid repeated queries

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
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - Requires US1 shift to be open but independently testable
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - Requires US1 and US2 for full workflow but independently testable
- **User Story 4 (P4)**: Can start after Foundational (Phase 2) - Views historical data, independently testable
- **User Story 5 (P5)**: Can start after Foundational (Phase 2) - Requires US1 and US2 for live data but independently testable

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
- Cash variance threshold is configurable per store (default ₱100)
- Supervisor approval required for cash-out > ₱5,000 (configurable)
