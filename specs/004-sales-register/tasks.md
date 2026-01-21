# Tasks: Sales Register (POS Cart Management)

**Input**: Design documents from `/specs/004-sales-register/`
**Prerequisites**: plan.md (required), spec.md (required for user stories)

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4, US5)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create database migration file `src/db/schema/migrations/004_add_sales_tables.sql`
- [ ] T002 [P] Configure TypeScript paths for sales module imports in `tsconfig.json`
- [ ] T003 [P] Add sales-related dependencies to `package.json` if needed

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Create sales table schema in `src/db/schema/sales.sql` with DRAFT/HELD/VOIDED/PAID status
- [ ] T005 Create sale_lines table schema in `src/db/schema/sales.sql` with snapshot fields
- [ ] T006 Add database indexes on sale status, cashier_user_id, device_id, created_at
- [ ] T007 Add database indexes on sale_lines.sale_id for fast lookups
- [ ] T008 [P] Create Sale domain entity in `src/domain/sales/entities/Sale.ts`
- [ ] T009 [P] Create SaleLine domain entity in `src/domain/sales/entities/SaleLine.ts`
- [ ] T010 [P] Create Cart domain entity in `src/domain/sales/entities/Cart.ts`
- [ ] T011 Create SaleRepository interface in `src/infrastructure/repositories/SaleRepository.ts`
- [ ] T012 Create SaleLineRepository interface in `src/infrastructure/repositories/SaleLineRepository.ts`
- [ ] T013 Implement SQLite sale repository in `src/infrastructure/repositories/sqlite/SqliteSaleRepository.ts`
- [ ] T014 Implement SQLite sale line repository in `src/infrastructure/repositories/sqlite/SqliteSaleLineRepository.ts`
- [ ] T015 Create tax calculation utility in `src/utils/taxCalculations.ts` with tax-inclusive formulas
- [ ] T016 Create sale TypeScript interfaces in `src/types/sales.ts`
- [ ] T017 Create cart TypeScript interfaces in `src/types/cart.ts`
- [ ] T018 Create Pinia cart store in `src/stores/cartStore.ts`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Scan Products and Build Cart with Real-Time Totals (Priority: P1) 🎯 MVP

**Goal**: Scan/add products to cart, see running totals (subtotal, tax, total) update instantly

**Independent Test**: Start sale, scan 3 products, verify each appears with correct price, edit quantity of one, confirm totals recalculate instantly

### Implementation for User Story 1

- [ ] T019 [P] [US1] Create AddItemToCart use-case in `src/use-cases/sales/AddItemToCart.ts`
- [ ] T020 [P] [US1] Create RecalculateTotals use-case in `src/use-cases/sales/RecalculateTotals.ts`
- [ ] T021 [US1] Create useCart composable in `src/composables/useCart.ts`
- [ ] T022 [US1] Create useBarcodeScanner composable in `src/composables/useBarcodeScanner.ts`
- [ ] T023 [US1] Create useTaxCalculation composable in `src/composables/useTaxCalculation.ts`
- [ ] T024 [US1] Create RegisterLayout component in `src/components/register/RegisterLayout.vue`
- [ ] T025 [US1] Create SearchScanInput component in `src/components/register/SearchScanInput.vue`
- [ ] T026 [US1] Create CartList component in `src/components/register/CartList.vue`
- [ ] T027 [US1] Create CartLineItem component in `src/components/register/CartLineItem.vue`
- [ ] T028 [US1] Create TotalsPanel component in `src/components/register/TotalsPanel.vue`
- [ ] T029 [US1] Create RegisterView page in `src/views/register/RegisterView.vue`
- [ ] T030 [US1] Implement barcode scan event detection (Enter key suffix, 100ms debounce)
- [ ] T031 [US1] Implement product lookup by barcode with < 100ms response time
- [ ] T032 [US1] Implement cart line addition with duplicate product quantity increment
- [ ] T033 [US1] Implement real-time totals calculation with computed properties
- [ ] T034 [US1] Add tax-inclusive pricing calculation for each line
- [ ] T035 [US1] Add error handling for invalid barcodes (display "Barcode not found" message)
- [ ] T036 [US1] Add auto-focus to search input after item added (keyboard workflow)
- [ ] T037 [US1] Create draft sale record on first item added (status=DRAFT)
- [ ] T038 [US1] Add product name/price snapshot to sale_lines (immutable)
- [ ] T039 [US1] Integrate with Product Catalog module for product lookup

**Checkpoint**: At this point, User Story 1 should be fully functional - basic cart building works

---

## Phase 4: User Story 2 - Remove Items and Edit Quantities in Cart (Priority: P2)

**Goal**: Correct mistakes by removing items or changing quantities with instant total updates

**Independent Test**: Add 5 products, remove one, change quantity of another from 2 to 1, verify cart updates and totals recalculate

### Implementation for User Story 2

