# Tasks: Payment Processing & Transaction Finalization

**Input**: Design documents from `/specs/005-payment-processing/`
**Prerequisites**: plan.md (required), spec.md (required for user stories)

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4, US5)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create database migration file `src/db/schema/migrations/005_add_payment_tables.sql`
- [ ] T002 [P] Configure TypeScript paths for payment module imports in `tsconfig.json`
- [ ] T003 [P] Add payment-related dependencies to `package.json` if needed

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Create sale_payments table schema in `src/db/schema/payments.sql` with all tender types
- [ ] T005 Create payment_methods configuration table schema in `src/db/schema/payments.sql`
- [ ] T006 Create payment_terminals table schema in `src/db/schema/payments.sql` (Phase 2 API integration)
- [ ] T007 Add database indexes on sale_payments.sale_id, payment_method, created_at
- [ ] T008 Insert default payment methods (CASH, CARD, EWALLET, etc.) into payment_methods table
- [ ] T009 [P] Create Payment domain entity in `src/domain/payment/entities/Payment.ts`
- [ ] T010 [P] Create PaymentMethod domain entity in `src/domain/payment/entities/PaymentMethod.ts`
- [ ] T011 [P] Create TenderEntry domain value object in `src/domain/payment/entities/TenderEntry.ts`
- [ ] T012 Create PaymentRepository interface in `src/infrastructure/repositories/PaymentRepository.ts`
- [ ] T013 Create StockMovementRepository interface in `src/infrastructure/repositories/StockMovementRepository.ts`
- [ ] T014 Implement SQLite payment repository in `src/infrastructure/repositories/sqlite/SqlitePaymentRepository.ts`
- [ ] T015 Implement SQLite stock movement repository in `src/infrastructure/repositories/sqlite/SqliteStockMovementRepository.ts`
- [ ] T016 Create transaction manager utility in `src/utils/transactionManager.ts` with BEGIN/COMMIT/ROLLBACK
- [ ] T017 Create change calculator utility in `src/utils/changeCalculator.ts` with precision handling
- [ ] T018 Create payment TypeScript interfaces in `src/types/payment.ts`
- [ ] T019 Create tender TypeScript interfaces in `src/types/tender.ts`
- [ ] T020 Create Pinia payment store in `src/stores/paymentStore.ts`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Process Cash Payment with Change Calculation (Priority: P1) 🎯 MVP

**Goal**: Accept cash, calculate change, finalize sale atomically with invoice, stock decrement, audit logging

**Independent Test**: Build cart ₱145, press Cash (F1), enter ₱200, verify change ₱55, confirm payment, verify sale PAID, invoice generated, stock decremented

### Implementation for User Story 1

- [ ] T021 [P] [US1] Create ProcessCashPayment use-case in `src/use-cases/payment/ProcessCashPayment.ts`
- [ ] T022 [P] [US1] Create CalculateChange use-case in `src/use-cases/payment/CalculateChange.ts`
- [ ] T023 [P] [US1] Create FinalizeSale use-case in `src/use-cases/payment/FinalizeSale.ts` (atomic transaction)
- [ ] T024 [US1] Create useCashTender composable in `src/composables/useCashTender.ts`
- [ ] T025 [US1] Create usePaymentProcessor composable in `src/composables/usePaymentProcessor.ts`
- [ ] T026 [US1] Create useChangeCalculator composable in `src/composables/useChangeCalculator.ts`
- [ ] T027 [US1] Create PaymentModal component in `src/components/payment/PaymentModal.vue`
- [ ] T028 [US1] Create CashPaymentForm component in `src/components/payment/CashPaymentForm.vue`
- [ ] T029 [US1] Create ChangeDisplay component in `src/components/payment/ChangeDisplay.vue`
- [ ] T030 [US1] Create PaymentSummary component in `src/components/payment/PaymentSummary.vue`
- [ ] T031 [US1] Implement change calculation (tendered - total, precision to 2 decimals)
- [ ] T032 [US1] Add tendered amount validation (must be >= sale total)
- [ ] T033 [US1] Add "Exact Cash" shortcut (F1 twice sets tendered = total)
- [ ] T034 [US1] Implement atomic finalization transaction in FinalizeSale use-case
- [ ] T035 [US1] Add step 1: Update sale status to PAID, set completed_at
- [ ] T036 [US1] Add step 2: Generate BIR-compliant invoice with next serial number
- [ ] T037 [US1] Add step 3: Create sale_payments record (CASH, amount, change_amount)
- [ ] T038 [US1] Add step 4: Create stock_movements (SALE type, negative quantities)
- [ ] T039 [US1] Add step 5: Create audit_ledger entry (SALE_PAID event with payload)
- [ ] T040 [US1] Add transaction rollback on any step failure
- [ ] T041 [US1] Add F1 keyboard shortcut for Cash payment
- [ ] T042 [US1] Trigger receipt/invoice printing after successful payment
- [ ] T043 [US1] Reset register to new empty sale after payment complete
- [ ] T044 [US1] Integration with BIR Invoice module for invoice generation
- [ ] T045 [US1] Integration with Audit Ledger module for event logging

