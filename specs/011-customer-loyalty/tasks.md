# Tasks: Customer Profiles & Loyalty

**Input**: Design documents from `/specs/011-customer-loyalty/`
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

- [ ] T001 Create database migration file at `src/db/schema/migrations/011_add_customer_loyalty_tables.sql` for customers, loyalty_transactions, store_credit_transactions, loyalty_tiers tables
- [ ] T002 [P] Create TypeScript interfaces in `src/types/customer.ts` for Customer, CustomerCreateInput, CustomerUpdateInput
- [ ] T003 [P] Create TypeScript interfaces in `src/types/loyalty.ts` for LoyaltyTransaction, LoyaltyTier, LoyaltyConfig
- [ ] T004 [P] Create TypeScript interfaces in `src/types/storeCredit.ts` for StoreCreditTransaction, StoreCreditPayment

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T005 Create CustomerRepository class in `src/db/repositories/CustomerRepository.ts` with CRUD methods (create, findById, findByMobile, update, deactivate)
- [ ] T006 [P] Create LoyaltyTransactionRepository class in `src/db/repositories/LoyaltyTransactionRepository.ts` with methods (create, findByCustomerId, sumPointsByCustomer)
- [ ] T007 [P] Create StoreCreditTransactionRepository class in `src/db/repositories/StoreCreditTransactionRepository.ts` with methods (create, findByCustomerId, sumCreditByCustomer)
- [ ] T008 Create utility functions in `src/utils/phoneNumberFormatter.ts` for Philippine mobile number formatting (09XXXXXXXXX format validation and display)
- [ ] T009 [P] Create utility functions in `src/utils/loyaltyCalculations.ts` for pure points calculation functions (calculatePointsEarned, calculateRedemptionDiscount)
- [ ] T010 [P] Create utility functions in `src/utils/balanceReconciliation.ts` for balance reconciliation helpers (reconcilePointsBalance, reconcileCreditBalance)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Create Customer Profile at Checkout (Priority: P1) 🎯 MVP

**Goal**: Quick customer enrollment at point of sale drives loyalty program adoption without slowing down checkout

**Independent Test**: Create a customer profile during a sale and verify that the customer record is saved with name/mobile and linked to the sale

### Implementation for User Story 1

- [ ] T011 [P] [US1] Create CreateCustomer use-case in `src/use-cases/customers/CreateCustomer.ts` with validation for name (required), mobile (unique), email, address, birthdate, TIN
- [ ] T012 [P] [US1] Create SearchCustomers use-case in `src/use-cases/customers/SearchCustomers.ts` with search by mobile number (exact match) and name (prefix match)
- [ ] T013 [US1] Create LinkCustomerToSale use-case in `src/use-cases/customers/LinkCustomerToSale.ts` to link customer_id to sale record
- [ ] T014 [P] [US1] Create useCustomerManager composable in `src/composables/useCustomerManager.ts` with methods: createCustomer, searchCustomers, setActiveCustomer
- [ ] T015 [P] [US1] Create useCustomerSearch composable in `src/composables/useCustomerSearch.ts` with debounced search (300ms delay) and autocomplete support
- [ ] T016 [P] [US1] Create CustomerQuickAddDialog component in `src/components/customers/CustomerQuickAddDialog.vue` for quick customer creation during checkout (name, mobile fields with validation)
- [ ] T017 [P] [US1] Create CustomerSearchDialog component in `src/components/customers/CustomerSearchDialog.vue` for searching customers by mobile/name with autocomplete dropdown
- [ ] T018 [US1] Integrate CustomerQuickAddDialog and CustomerSearchDialog into RegisterView at `src/views/register/RegisterView.vue` with "Add Customer" and "Search Customer" buttons
- [ ] T019 [US1] Add customer linking to cart state in `src/stores/cartStore.ts` with activeCustomer ref and linkCustomer method
- [ ] T020 [US1] Update sale creation logic in sale use-case to save customer_id when customer is linked to cart
- [ ] T021 [US1] Add duplicate mobile number validation in CreateCustomer use-case to prevent duplicate customers (UNIQUE constraint on mobile, display error "Mobile number already exists")
- [ ] T022 [US1] Add audit logging to CreateCustomer use-case to log CUSTOMER_CREATED event with payload (name, mobile, tier) to audit_ledger

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently - customers can be created and linked to sales