- [ ] T040 [P] [US2] Create RemoveItemFromCart use-case in `src/use-cases/sales/RemoveItemFromCart.ts`
- [ ] T041 [P] [US2] Create UpdateCartQuantity use-case in `src/use-cases/sales/UpdateCartQuantity.ts`
- [ ] T042 [US2] Create QuantityEditDialog component in `src/components/register/QuantityEditDialog.vue`
- [ ] T043 [US2] Add remove button to CartLineItem component (delete icon)
- [ ] T044 [US2] Add quantity click-to-edit functionality in CartLineItem
- [ ] T045 [US2] Implement quantity validation (qty > 0, integer for discrete items)
- [ ] T046 [US2] Add confirmation dialog for item removal ("Remove [Product Name]?")
- [ ] T047 [US2] Update sale_lines in database when quantity changed
- [ ] T048 [US2] Delete sale_line from database when item removed
- [ ] T049 [US2] Recalculate totals after every cart modification (< 50ms)
- [ ] T050 [US2] Add empty cart handling (display "Cart is empty" message)
- [ ] T051 [US2] Add keyboard shortcuts for quantity edit (select line, press Q)

**Checkpoint**: At this point, User Stories 1 AND 2 work - cart editing fully functional

---

## Phase 5: User Story 3 - Apply Discounts to Line Items or Entire Cart (Priority: P3)

**Goal**: Apply percentage or fixed discounts with supervisor approval for large discounts

**Independent Test**: Add products, apply 10% line discount, apply ₱100 cart discount, attempt 50% discount requiring supervisor PIN

### Implementation for User Story 3

- [ ] T052 [P] [US3] Create ApplyLineDiscount use-case in `src/use-cases/sales/ApplyLineDiscount.ts`
- [ ] T053 [P] [US3] Create ApplyCartDiscount use-case in `src/use-cases/sales/ApplyCartDiscount.ts`
- [ ] T054 [P] [US3] Create ValidateDiscountThreshold use-case in `src/use-cases/sales/ValidateDiscountThreshold.ts`
- [ ] T055 [US3] Create useDiscountApproval composable in `src/composables/useDiscountApproval.ts`
- [ ] T056 [US3] Create DiscountDialog component in `src/components/register/DiscountDialog.vue`
- [ ] T057 [US3] Create SupervisorApprovalDialog component in `src/components/register/SupervisorApprovalDialog.vue`
- [ ] T058 [US3] Add discount button to CartLineItem (for line discounts)
- [ ] T059 [US3] Add cart discount button to TotalsPanel (F6 shortcut)
- [ ] T060 [US3] Implement discount type selection (percentage vs fixed amount)
- [ ] T061 [US3] Implement discount threshold checking (configurable: 20% or ₱500)
- [ ] T062 [US3] Add supervisor PIN entry and validation workflow
- [ ] T063 [US3] Add discount reason code selection (Promotion, Loyalty, Manager Special, etc.)
- [ ] T064 [US3] Store discount in sale_lines.discount_amount
- [ ] T065 [US3] Store cart-level discount (separate discount line or sale.discount_total)
- [ ] T066 [US3] Recalculate totals after discount applied
- [ ] T067 [US3] Create audit ledger entry for DISCOUNT_APPLIED events
- [ ] T068 [US3] Add permission check (APPLY_DISCOUNT permission required)

**Checkpoint**: All 3 user stories now work - discount functionality operational

---

## Phase 6: User Story 4 - Hold/Suspend and Recall Sales for Later Completion (Priority: P4)

**Goal**: Suspend in-progress sales, store with notes, recall later to continue

**Independent Test**: Build cart with 5 items, press Hold (F8), add note "Customer #3", start new sale, recall held sale, verify original cart restored

### Implementation for User Story 4

- [ ] T069 [P] [US4] Create HoldSale use-case in `src/use-cases/sales/HoldSale.ts`
- [ ] T070 [P] [US4] Create RecallSale use-case in `src/use-cases/sales/RecallSale.ts`
- [ ] T071 [US4] Create useHeldSales composable in `src/composables/useHeldSales.ts`
- [ ] T072 [US4] Create HoldSaleDialog component in `src/components/register/HoldSaleDialog.vue`
- [ ] T073 [US4] Create RecallSalesDialog component in `src/components/register/RecallSalesDialog.vue`
- [ ] T074 [US4] Add Hold button and F8 keyboard shortcut
- [ ] T075 [US4] Add Recall button and F9 keyboard shortcut
- [ ] T076 [US4] Implement hold workflow (save cart, status=HELD, add customer note)
- [ ] T077 [US4] Implement recall workflow (load cart, status=DRAFT, restore lines)
- [ ] T078 [US4] Create held sales list query (status=HELD, ordered by held_at ASC)
- [ ] T079 [US4] Add held sale display (note, timestamp, item count, total)
- [ ] T080 [US4] Add device ownership check (prevent dual recall race condition)
- [ ] T081 [US4] Clear current cart after hold (new empty sale)
- [ ] T082 [US4] Remove held sale from list after recall or payment
- [ ] T083 [US4] Create audit ledger entries for SALE_HELD and SALE_RECALLED events
- [ ] T084 [US4] Add held sale expiration (auto-remove after 24 hours)