**Checkpoint**: At this point, User Story 1 should be fully functional - cash sales complete end-to-end

---

## Phase 4: User Story 2 - Process Card Payment with Terminal Integration Placeholder (Priority: P2)

**Goal**: Accept card payment with manual terminal operation, enter reference, finalize sale

**Independent Test**: Build cart ₱500, press Card (F2), simulate external terminal approval, enter reference "TERM-12345", confirm, verify sale PAID with CARD payment record

### Implementation for User Story 2

- [ ] T046 [P] [US2] Create ProcessCardPayment use-case in `src/use-cases/payment/ProcessCardPayment.ts`
- [ ] T047 [P] [US2] Create ValidatePayment use-case in `src/use-cases/payment/ValidatePayment.ts`
- [ ] T048 [US2] Create useCardPayment composable in `src/composables/useCardPayment.ts`
- [ ] T049 [US2] Create CardPaymentForm component in `src/components/payment/CardPaymentForm.vue`
- [ ] T050 [US2] Add terminal reference input field (required)
- [ ] T051 [US2] Add card last 4 digits input field (optional)
- [ ] T052 [US2] Add approval code input field (optional)
- [ ] T053 [US2] Implement reference validation (minimum 5 characters)
- [ ] T054 [US2] Create sale_payments record (CARD, amount, reference, card_last4)
- [ ] T055 [US2] Reuse FinalizeSale use-case for atomic transaction
- [ ] T056 [US2] Add F2 keyboard shortcut for Card payment
- [ ] T057 [US2] Display card details on receipt ("PAID BY: Card ending ****1234")
- [ ] T058 [US2] Add cancel functionality (return to cart without payment)
- [ ] T059 [US2] Add payment method instructions ("Process card on terminal...")

**Checkpoint**: At this point, User Stories 1 AND 2 work - cash and card payments operational

---

## Phase 5: User Story 3 - Process E-Wallet and Digital Payment Methods (Priority: P3)

**Goal**: Accept e-wallet payments (GCash, PayMaya) with manual reference entry

**Independent Test**: Build cart ₱300, press E-Wallet (F3), select GCash, customer pays, enter reference "GCASH-789123", confirm, verify sale PAID

### Implementation for User Story 3

- [ ] T060 [P] [US3] Create ProcessEWalletPayment use-case in `src/use-cases/payment/ProcessEWalletPayment.ts`
- [ ] T061 [US3] Create useEWalletPayment composable in `src/composables/useEWalletPayment.ts`
- [ ] T062 [US3] Create EWalletPaymentForm component in `src/components/payment/EWalletPaymentForm.vue`
- [ ] T063 [US3] Add provider selection dropdown (GCash, PayMaya, Other)
- [ ] T064 [US3] Add transaction reference input field (required)
- [ ] T065 [US3] Implement reference validation (minimum length, format)
- [ ] T066 [US3] Create sale_payments record (EWALLET, amount, reference, provider)
- [ ] T067 [US3] Reuse FinalizeSale use-case for atomic transaction
- [ ] T068 [US3] Add F3 keyboard shortcut for E-Wallet payment
- [ ] T069 [US3] Display e-wallet provider on receipt ("PAID BY: GCash - GCASH-789123")
- [ ] T070 [US3] Add payment instructions ("Customer pays ₱300.00 via GCash to [Store Number]")
- [ ] T071 [US3] Add cancel functionality (return to cart if customer cannot complete payment)

