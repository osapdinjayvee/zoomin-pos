# Tasks: Returns & Refunds

**Input**: Design documents from `/specs/009-returns-refunds/`
**Prerequisites**: plan.md (required), spec.md (required for user stories)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4, US5)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create returns module directory structure at `src/use-cases/returns/`, `src/components/returns/`, `src/composables/`, `src/stores/`
- [ ] T002 [P] Configure returns routes in `src/router/routes/returns.ts`
- [ ] T003 [P] Add returns navigation menu item in main navigation component

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Create returns database schema migration at `src/db/schema/migrations/009_add_return_tracking.sql` extending sales table with return_reason_code, approved_by_user_id, original_sale_id fields
- [ ] T005 [P] Create return policy table schema in migration with return_window_days, no_receipt_max_amount, restricted_categories fields
- [ ] T006 [P] Create return quantity tracking VIEW in migration aggregating returned quantities per original sale line
- [ ] T007 [P] Create TypeScript interfaces for ReturnPolicy, ReturnLine in `src/types/returns.ts`
- [ ] T008 [P] Create refund method enum in `src/types/refundMethods.ts` (CASH, CARD, EWALLET, STORE_CREDIT)
- [ ] T009 Create ReturnRepository in `src/db/repositories/ReturnRepository.ts` with returned quantity queries
- [ ] T010 [P] Create ReturnPolicyRepository in `src/db/repositories/ReturnPolicyRepository.ts` with policy CRUD
- [ ] T011 Create refund calculator utility in `src/utils/refundCalculator.ts` with proportional discount/tax calculation
- [ ] T012 [P] Create return policy evaluator utility in `src/utils/returnPolicyEvaluator.ts` with time window and category restriction checks
- [ ] T013 Seed default return policy: return_window_days=30, no_receipt_max_amount=500.00, high_value_return_threshold=5000.00
- [ ] T014 [P] Create return reason code constants in `src/types/returns.ts` (DEFECTIVE, WRONG_ITEM, CHANGED_MIND, NO_RECEIPT)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Return with Receipt (Priority: P1) 🎯 MVP

**Goal**: Enable cashiers to process returns by looking up original invoice and selecting items to refund

**Independent Test**: Create sale, search by invoice number, select 2 items for return, process cash refund, verify return sale created and stock restored

### Implementation for User Story 1

- [ ] T015 [P] [US1] Create ProcessReturn use-case in `src/use-cases/returns/ProcessReturn.ts` with atomic transaction creating return sale + stock movements + refund payment
- [ ] T016 [P] [US1] Create LookupInvoice use-case in `src/use-cases/returns/LookupInvoice.ts` searching sales by invoice number
- [ ] T017 [P] [US1] Create ValidateReturnQuantity use-case in `src/use-cases/returns/ValidateReturnQuantity.ts` checking returned qty <= original qty - already returned
- [ ] T018 [P] [US1] Create CalculateRefundAmount use-case in `src/use-cases/returns/CalculateRefundAmount.ts` with proportional tax/discount calculation
- [ ] T019 [US1] Create useReturns composable in `src/composables/useReturns.ts` with lookupInvoice(), selectReturnItems(), processReturn()
- [ ] T020 [US1] Create returnsStore in `src/stores/returnsStore.ts` with Pinia state for active return workflow
- [ ] T021 [P] [US1] Create InvoiceLookupDialog component in `src/components/returns/InvoiceLookupDialog.vue` with invoice number search input
- [ ] T022 [P] [US1] Create ReturnItemSelector component in `src/components/returns/ReturnItemSelector.vue` with checkboxes and quantity adjusters for each line item
- [ ] T023 [P] [US1] Create RefundMethodSelector component in `src/components/returns/RefundMethodSelector.vue` with CASH/CARD/EWALLET/STORE_CREDIT buttons
- [ ] T024 [P] [US1] Create ReturnSummaryView component in `src/components/returns/ReturnSummaryView.vue` showing selected items, refund total, refund method
- [ ] T025 [US1] Create ReturnsView in `src/views/returns/ReturnsView.vue` integrating lookup, item selection, and summary
- [ ] T026 [US1] Implement return sale creation with sale_type=RETURN, status=PAID, original_sale_id link in ProcessReturn use-case
- [ ] T027 [US1] Create return sale_lines with original_sale_line_id links and positive quantities in ProcessReturn use-case
- [ ] T028 [US1] Create RETURN stock movements with positive quantity to restore stock in RestoreStock use-case at `src/use-cases/returns/RestoreStock.ts`
- [ ] T029 [US1] Create refund sale_payment with is_refund=1 flag in ProcessRefundPayment use-case at `src/use-cases/returns/ProcessRefundPayment.ts`
- [ ] T030 [US1] Update shift expected_cash if refund method is CASH in ProcessReturn use-case
- [ ] T031 [US1] Create audit ledger entry for RETURN_PROCESSED event with original_sale_id, refund_amount, refund_method in ProcessReturn use-case
- [ ] T032 [P] [US1] Add permission check: only users with returns:process can access returns screen

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Partial Returns with Quantity Tracking (Priority: P2)