**Checkpoint**: All 4 user stories complete - hold/recall workflow operational

---

## Phase 7: User Story 5 - Void Pre-Payment Transactions with Supervisor Approval (Priority: P5)

**Goal**: Cancel sales before payment with approval, preserve audit trail

**Independent Test**: Build cart with ₱1,500, press Void, enter supervisor PIN, select reason "Customer canceled", verify cart cleared and SALE_VOIDED logged

### Implementation for User Story 5

- [ ] T085 [P] [US5] Create VoidSale use-case in `src/use-cases/sales/VoidSale.ts`
- [ ] T086 [US5] Create useVoidSale composable in `src/composables/useVoidSale.ts`
- [ ] T087 [US5] Create VoidSaleDialog component in `src/components/register/VoidSaleDialog.vue`
- [ ] T088 [US5] Add Void button and Ctrl+V (or F10) keyboard shortcut
- [ ] T089 [US5] Implement void threshold checking (require approval if total > ₱1,000)
- [ ] T090 [US5] Add supervisor approval workflow (same as discount approval)
- [ ] T091 [US5] Add void reason selection (Customer Canceled, Pricing Error, System Error, etc.)
- [ ] T092 [US5] Update sale status to VOIDED (preserve original data)
- [ ] T093 [US5] Clear cart after void (new empty sale)
- [ ] T094 [US5] Create audit ledger entry for SALE_VOIDED with reason and approver
- [ ] T095 [US5] Add validation (cannot void if cart is empty)
- [ ] T096 [US5] Add validation (cannot void after payment - use refund workflow)
- [ ] T097 [US5] Display voided sales in transaction history (grayed out, VOIDED badge)

**Checkpoint**: All 5 user stories complete - full pre-payment sales workflow operational

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T098 [P] Create useKeyboardShortcuts composable in `src/composables/useKeyboardShortcuts.ts`
- [ ] T099 [P] Create KeyboardShortcutOverlay component in `src/components/register/KeyboardShortcutOverlay.vue`
- [ ] T100 Create ProductQuickKeys component in `src/components/register/ProductQuickKeys.vue`
- [ ] T101 Add keyboard shortcut help overlay (Ctrl+? or F12)
- [ ] T102 Add F-key shortcut mapping (F1-Cash, F5-Search, F6-Discount, F8-Hold, F9-Recall, F10-Void)
- [ ] T103 Add product search by name (fuzzy matching)
- [ ] T104 Add manual SKU entry (type SKU, press Enter)
- [ ] T105 Create CurrencyDisplay shared component in `src/components/shared/CurrencyDisplay.vue`
- [ ] T106 Create EmptyState shared component in `src/components/shared/EmptyState.vue`
- [ ] T107 Add customer linking to sale (optional customer_id field)
- [ ] T108 Add sale notes field (internal notes for cashier)
- [ ] T109 Create SalesHistoryView page in `src/views/sales/SalesHistoryView.vue`
- [ ] T110 Add transaction history query (view past PAID, VOIDED, HELD sales)
- [ ] T111 Add sale detail view (drill into past sale, see lines and payments)
- [ ] T112 Add cart state persistence (localStorage fallback if crash occurs)
- [ ] T113 Optimize cart rendering performance for large carts (100+ items)
- [ ] T114 Add barcode scan sound feedback (beep on successful scan)
- [ ] T115 Add error sound feedback (error beep on barcode not found)
- [ ] T116 Code cleanup and refactoring for sales module
- [ ] T117 Add permission checks for void and discount operations
- [ ] T118 Integration testing with Product Catalog and Audit modules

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
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - Extends US1 cart editing
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - Adds discounts to US1 carts
- **User Story 4 (P4)**: Can start after Foundational (Phase 2) - Holds/recalls US1 carts
- **User Story 5 (P5)**: Can start after Foundational (Phase 2) - Voids US1 carts

### External Dependencies

- **Product Catalog Module**: Required for product lookup by barcode/SKU/name
- **User Authentication Module**: Required for supervisor approval, permission checks
- **Audit Ledger Module**: Required for logging discount, void, hold/recall events
- **Tax Calculation Engine**: Required for line and cart total calculations

### Within Each User Story

- Domain entities and repositories before use-cases
- Use-cases before composables
- Composables before UI components
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows)
- Use-cases within a story marked [P] can run in parallel
- UI components within a story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Add User Story 4 → Test independently → Deploy/Demo
6. Add User Story 5 → Test independently → Deploy/Demo
7. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1
   - Developer B: User Story 2 + 3
   - Developer C: User Story 4 + 5
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- All cart operations work offline (100% SQLite, no network required)
- Cart state is reactive (Vue computed properties for instant UI updates)
- Keyboard shortcuts are critical for cashier speed (F-keys, Enter, Escape)
- Barcode scanner sends keystrokes ending with Enter (auto-submit)
- Tax calculation uses tax-inclusive pricing (Philippine BIR requirement)
- Sale status transitions: DRAFT → HELD → DRAFT (recalled) → PAID (payment module)
- Voiding only works on DRAFT status (pre-payment); post-payment requires refund