**Checkpoint**: All 3 user stories now work - cash, card, and e-wallet payments operational

---

## Phase 6: User Story 4 - Handle Split/Multi-Tender Payments (Priority: P4)

**Goal**: Accept multiple payment methods for single sale (₱200 cash + ₱300 card)

**Independent Test**: Build cart ₱500, press Split (F4), add Cash ₱200, add Card ₱300, finalize, verify 2 payment records created

### Implementation for User Story 4

- [ ] T072 [P] [US4] Create ProcessMultiTender use-case in `src/use-cases/payment/ProcessMultiTender.ts`
- [ ] T073 [US4] Create useMultiTender composable in `src/composables/useMultiTender.ts`
- [ ] T074 [US4] Create SplitPaymentForm component in `src/components/payment/SplitPaymentForm.vue`
- [ ] T075 [US4] Create PaymentMethodSelector component in `src/components/payment/PaymentMethodSelector.vue`
- [ ] T076 [US4] Add tender entries list display (method, amount, reference)
- [ ] T077 [US4] Add remaining balance display (updates as tenders added)
- [ ] T078 [US4] Implement "Add Tender" workflow (select method, enter details, add to list)
- [ ] T079 [US4] Implement tender entry removal (remove button for each entry)
- [ ] T080 [US4] Add total tendered calculation (sum of all entries)
- [ ] T081 [US4] Validate total tendered = sale total before enabling Finalize button
- [ ] T082 [US4] Create multiple sale_payments records (one per tender entry)
- [ ] T083 [US4] Reuse FinalizeSale use-case for atomic transaction
- [ ] T084 [US4] Add F4 keyboard shortcut for Split payment
- [ ] T085 [US4] Display all tenders on receipt ("PAID BY: Cash ₱200.00 + Card ₱300.00")
- [ ] T086 [US4] Add overpayment prevention (total tendered cannot exceed sale total)

**Checkpoint**: All 4 user stories complete - multi-tender payment support operational

---

## Phase 7: User Story 5 - Handle Payment Failures and Transaction Rollback (Priority: P5)

**Goal**: Gracefully handle failures (printer offline, invoice conflict) with complete rollback

**Independent Test**: Simulate database error during finalization, verify transaction rollback, sale remains DRAFT, error displayed, retry succeeds

### Implementation for User Story 5

- [ ] T087 [P] [US5] Create RollbackPayment use-case in `src/use-cases/payment/RollbackPayment.ts`
- [ ] T088 [US5] Create PaymentStatusIndicator component in `src/components/payment/PaymentStatusIndicator.vue`
- [ ] T089 [US5] Add comprehensive error handling to FinalizeSale use-case
- [ ] T090 [US5] Add try-catch wrapper around entire finalization transaction
- [ ] T091 [US5] Implement explicit ROLLBACK on any step failure
- [ ] T092 [US5] Add specific error messages (invoice conflict, stock validation failure, etc.)
- [ ] T093 [US5] Add printer failure handling (complete sale, warn "Receipt printing failed")
- [ ] T094 [US5] Add invoice generation failure handling (rollback, display error)
- [ ] T095 [US5] Add stock decrement failure handling (rollback, display error)
- [ ] T096 [US5] Add retry functionality (allow cashier to retry payment)
- [ ] T097 [US5] Add manual recovery options (supervisor can override stock validation)
- [ ] T098 [US5] Add transaction logging for debugging (log each step with timestamp)
- [ ] T099 [US5] Test rollback with simulated failures (duplicate invoice, constraint violation)
- [ ] T100 [US5] Add non-blocking print failure (sale completes, offer reprint from history)

