# Tasks: Discount Management

**Input**: Design documents from `/specs/012-discount-management/`
**Prerequisites**: plan.md (required), spec.md (required for user stories)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Paths shown below assume single project structure with `src/` at repository root
- All paths are relative to project root: `D:\Projects\ZoomIn\NEW\zoomin-pos-app\`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create database migration file at `src/db/schema/migrations/012_add_discount_tables.sql` for sale_discounts, promotional_rules, discount_configuration tables
- [ ] T002 [P] Create TypeScript interfaces in `src/types/discount.ts` for Discount, ApplyDiscountOptions, AppliedDiscount
- [ ] T003 [P] Create TypeScript interfaces in `src/types/discountTypes.ts` for DiscountType enum, PromoType enum, ApprovalStatus enum
- [ ] T004 [P] Create TypeScript interfaces in `src/types/approval.ts` for ApprovalRequest, ApprovalResult

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T005 Create SaleDiscountRepository class in `src/db/repositories/SaleDiscountRepository.ts` with CRUD methods (create, findBySaleId, findByLineId, update)
- [ ] T006 [P] Create PromoRuleRepository class in `src/db/repositories/PromoRuleRepository.ts` with methods (create, findActive, findByType, update, deactivate)
- [ ] T007 [P] Create DiscountConfigRepository class in `src/db/repositories/DiscountConfigRepository.ts` with methods (get, update) for store discount configuration
- [ ] T008 Create utility functions in `src/utils/discountCalculations.ts` for pure discount math (calculatePercentageDiscount, calculateFixedDiscount, applyDiscountPrecedence)
- [ ] T009 [P] Create utility functions in `src/utils/discountValidation.ts` for validation rules (validateDiscountAmount, checkOverDiscount, checkApprovalRequired)
- [ ] T010 [P] Create utility functions in `src/utils/discountFormatters.ts` for discount display strings (formatDiscountDisplay, formatPercentage)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Line-Item Percentage Discount (Priority: P1) 🎯 MVP

**Goal**: Line-item discounts are the most common discount type - cashiers need this for price matching, damaged goods, and promotional items

**Independent Test**: Add a product to cart, apply a 10% discount, and verify that the line total updates correctly and receipt shows discount

### Implementation for User Story 1

- [ ] T011 [P] [US1] Create ApplyLineDiscount use-case in `src/use-cases/discount/ApplyLineDiscount.ts` with validation (0-100% or ₱0-line total), calculate discount amount, create sale_discount record
- [ ] T012 [P] [US1] Create ValidateDiscountAmount use-case in `src/use-cases/discount/ValidateDiscountAmount.ts` to prevent over-discounting (>100% of line price)
- [ ] T013 [US1] Create RemoveDiscount use-case in `src/use-cases/discount/RemoveDiscount.ts` to remove discount from line or cart before sale finalization
- [ ] T014 [P] [US1] Create useDiscountManager composable in `src/composables/useDiscountManager.ts` with methods: applyDiscount, removeDiscount, validateDiscount, recalculateTotals
- [ ] T015 [P] [US1] Create useDiscountValidation composable in `src/composables/useDiscountValidation.ts` with validation functions: validateLineDiscount, validateCartDiscount, checkApprovalRequired
- [ ] T016 [P] [US1] Create DiscountDialog component in `src/components/discount/DiscountDialog.vue` for line/cart discount entry with radio group (percentage vs fixed amount) and input validation
- [ ] T017 [P] [US1] Create DiscountTypeSelector component in `src/components/discount/DiscountTypeSelector.vue` as radio group for percentage vs fixed amount selection
- [ ] T018 [P] [US1] Create DiscountAmountInput component in `src/components/discount/DiscountAmountInput.vue` with validation (0-100% or ₱0-max amount)
- [ ] T019 [P] [US1] Create DiscountBadge component in `src/components/discount/DiscountBadge.vue` to display applied discount badge (e.g., "10% OFF" or "-₱50") with color coding by type
- [ ] T020 [US1] Integrate DiscountDialog into RegisterView at `src/views/register/RegisterView.vue` with F6 keyboard shortcut for line discount
- [ ] T021 [US1] Add discount display to CartLineItem component in `src/components/register/CartLineItem.vue` to show discount badge and updated line total
- [ ] T022 [US1] Update cart store in `src/stores/cartStore.ts` to track line discounts and recalculate line totals when discount is applied
- [ ] T023 [US1] Update sale creation logic to save sale_discount records with type=LINE_ITEM, line_id, amount, percentage, reason
- [ ] T024 [US1] Update receipt template to display line discounts: "Original: ₱500, Discount: -₱50 (10%), Total: ₱450"
- [ ] T025 [US1] Add audit logging to ApplyLineDiscount use-case to log DISCOUNT_APPLIED event with discount_type, amount, user_id to audit_ledger

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently - line discounts work

---

## Phase 4: User Story 2 - Cart-Level Discount (Priority: P2)

**Goal**: Cart discounts enable volume pricing and promotional campaigns

**Independent Test**: Build a multi-item cart and apply a cart discount, verifying that total updates and receipt displays correctly

### Implementation for User Story 2

- [ ] T026 [P] [US2] Create ApplyCartDiscount use-case in `src/use-cases/discount/ApplyCartDiscount.ts` with validation (0-100% or ₱0-cart subtotal), calculate discount on subtotal after line discounts, create sale_discount record
- [ ] T027 [US2] Update ValidateDiscountAmount use-case to handle cart discount validation (cannot exceed cart subtotal after line discounts)
- [ ] T028 [US2] Update useDiscountValidation composable to add validateCartDiscount and validateDiscountStacking (line + cart allowed, senior + PWD blocked)
- [ ] T029 [US2] Update DiscountDialog component to support cart discount mode (triggered with cart_discount parameter)
- [ ] T030 [US2] Create DiscountSummaryPanel component in `src/components/discount/DiscountSummaryPanel.vue` to show cart summary with itemized discounts (line discounts + cart discount)
- [ ] T031 [US2] Integrate cart discount into RegisterView with F7 keyboard shortcut for cart discount
- [ ] T032 [US2] Update cart store to track cart-level discount and recalculate cart total with discount precedence (line discounts first, then cart discount on subtotal)
- [ ] T033 [US2] Update sale creation logic to save cart-level sale_discount records with type=CART, line_id=NULL, amount, percentage
- [ ] T034 [US2] Update receipt template to display cart discount: "Subtotal: ₱2,000, Cart Discount: -₱200, Total: ₱1,800"
- [ ] T035 [US2] Update tax recalculation logic to apply VAT on discounted subtotal (subtotal after line discounts and cart discount)

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently - line and cart discounts functional

---

## Phase 5: User Story 3 - Senior Citizen / PWD Discount (Priority: P3)

**Goal**: Senior/PWD discounts are legally mandated in Philippines but require special handling (ID verification, separate reporting)

**Independent Test**: Apply senior discount to a cart and verify 20% discount is applied correctly with ID tracking

### Implementation for User Story 3

- [ ] T036 [P] [US3] Create ApplySeniorDiscount use-case in `src/use-cases/discount/ApplySeniorDiscount.ts` with 20% discount calculation, senior_id validation (required), VAT exemption calculation, create sale_discount record with is_vat_exempt=1
- [ ] T037 [P] [US3] Create ApplyPwdDiscount use-case in `src/use-cases/discount/ApplyPwdDiscount.ts` with same logic as ApplySeniorDiscount (20% discount, PWD ID required)
- [ ] T038 [US3] Update useDiscountValidation composable to add validateDiscountStacking for senior + PWD conflict (only one per transaction)
- [ ] T039 [P] [US3] Create SeniorDiscountDialog component in `src/components/discount/SeniorDiscountDialog.vue` with radio group (Senior Citizen vs PWD) and ID number input (required)
- [ ] T040 [US3] Integrate SeniorDiscountDialog into RegisterView with F8 keyboard shortcut for senior/PWD discount
- [ ] T041 [US3] Update cart store to track senior/PWD discount and prevent stacking with other senior/PWD discounts
- [ ] T042 [US3] Update sale creation logic to save senior/PWD sale_discount records with type=SENIOR_CITIZEN or PWD, senior_id, is_vat_exempt=1
- [ ] T043 [US3] Update sales table via migration to add has_senior_pwd_discount flag for BIR reporting segregation
- [ ] T044 [US3] Update receipt template to display senior/PWD discount with ID: "SENIOR CITIZEN DISCOUNT - ID: SC-1234567 - 20% - ₱240"
- [ ] T045 [US3] Update VAT calculation logic to reduce VAT amount by VAT-exempt amount for senior/PWD discounts (vat_amount -= discount_amount * 0.12)

**Checkpoint**: All user stories 1, 2, AND 3 should now be independently functional - senior/PWD discounts work with BIR compliance

---

## Phase 6: User Story 4 - Promotional Discount Rules (Priority: P4)

**Goal**: Automated promotional rules reduce cashier effort and ensure consistent application

**Independent Test**: Configure a simple promo rule and scan qualifying products to trigger auto-discount

### Implementation for User Story 4

- [ ] T046 [P] [US4] Create ValidatePromoRule use-case in `src/use-cases/discount/ValidatePromoRule.ts` to check if cart qualifies for promo (min quantity, min spend, date range, product eligibility)
- [ ] T047 [P] [US4] Create ApplyPromoDiscount use-case in `src/use-cases/discount/ApplyPromoDiscount.ts` to apply promo discount based on promo rule type (BUY_X_GET_Y, MIN_SPEND, PERCENTAGE_OFF)
- [ ] T048 [US4] Create CreatePromoRule use-case in `src/use-cases/discount/CreatePromoRule.ts` for admin to create promotional rules with validation (name, type, conditions, discount action, date range)
- [ ] T049 [US4] Create DeactivatePromoRule use-case in `src/use-cases/discount/DeactivatePromoRule.ts` to deactivate promo rules (set is_active=0)
- [ ] T050 [P] [US4] Create usePromoRuleEngine composable in `src/composables/usePromoRuleEngine.ts` with methods: checkPromoEligibility, applyBestPromo, fetchActivePromos
- [ ] T051 [P] [US4] Create PromoRuleForm component in `src/components/discount/PromoRuleForm.vue` for create/edit promo rule with fields (name, type, conditions, discount, dates)
- [ ] T052 [P] [US4] Create PromoRuleCard component in `src/components/discount/PromoRuleCard.vue` to display active promo rules (admin view)
- [ ] T053 [US4] Create PromoRulesView at `src/views/admin/PromoRulesView.vue` for managing promotional rules (list, create, edit, deactivate)
- [ ] T054 [US4] Integrate promo rule engine into cart store to auto-detect qualifying promos when items are added and apply best promo
- [ ] T055 [US4] Update sale creation logic to save promo discount records with type=PROMO, promo_rule_id for tracking
- [ ] T056 [US4] Update receipt template to display promo: "PROMO: Buy 2 Get 1 Free - ₱500 savings"
- [ ] T057 [US4] Implement "Buy X Get Y" promo logic in ApplyPromoDiscount use-case to apply 100% discount to lowest-priced qualifying item
- [ ] T058 [US4] Implement "Min Spend" promo logic in ApplyPromoDiscount use-case to apply discount when cart total exceeds threshold

**Checkpoint**: User Stories 1-4 complete - manual and automated discounts functional

---

## Phase 7: User Story 5 - Supervisor Approval for Large Discounts (Priority: P5)

**Goal**: Supervisor approval prevents fraud and unauthorized price reductions

**Independent Test**: Attempt large discount without approval (should block), then with supervisor PIN (should succeed), verifying audit log captures both users

### Implementation for User Story 5

- [ ] T059 [P] [US5] Create RequestSupervisorApproval use-case in `src/use-cases/discount/RequestSupervisorApproval.ts` to initiate approval workflow (check threshold exceeded, create pending approval request)
- [ ] T060 [P] [US5] Create ApproveLargeDiscount use-case in `src/use-cases/discount/ApproveLargeDiscount.ts` to validate supervisor PIN, approve discount, update sale_discount record with approved_by_user_id
- [ ] T061 [US5] Update ApplyLineDiscount and ApplyCartDiscount use-cases to check approval threshold and trigger RequestSupervisorApproval if exceeded
- [ ] T062 [P] [US5] Create useDiscountApproval composable in `src/composables/useDiscountApproval.ts` with methods: requestApproval, approveDiscount, cancelApproval, and 60s timeout logic
- [ ] T063 [P] [US5] Create SupervisorApprovalDialog component in `src/components/discount/SupervisorApprovalDialog.vue` with PIN input (masked), reason textarea, 60s countdown timer
- [ ] T064 [US5] Integrate supervisor approval workflow into discount application flow (show SupervisorApprovalDialog when threshold exceeded)
- [ ] T065 [US5] Create approvalStore in `src/stores/approvalStore.ts` to track pending approval requests and supervisor approval state
- [ ] T066 [US5] Update sale_discount records to include approved_by_user_id and approval_reason columns for dual-user audit trail
- [ ] T067 [US5] Add audit logging to ApproveLargeDiscount use-case to log DISCOUNT_APPROVED event with cashier_user_id, supervisor_user_id, discount_amount, approval_reason to audit_ledger
- [ ] T068 [US5] Implement timeout logic in useDiscountApproval composable (auto-cancel approval request after 60 seconds with error message)
- [ ] T069 [US5] Load discount configuration from discount_configuration table to get approval thresholds (line_discount_approval_threshold_pct, cart_discount_approval_threshold_amount)
- [ ] T070 [US5] Seed default discount configuration (line threshold 20%, cart threshold ₱500, senior/PWD no approval)

**Checkpoint**: All user stories 1-5 complete - full discount management with supervisor approval functional

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T071 [P] Create GenerateDiscountReport use-case in `src/use-cases/discount/GenerateDiscountReport.ts` for discount summary reports (by type, by cashier, senior/PWD segregation)
- [ ] T072 [P] Create DiscountReportsView at `src/views/admin/DiscountReportsView.vue` for discount analysis reports (revenue, margin, negative-margin alerts)
- [ ] T073 [P] Create DiscountBreakdown component in `src/components/discount/DiscountBreakdown.vue` to show discount calculation steps (visual breakdown)
- [ ] T074 [P] Create DiscountReasonInput component in `src/components/discount/DiscountReasonInput.vue` as optional reason textarea (if configured to require reason)
- [ ] T075 Add performance optimization indexes to database: idx_sale_discounts_sale, idx_sale_discounts_type, idx_sale_discounts_vat_exempt, idx_promo_rules_active
- [ ] T076 Add permission checks to discount operations (cashiers can apply discounts, managers can create promo rules and view reports)
- [ ] T077 Add discount stacking conflict detection in useDiscountValidation composable (prevent senior + PWD, multiple cart discounts unless configured)
- [ ] T078 [P] Add discount reporting tests to verify senior/PWD segregation for BIR compliance (100% of senior/PWD discounts marked as VAT-exempt)
- [ ] T079 Add keyboard shortcuts documentation (F6 line discount, F7 cart discount, F8 senior/PWD discount)
- [ ] T080 Add BIR eSales Journal export format support for senior/PWD discount segregation in reporting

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
- **User Story 2 (P2)**: Depends on US1 (cart discount builds on line discount precedence logic)
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - Independent but may integrate with US1/US2 stacking rules
- **User Story 4 (P4)**: Can start after Foundational (Phase 2) - Independent promo system
- **User Story 5 (P5)**: Depends on US1 and US2 (approval applies to line and cart discounts)

### Within Each User Story

- Use-cases before composables
- Composables before UI components
- Components before integration into views
- Core implementation before audit logging
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, US1, US3, US4 can start in parallel (US2 depends on US1, US5 depends on US1+US2)
- Within each story, tasks marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members (with dependency awareness)

---

## Implementation Strategy

### MVP First (User Story 1-2 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (Line discounts)
4. Complete Phase 4: User Story 2 (Cart discounts)
5. **STOP and VALIDATE**: Test US1+US2 independently
6. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo (BIR compliance)
5. Add User Story 4 → Test independently → Deploy/Demo (Promo automation)
6. Add User Story 5 → Test independently → Deploy/Demo (Approval workflow)
7. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (Line discounts)
   - Developer B: User Story 3 (Senior/PWD - independent)
   - Developer C: User Story 4 (Promo rules - independent)
3. After US1 complete:
   - Developer A: User Story 2 (Cart discounts - depends on US1)
4. After US1+US2 complete:
   - Developer A: User Story 5 (Approval - depends on US1+US2)
5. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