---

## Phase 4: User Story 2 - Loyalty Points Earning and Balance Tracking (Priority: P2)

**Goal**: Automatic points earning is the core value proposition of loyalty programs - customers want to see their points grow with each purchase

**Independent Test**: Link a customer to a sale and verify that points are calculated correctly, balance is updated, and receipt shows points earned

### Implementation for User Story 2

- [ ] T023 [P] [US2] Create CalculateLoyaltyPoints use-case in `src/use-cases/customers/CalculateLoyaltyPoints.ts` to calculate points based on sale total and customer tier (Bronze 1%, Silver 2%, Gold 3%)
- [ ] T024 [P] [US2] Create EarnLoyaltyPoints use-case in `src/use-cases/customers/EarnLoyaltyPoints.ts` to create loyalty_transaction (type=EARN) and update customer points_balance atomically using SQL transaction
- [ ] T025 [US2] Create RefundLoyaltyPoints use-case in `src/use-cases/customers/RefundLoyaltyPoints.ts` to reverse points on return (create loyalty_transaction with type=DEDUCT, negative points)
- [ ] T026 [P] [US2] Create useLoyaltyPoints composable in `src/composables/useLoyaltyPoints.ts` with methods: calculatePointsForSale, earnPoints, getCustomerTransactions, reconcileBalance
- [ ] T027 [US2] Create LoyaltyPointsDisplay component in `src/components/customers/LoyaltyPointsDisplay.vue` to show points balance and tier badge
- [ ] T028 [US2] Integrate loyalty points calculation into sale finalization workflow in cart store to automatically earn points when sale is completed with linked customer
- [ ] T029 [US2] Update receipt template to display loyalty points earned and total balance in footer (e.g., "Points earned: +25. Total points: 175")
- [ ] T030 [US2] Add loyalty_points_earned column to sales table via migration and store calculated points in sale record for reporting
- [ ] T031 [US2] Create loyalty program configuration seeding script to insert default loyalty tiers (Bronze 1%, Silver 2%, Gold 3%) into loyalty_tiers table
- [ ] T032 [US2] Implement balance reconciliation function in LoyaltyTransactionRepository to verify points_balance = SUM(loyalty_transactions.points) for data integrity checks

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently - customers earn points on every purchase

---

## Phase 5: User Story 3 - Loyalty Points Redemption (Priority: P3)

**Goal**: Points redemption is the payoff for customers - they need to use their points for tangible rewards

**Independent Test**: Create a customer with points balance, apply redemption during a sale, and verify that points are deducted and discount is applied correctly

### Implementation for User Story 3

- [ ] T033 [P] [US3] Create RedeemLoyaltyPoints use-case in `src/use-cases/customers/RedeemLoyaltyPoints.ts` with validation (sufficient points balance, minimum redemption threshold), create loyalty_transaction (type=REDEEM), apply cart discount
- [ ] T034 [US3] Update RefundLoyaltyPoints use-case to restore redeemed points on sale return (create loyalty_transaction with type=REFUND, positive points)
- [ ] T035 [P] [US3] Create LoyaltyRedemptionDialog component in `src/components/customers/LoyaltyRedemptionDialog.vue` for redeeming points with input (points to redeem), validation, and discount preview
- [ ] T036 [US3] Integrate loyalty redemption into cart store with redeemPoints method that calls RedeemLoyaltyPoints use-case and applies discount to cart
- [ ] T037 [US3] Add loyalty redemption button to RegisterView (enabled only when customer is linked and has sufficient points balance)
- [ ] T038 [US3] Update sale_discounts table via migration to add discount_type=LOYALTY_REDEMPTION and loyalty_transaction_id columns for linking redemptions to discounts
- [ ] T039 [US3] Store loyalty_points_redeemed in sales table and redemption amount in sale_discounts table for reporting and audit
- [ ] T040 [US3] Update receipt template to display loyalty redemption: "Points redeemed: -500. Discount: ₱500. Remaining points: 0"
- [ ] T041 [US3] Add minimum redemption threshold validation (default 100 points) in RedeemLoyaltyPoints use-case with error message "Minimum redemption is 100 points"