**Goal**: Allow partial quantity returns while preventing duplicate/over-returns through quantity tracking

**Independent Test**: Create sale with qty=5 for Product A, return qty=2, attempt to return qty=4 more (should fail with qty exceeded error)

### Implementation for User Story 2

- [ ] T033 [P] [US2] Extend ReturnItemSelector component to show already_returned_quantity and remaining_returnable_quantity per line
- [ ] T034 [P] [US2] Add quantity validation in ReturnItemSelector: max returnable = original_qty - already_returned_qty
- [ ] T035 [US2] Query return_quantity_tracking VIEW in LookupInvoice use-case to get returned quantities
- [ ] T036 [US2] Validate return quantities in ValidateReturnQuantity use-case before processing return
- [ ] T037 [US2] Display return history in InvoiceLookupDialog showing previous returns for selected invoice
- [ ] T038 [P] [US2] Create ReturnHistoryCard component in `src/components/returns/ReturnHistoryCard.vue` showing past returns with dates and quantities
- [ ] T039 [US2] Add proportional discount calculation in CalculateRefundAmount: discount_refund = original_discount * (return_qty / original_qty)
- [ ] T040 [US2] Add proportional tax calculation in CalculateRefundAmount: tax_refund = original_tax * (return_qty / original_qty)
- [ ] T041 [US2] Prevent return if requested_qty > remaining_returnable_qty with user-friendly error message
- [ ] T042 [P] [US2] Add unit tests for proportional refund calculation in `tests/unit/utils/refundCalculator.spec.ts`

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Refund Payment Routing (Priority: P3)

**Goal**: Suggest original payment method for refunds and support split payment proration

**Independent Test**: Create sale paid ₱600 cash + ₱400 card, return ₱300 worth, verify prorated refund suggestion (₱180 cash + ₱120 card)

### Implementation for User Story 3

- [ ] T043 [P] [US3] Create useRefundProcessor composable in `src/composables/useRefundProcessor.ts` with suggestRefundMethod(), prorateRefund()
- [ ] T044 [US3] Implement refund method suggestion logic: single payment → suggest same method, split payment → suggest proration
- [ ] T045 [US3] Calculate prorated refund amounts in prorateRefund(): refund_per_method = (original_payment_amount / total_paid) * total_refund
- [ ] T046 [P] [US3] Extend RefundMethodSelector component to show suggested refund method with "Use Suggested" button
- [ ] T047 [P] [US3] Add override option in RefundMethodSelector allowing cashier to select different refund method
- [ ] T048 [US3] Display split payment breakdown in ReturnSummaryView when proration is suggested
- [ ] T049 [US3] Support manual refund method selection overriding suggested method with confirmation dialog
- [ ] T050 [US3] Handle card refund reference input in RefundMethodSelector for terminal reference tracking
- [ ] T051 [P] [US3] Add store credit voucher creation placeholder in ProcessRefundPayment for future store credit feature
- [ ] T052 [US3] Create audit ledger entry logging refund method override if cashier selects different method

**Checkpoint**: At this point, User Stories 1, 2, AND 3 should all work independently

---

## Phase 6: User Story 4 - No-Receipt Returns with Supervisor Approval (Priority: P4)

**Goal**: Process returns without original invoice using current catalog price and supervisor approval

**Independent Test**: Scan product without invoice, request supervisor approval, enter supervisor PIN, process refund at current price, verify approved_by_user_id logged

### Implementation for User Story 4

- [ ] T053 [P] [US4] Create ProcessNoReceiptReturn use-case in `src/use-cases/returns/ProcessNoReceiptReturn.ts` with supervisor approval validation
- [ ] T054 [P] [US4] Create ValidateReturnPolicy use-case in `src/use-cases/returns/ValidateReturnPolicy.ts` checking time window, category restrictions, amount limits
- [ ] T055 [US4] Create useReturnPolicy composable in `src/composables/useReturnPolicy.ts` with validateReturn(), checkTimeWindow(), checkAmountLimits()
- [ ] T056 [P] [US4] Create NoReceiptReturnForm component in `src/components/returns/NoReceiptReturnForm.vue` with product search, quantity input
- [ ] T057 [P] [US4] Create PolicyViolationWarning component in `src/components/returns/PolicyViolationWarning.vue` showing policy violations and override requirement
- [ ] T058 [US4] Integrate SupervisorApprovalDialog from auth module for no-receipt approval workflow
- [ ] T059 [US4] Validate supervisor has returns:no_receipt permission before approving in ProcessNoReceiptReturn use-case
- [ ] T060 [US4] Validate refund amount <= no_receipt_max_amount policy limit in ValidateReturnPolicy use-case
- [ ] T061 [US4] Create return sale with original_sale_id=NULL for no-receipt returns in ProcessNoReceiptReturn use-case
- [ ] T062 [US4] Use current catalog price instead of historical sale price for no-receipt returns
- [ ] T063 [US4] Log dual-user audit entry (cashier + supervisor) for NO_RECEIPT_RETURN_APPROVED event
- [ ] T064 [P] [US4] Add no-receipt tab/option in ReturnsView to switch between receipt-based and no-receipt workflows