**Checkpoint**: All 5 user stories complete - payment processing is production-ready with error handling

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T101 [P] Create usePaymentKeyboardShortcuts composable in `src/composables/usePaymentKeyboardShortcuts.ts`
- [ ] T102 [P] Create CurrencyDisplay shared component in `src/components/shared/CurrencyDisplay.vue`
- [ ] T103 Create PaymentHistoryView page in `src/views/payment/PaymentHistoryView.vue`
- [ ] T104 Add keyboard shortcut help for payment methods (F1-F4)
- [ ] T105 Add payment method configuration UI (enable/disable methods)
- [ ] T106 Add payment terminal configuration UI (for Phase 2 API integration)
- [ ] T107 Create receipt reprint functionality (from transaction history)
- [ ] T108 Add ReprintInvoiceDialog component in `src/components/payment/ReprintInvoiceDialog.vue`
- [ ] T109 Add payment analytics (daily sales by payment method)
- [ ] T110 Add cash drawer open command integration (ESC/POS printer, Phase 2)
- [ ] T111 Create store credit payment method (deduct from customer balance)
- [ ] T112 Create check payment method (enter check number, bank)
- [ ] T113 Create bank transfer payment method (enter reference)
- [ ] T114 Add payment amount formatting (PHP currency, 2 decimals)
- [ ] T115 Add loading indicators during payment processing
- [ ] T116 Add success confirmation feedback (green checkmark, sound)
- [ ] T117 Code cleanup and refactoring for payment module
- [ ] T118 Add permission checks for payment operations
- [ ] T119 Integration testing with all modules (Sales, Invoice, Audit, Inventory)
- [ ] T120 Performance optimization for payment finalization (< 2 seconds for 5-item sale)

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
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - Reuses US1 FinalizeSale use-case
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - Reuses US1 FinalizeSale use-case
- **User Story 4 (P4)**: Can start after Foundational (Phase 2) - Extends US1/US2/US3 for multi-tender
- **User Story 5 (P5)**: Can start after Foundational (Phase 2) - Adds error handling to all payment flows

### External Dependencies

- **Sales Register Module**: Required for cart data (sale_id, lines, totals)
- **BIR Invoice Module**: Required for invoice generation during finalization
- **Audit Ledger Module**: Required for logging SALE_PAID events
- **Inventory Module**: Required for stock movement creation
- **Product Catalog Module**: Required for product cost data (COGS calculation)
- **User Authentication Module**: Required for cashier tracking, supervisor approval

### Within Each User Story

- Transaction manager utility before use-cases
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
5. Deploy/demo if ready (cash-only POS is functional!)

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
   - Developer A: User Story 1 (critical path - cash payment)
   - Developer B: User Story 2 + 3 (card + e-wallet)
   - Developer C: User Story 4 + 5 (split payment + error handling)
3. Stories complete and integrate independently

---

## Critical Implementation Notes

### Atomic Transaction Pattern (FinalizeSale)

```typescript
// Pseudocode for atomic finalization
BEGIN TRANSACTION
  1. UPDATE sales SET status='PAID', completed_at=NOW()
  2. INSERT INTO invoices (next serial number, BIR fields)
  3. INSERT INTO sale_payments (method, amount, reference)
  4. INSERT INTO stock_movements (SALE, negative quantities)
  5. INSERT INTO audit_ledger (SALE_PAID, payload snapshot)
COMMIT
// If ANY step fails → ROLLBACK, sale remains DRAFT
```

### Change Calculation Precision

```typescript
// Avoid floating-point errors
const tenderedCents = Math.round(tenderedAmount * 100)
const saleCents = Math.round(saleTotal * 100)
const changeCents = tenderedCents - saleCents
const change = changeCents / 100  // ₱55.00
```

### Payment Validation Rules

- Cash: tendered >= total (insufficient amount error)
- Card: reference required (min 5 chars)
- E-Wallet: reference required, provider selection
- Split: SUM(payments) = total exactly (no overpayment)

### Keyboard Shortcuts

- F1: Cash Payment
- F2: Card Payment
- F3: E-Wallet Payment
- F4: Split Payment
- Enter: Confirm payment
- Escape: Cancel payment (return to cart)

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- All payment operations work offline (100% SQLite, no network required)
- Atomic transaction ensures no partial sales (invoice without payment, etc.)
- Printer failure does not block sale completion (non-critical, can reprint)
- Change calculation uses integer cent arithmetic (avoid floating-point errors)
- FinalizeSale use-case is shared by all payment types (reusable transaction logic)
- Phase 1 = manual card terminals; Phase 2 = API integration (future)