**Checkpoint**: All user stories 1, 2, AND 3 should now be independently functional - full loyalty earning and redemption cycle works

---

## Phase 6: User Story 4 - Store Credit Issuance and Payment (Priority: P4)

**Goal**: Store credit is valuable for returns management and customer retention but is secondary to basic loyalty points

**Independent Test**: Issue store credit to a customer and then apply it as payment on a new sale

### Implementation for User Story 4

- [ ] T042 [P] [US4] Create IssueStoreCredit use-case in `src/use-cases/customers/IssueStoreCredit.ts` with parameters (customer_id, amount, reason, approved_by_user_id), create store_credit_transaction (type=ISSUE), update credit_balance atomically
- [ ] T043 [P] [US4] Create UseStoreCredit use-case in `src/use-cases/customers/UseStoreCredit.ts` to apply store credit as payment method with validation (sufficient credit balance), create store_credit_transaction (type=USE), create sale_payment record
- [ ] T044 [US4] Create RefundStoreCredit use-case (optional for future) to restore credit on payment reversal
- [ ] T045 [P] [US4] Create useStoreCredit composable in `src/composables/useStoreCredit.ts` with methods: issueCredit, useCredit, getCustomerTransactions, reconcileBalance
- [ ] T046 [P] [US4] Create StoreCreditIssueDialog component in `src/components/customers/StoreCreditIssueDialog.vue` for managers to issue store credit with fields (amount, reason, requires approval)
- [ ] T047 [P] [US4] Create StoreCreditDisplay component in `src/components/customers/StoreCreditDisplay.vue` to show credit balance
- [ ] T048 [US4] Integrate store credit issuance into returns workflow (when refund method = "Store Credit", call IssueStoreCredit use-case)
- [ ] T049 [US4] Add store credit as payment method option in payment processing flow at `src/views/register/RegisterView.vue` with payment_method=STORE_CREDIT
- [ ] T050 [US4] Update receipt template to display store credit usage: "Store Credit: ₱800.00" in payment breakdown and "Remaining Credit: ₱0.00"
- [ ] T051 [US4] Add audit logging to IssueStoreCredit use-case to log STORE_CREDIT_ISSUED event with user_id, amount, reason to audit_ledger for manager accountability
- [ ] T052 [US4] Implement credit balance reconciliation in StoreCreditTransactionRepository to verify credit_balance = SUM(store_credit_transactions.amount)

**Checkpoint**: User Stories 1-4 complete - full customer loyalty and store credit cycle functional

---

## Phase 7: User Story 5 - Customer Purchase History (Priority: P5)

**Goal**: Purchase history provides customer service value and enables personalized marketing but is not essential for basic transactions

**Independent Test**: Create a customer with multiple linked sales and verify that purchase history displays all transactions with accurate details

### Implementation for User Story 5

- [ ] T053 [P] [US5] Create GetPurchaseHistory use-case in `src/use-cases/customers/GetPurchaseHistory.ts` to query sales WHERE customer_id=? with filters (date range, sale type) and return list sorted by date DESC
- [ ] T054 [P] [US5] Create usePurchaseHistory composable in `src/composables/usePurchaseHistory.ts` with methods: fetchPurchaseHistory, exportToCSV
- [ ] T055 [P] [US5] Create PurchaseHistoryTable component in `src/components/customers/PurchaseHistoryTable.vue` using DataTable component to display purchase history with columns (date, invoice, amount, payment method, cashier)
- [ ] T056 [P] [US5] Create CustomerDetailView at `src/views/customers/CustomerDetailView.vue` with tabs (Profile Info, Purchase History, Loyalty Transactions, Store Credit Transactions)
- [ ] T057 [US5] Integrate PurchaseHistoryTable into CustomerDetailView Purchase History tab with lazy loading (load when tab is active)
- [ ] T058 [US5] Add date range filter to PurchaseHistoryTable with presets (Last 30 days, Last 90 days, All time)
- [ ] T059 [US5] Add sale detail view link to PurchaseHistoryTable (click row to view full sale details including line items)
- [ ] T060 [US5] Add "Reprint Receipt" button to sale detail view in purchase history
- [ ] T061 [US5] Implement CSV export in usePurchaseHistory composable to export customer transactions with columns (date, invoice, items, amount, points earned, points redeemed)
- [ ] T062 [US5] Add export button to PurchaseHistoryTable toolbar (calls exportToCSV method)