**Checkpoint**: At this point, User Stories 1, 2, 3, AND 4 should all work independently

---

## Phase 7: User Story 5 - Exchange Workflow (Priority: P5)

**Goal**: Process item exchanges as return + new sale with price difference handling

**Independent Test**: Return Product A (₱100), exchange for Product B (₱120), collect ₱20 price difference, verify linked return and sale transactions

### Implementation for User Story 5

- [ ] T065 [P] [US5] Create ProcessExchange use-case in `src/use-cases/returns/ProcessExchange.ts` orchestrating return + new sale
- [ ] T066 [US5] Create useExchange composable in `src/composables/useExchange.ts` with processExchange(), calculatePriceDifference()
- [ ] T067 [P] [US5] Create ExchangeWorkflow component in `src/components/returns/ExchangeWorkflow.vue` showing return items and new items side-by-side
- [ ] T068 [P] [US5] Create PriceDifferenceDisplay component in `src/components/returns/PriceDifferenceDisplay.vue` showing customer owes or receives difference
- [ ] T069 [US5] Create ExchangeView in `src/views/sales/ExchangeView.vue` integrating return selection and new sale creation
- [ ] T070 [US5] Call ProcessReturn use-case to create return transaction in ProcessExchange
- [ ] T071 [US5] Call PerformSale use-case from sales module to create new sale transaction in ProcessExchange
- [ ] T072 [US5] Calculate price difference: new_sale_total - return_refund_total in ProcessExchange
- [ ] T073 [US5] Collect additional payment if price difference > 0 (customer owes) using payment tender workflow
- [ ] T074 [US5] Issue additional refund if price difference < 0 (customer receives) using refund payment workflow
- [ ] T075 [US5] Link return and new sale with exchange_transaction_id for traceability (optional field)
- [ ] T076 [US5] Create audit ledger entry for EXCHANGE_COMPLETED event with both sale IDs and price difference
- [ ] T077 [P] [US5] Add exchange option button in ReturnsView to switch to exchange workflow

**Checkpoint**: All user stories should now be independently functional

---

## Phase 8: BIR Compliance Integration

**Purpose**: Return invoice generation and fiscal journal integration

- [ ] T078 [P] Create CreateReturnInvoice use-case in `src/use-cases/returns/CreateReturnInvoice.ts` generating BIR-compliant return invoices
- [ ] T079 Create return invoice with invoice_type=RETURN, original_invoice_id link in CreateReturnInvoice use-case
- [ ] T080 [P] Create return invoice_lines from return sale_lines in CreateReturnInvoice use-case
- [ ] T081 Get next return invoice number from invoice_series in CreateReturnInvoice use-case
- [ ] T082 [P] Create ReturnReceiptPreview component in `src/components/returns/ReturnReceiptPreview.vue` showing return invoice format
- [ ] T083 Print return receipt with "RETURN INVOICE" header and original invoice reference
- [ ] T084 [P] Update fiscal journal exports to include returns as negative sales or separate return entries
- [ ] T085 Include return amounts in Z-reading calculation: Net Sales = Gross Sales - Returns

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T086 [P] Add error handling and user-friendly error messages in return components
- [ ] T087 [P] Add loading states and spinners during return processing (invoice lookup, return finalization)
- [ ] T088 Create return notification system for high-value returns and policy violations
- [ ] T089 [P] Add accessibility attributes (aria-labels, keyboard navigation) to return components
- [ ] T090 [P] Add barcode scanning support in InvoiceLookupDialog for invoice barcode lookup
- [ ] T091 Implement return receipt formatting with thermal printer integration
- [ ] T092 [P] Create return analytics dashboard showing return rate, top returned products, return reasons
- [ ] T093 Add export functionality for return history (CSV export for analysis)
- [ ] T094 Performance optimization: index sales by original_sale_id for fast return lookup
- [ ] T095 [P] Create damaged item workflow: mark returned items as non-sellable with location=DEFECTIVE

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-7)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3 → P4 → P5)
- **BIR Compliance (Phase 8)**: Depends on User Story 1 (P1) completion - extends return processing with invoicing
- **Polish (Phase 9)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - Extends US1 return item selection but independently testable
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - Extends US1 refund processing but independently testable
- **User Story 4 (P4)**: Can start after Foundational (Phase 2) - Alternative workflow to US1 but independently testable
- **User Story 5 (P5)**: Can start after Foundational (Phase 2) - Combines return with sale, independently testable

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
- Return sales use sale_type=RETURN with original_sale_id link for traceability
- All return operations are atomic transactions (return sale + stock + refund + audit)
- Supervisor approval required for no-receipt returns and high-value returns (configurable thresholds)
- Stock is always restored via RETURN movements; damaged items require separate ADJUST movement