**Checkpoint**: All user stories 1-5 complete - full customer loyalty feature functional

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T063 [P] Create CustomersView at `src/views/customers/CustomersView.vue` for customer list screen with search, create, and manage buttons
- [ ] T064 [P] Create CustomerTable component in `src/components/customers/CustomerTable.vue` using DataTable component to display customer list with columns (name, mobile, tier, points balance, credit balance)
- [ ] T065 [P] Create CustomerForm component in `src/components/customers/CustomerForm.vue` for create/edit customer profile with all fields (name, mobile, email, address, birthdate, TIN, tier)
- [ ] T066 [P] Create CustomerDetailCard component in `src/components/customers/CustomerDetailCard.vue` to display customer profile summary with loyalty info
- [ ] T067 [P] Create LoyaltyTransactionLog component in `src/components/customers/LoyaltyTransactionLog.vue` to display loyalty transaction history with type, points, date, reference sale
- [ ] T068 Add UpdateCustomer use-case in `src/use-cases/customers/UpdateCustomer.ts` to update customer profile fields with validation
- [ ] T069 Add DeactivateCustomer use-case in `src/use-cases/customers/DeactivateCustomer.ts` to soft-delete customers (set is_active=0)
- [ ] T070 Add GenerateCustomerReport use-case in `src/use-cases/customers/GenerateCustomerReport.ts` for loyalty program summary (total customers, total points issued, points liability)
- [ ] T071 Add customer tier upgrade UI in CustomerForm to allow managers to manually assign loyalty tier (BRONZE/SILVER/GOLD)
- [ ] T072 Add performance optimization indexes to database: idx_customers_mobile, idx_customers_name, idx_loyalty_transactions_customer, idx_store_credit_transactions_customer
- [ ] T073 [P] Add customer search performance testing to ensure lookup by mobile returns results in < 300ms for database with 50,000 customers
- [ ] T074 [P] Add points balance reconciliation background job (optional) to periodically verify balance integrity and log variances
- [ ] T075 Add permission checks to customer management screens (customers:manage permission required for create, edit, deactivate)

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
- **User Story 2 (P2)**: Depends on US1 (customer profiles must exist to earn points)
- **User Story 3 (P3)**: Depends on US2 (points must be earned before redemption)
- **User Story 4 (P4)**: Can start after Foundational (Phase 2) - Independent of loyalty points (US2/US3)
- **User Story 5 (P5)**: Depends on US1 (customer profiles), can work with or without US2-4

### Within Each User Story

- Use-cases before composables
- Composables before UI components
- Components before integration into views
- Core implementation before audit logging
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, US1 and US4 can start in parallel (US1 enables US2/US3, US4 is independent)
- Within each story, tasks marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members (with dependency awareness)

---

## Implementation Strategy

### MVP First (User Story 1-2 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (Customer profiles)
4. Complete Phase 4: User Story 2 (Points earning)
5. **STOP and VALIDATE**: Test US1+US2 independently
6. Deploy/demo if ready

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
   - Developer A: User Story 1 (Customer profiles)
   - Developer B: User Story 4 (Store credit - independent)
3. After US1 complete:
   - Developer A: User Story 2 (Points earning - depends on US1)
   - Developer C: User Story 5 (Purchase history - depends on US1)
4. After US2 complete:
   - Developer A: User Story 3 (Points redemption - depends on US2)
5. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
