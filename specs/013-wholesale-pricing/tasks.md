# Tasks: Wholesale Pricing

**Input**: Design documents from `/specs/013-wholesale-pricing/`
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

- [X] T001 Create database migration file at `src/db/schema/migrations/013_add_pricing_tables.sql` for price_lists, price_list_items, quantity_price_tiers, customer_specific_prices tables
- [ ] T002 [P] Create TypeScript interfaces in `src/types/pricing.ts` for PriceList, PriceListItem, QuantityTier, CustomerPrice
- [ ] T003 [P] Create TypeScript interfaces in `src/types/priceResolution.ts` for PriceResolutionResult, PricingType enum

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Create PriceListRepository class in `src/db/repositories/PriceListRepository.ts` with CRUD methods (create, findById, findByStoreId, update, deactivate)
- [ ] T005 [P] Create PriceListItemRepository class in `src/db/repositories/PriceListItemRepository.ts` with methods (create, bulkInsert, findByPriceListId, findByProductAndPriceList, update, delete)
- [ ] T006 [P] Create QuantityTierRepository class in `src/db/repositories/QuantityTierRepository.ts` with methods (create, findByProduct, findByProductAndQuantity, update, delete)
- [ ] T007 [P] Create CustomerPriceRepository class in `src/db/repositories/CustomerPriceRepository.ts` with methods (create, findByCustomerAndProduct, findValidPrice, update, delete)
- [ ] T008 Create utility functions in `src/utils/priceCalculations.ts` for pure price resolution functions (resolvePricePrecedence, calculateQuantityTierPrice)
- [ ] T009 [P] Create utility functions in `src/utils/csvParser.ts` for CSV parsing and validation (parseCSV, validatePriceListCSV)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Apply Price List to Customer (Priority: P1) 🎯 MVP

**Goal**: Basic price list assignment to customers is the foundation of wholesale pricing - different customers pay different prices for the same products

**Independent Test**: Create a customer with an assigned price list, link the customer to a sale, and verify that products use the price list prices instead of base retail prices

### Implementation for User Story 1

- [ ] T010 [P] [US1] Create ResolvePriceForProduct use-case in `src/use-cases/pricing/ResolvePriceForProduct.ts` to resolve price with precedence (customer-specific > quantity tier > price list > base retail)
- [ ] T011 [P] [US1] Create AssignPriceListToCustomer use-case in `src/use-cases/pricing/AssignPriceListToCustomer.ts` to assign default_price_list_id to customer record
- [ ] T012 [US1] Create CreatePriceList use-case in `src/use-cases/pricing/CreatePriceList.ts` for creating new price lists with validation (name, description, effective dates)
- [ ] T013 [US1] Create UpdatePriceListItems use-case in `src/use-cases/pricing/UpdatePriceListItems.ts` to add/edit price list items (product_id, price)
- [ ] T014 [P] [US1] Create usePriceResolution composable in `src/composables/usePriceResolution.ts` with methods: resolvePrice, resolvePriceSync (for reactive computed)
- [ ] T015 [P] [US1] Create usePriceListManager composable in `src/composables/usePriceListManager.ts` with methods: fetchPriceLists, createPriceList, updatePriceList, deactivatePriceList, assignPriceListToCustomer
- [ ] T016 [P] [US1] Create PriceResolutionDisplay component in `src/components/pricing/PriceResolutionDisplay.vue` to show price breakdown (base → list → quantity → custom)
- [ ] T017 [US1] Integrate price resolution into cart store in `src/stores/cartStore.ts` to call usePriceResolution when adding items to cart with linked customer
- [ ] T018 [US1] Update customers table via migration to add default_price_list_id column (references price_lists.id, nullable)
- [ ] T019 [US1] Update sale_lines table via migration to add price_list_id, pricing_type (RETAIL/PRICE_LIST/QUANTITY_BREAK/CUSTOMER_SPECIFIC), quantity_tier_id columns
- [ ] T020 [US1] Update product add to cart logic to resolve price based on active customer's price list before adding line item
- [ ] T021 [US1] Update receipt template to optionally display price list name (e.g., "Wholesale Price") if pricing_type != RETAIL
- [ ] T022 [US1] Add audit logging when price list is assigned to customer (log event PRICE_LIST_ASSIGNED with customer_id, price_list_id to audit_ledger)

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently - price lists can be assigned and applied

---

## Phase 4: User Story 2 - Quantity-Based Pricing (Priority: P2)

**Goal**: Quantity breaks encourage bulk purchases and enable volume-based pricing without manual cashier intervention

**Independent Test**: Configure quantity breaks for a product and scan various quantities to verify that the correct tier price is applied automatically

### Implementation for User Story 2

- [ ] T023 [P] [US2] Create ConfigureQuantityTiers use-case in `src/use-cases/pricing/ConfigureQuantityTiers.ts` to create/update quantity tiers with validation (min_quantity > 0, no overlaps)
- [ ] T024 [US2] Update ResolvePriceForProduct use-case to include quantity tier detection (check quantity falls within min/max range) and apply tier price
- [ ] T025 [P] [US2] Create QuantityTierForm component in `src/components/pricing/QuantityTierForm.vue` for configuring quantity breaks (tier 1: 1-9 units, tier 2: 10-49, tier 3: 50+)
- [ ] T026 [US2] Create QuantityTierManagerView at `src/views/pricing/QuantityTierManagerView.vue` for managing quantity breaks for products
- [ ] T027 [US2] Update cart store to re-resolve price when quantity is updated in cart (detect tier change and reprice line)
- [ ] T028 [US2] Update product line display in RegisterView to show quantity tier indicator (e.g., "Tier 3: ₱80/unit (50+ units)")
- [ ] T029 [US2] Add quantity_tier_id to sale_lines table and save tier used for reporting (track bulk sales vs retail sales)
- [ ] T030 [US2] Add validation in ConfigureQuantityTiers use-case to prevent overlapping quantity ranges (validate min/max boundaries)

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently - price lists and quantity breaks functional

---

## Phase 5: User Story 3 - Customer-Specific Pricing Agreements (Priority: P3)

**Goal**: Customer-specific pricing enables custom contracts with high-value customers but requires more complex price resolution logic

**Independent Test**: Create a customer-specific price for a product, link that customer to a sale, and verify the custom price overrides all other pricing

### Implementation for User Story 3

- [ ] T031 [P] [US3] Create SetCustomerSpecificPrice use-case in `src/use-cases/pricing/SetCustomerSpecificPrice.ts` with validation (customer_id, product_id, price, valid_from, valid_until)
- [ ] T032 [US3] Update ResolvePriceForProduct use-case to check customer-specific price first (highest precedence) with date validation (valid_from <= today <= valid_until)
- [ ] T033 [P] [US3] Create CustomerPriceForm component in `src/components/pricing/CustomerPriceForm.vue` for creating customer-specific pricing dialog with fields (customer, product, price, valid dates)
- [ ] T034 [US3] Update price resolution display to highlight custom agreement price (e.g., "Custom Agreement Price: ₱75")
- [ ] T035 [US3] Update sale_lines table to log pricing_type=CUSTOMER_SPECIFIC when custom price is used for audit and margin reporting
- [ ] T036 [US3] Add expiration date check in ResolvePriceForProduct use-case (ignore expired customer prices, fall back to price list or base)
- [ ] T037 [US3] Add audit logging when customer-specific price is created (log CUSTOMER_PRICE_SET event with customer_id, product_id, price, user_id to audit_ledger)

**Checkpoint**: All user stories 1, 2, AND 3 should now be independently functional - full price precedence hierarchy works

---

## Phase 6: User Story 4 - Price List Management Interface (Priority: P4)

**Goal**: A UI for managing price lists is essential for non-technical users to maintain pricing without database access

**Independent Test**: Create a price list through the UI, add products, assign to customers, and verify that sales use the new price list correctly

### Implementation for User Story 4

- [ ] T038 [P] [US4] Create ImportPriceListFromCSV use-case in `src/use-cases/pricing/ImportPriceListFromCSV.ts` with validation (SKU exists, price format, duplicates), bulk insert price_list_items
- [ ] T039 [P] [US4] Create usePriceListImporter composable in `src/composables/usePriceListImporter.ts` with methods: validateCSV, importPriceList, and progress tracking (0-100%)
- [ ] T040 [P] [US4] Create PriceListForm component in `src/components/pricing/PriceListForm.vue` for create/edit price list with fields (name, description, effective_date_start, effective_date_end)
- [ ] T041 [P] [US4] Create PriceListItemForm component in `src/components/pricing/PriceListItemForm.vue` for manually adding products to price list (select product, enter price)
- [ ] T042 [P] [US4] Create PriceListImportDialog component in `src/components/pricing/PriceListImportDialog.vue` for CSV import with upload, validation preview, and import confirmation
- [ ] T043 [P] [US4] Create PriceListTable component in `src/components/pricing/PriceListTable.vue` using DataTable component to display price lists with columns (name, description, effective dates, is_active)
- [ ] T044 [US4] Create PriceListsView at `src/views/pricing/PriceListsView.vue` for price list management screen (list all price lists, create, edit, deactivate)
- [ ] T045 [US4] Create PriceListDetailView at `src/views/pricing/PriceListDetailView.vue` for editing price list details and items with tabs (Info, Items, Assigned Customers)
- [ ] T046 [US4] Add CSV validation in usePriceListImporter composable (check all SKUs exist, detect duplicates, validate price format, check price < cost with warning)
- [ ] T047 [US4] Add bulk import progress indicator to PriceListImportDialog (show "Importing 200 items... 45% complete")
- [ ] T048 [US4] Add "Assign to Customer" functionality in CustomerForm component to select default_price_list_id from dropdown
- [ ] T049 [US4] Add validation in deactivate price list logic to check if customers are assigned and display warning "X customers are using this price list"

**Checkpoint**: User Stories 1-4 complete - full price list management UI functional

---

## Phase 7: User Story 5 - Price List Reporting and Analysis (Priority: P5)

**Goal**: Reporting enables data-driven pricing decisions and identifies margin erosion

**Independent Test**: Create sales with different price lists and run the pricing report to verify accurate revenue, margin, and customer breakdowns

### Implementation for User Story 5

- [ ] T050 [P] [US5] Create GeneratePricingReport use-case in `src/use-cases/pricing/GeneratePricingReport.ts` with report types (REVENUE_BY_PRICE_LIST, CUSTOMER_PRICING, NEGATIVE_MARGIN) and date range filters
- [ ] T051 [P] [US5] Create usePricingReports composable in `src/composables/usePricingReports.ts` with methods: generateReport, exportToCSV
- [ ] T052 [P] [US5] Create PricingReportViewer component in `src/components/pricing/PricingReportViewer.vue` using DataTable component to display pricing reports
- [ ] T053 [US5] Create PricingReportsView at `src/views/pricing/PricingReportsView.vue` for pricing reports screen with filters (date range, price list, customer)
- [ ] T054 [US5] Add SQL query for revenue by price list report: GROUP BY price_list_id, calculate SUM(total) as revenue, SUM(cost) as total_cost, gross_margin_pct
- [ ] T055 [US5] Add SQL query for customer pricing breakdown: GROUP BY customer_id, show price_list_assigned, total_purchases, avg_margin
- [ ] T056 [US5] Add SQL query for negative margin transactions: WHERE price < cost, display product, customer, price, cost, loss amount
- [ ] T057 [US5] Add CSV export functionality in usePricingReports composable with detailed line-level data (sale_id, customer, product, quantity, price_used, pricing_type, cost, margin)
- [ ] T058 [US5] Add negative margin alert section in PricingReportViewer to highlight transactions where price < cost

**Checkpoint**: All user stories 1-5 complete - full wholesale pricing feature functional

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T059 [P] Add performance optimization indexes to database: idx_price_list_items_lookup (price_list_id, product_id), idx_customer_prices_lookup (customer_id, product_id), idx_quantity_tiers_product
- [ ] T060 [P] Add price list effective date validation in ResolvePriceForProduct use-case (check effective_date_start <= today <= effective_date_end, treat as inactive if outside range)
- [ ] T061 Add permission checks to price list management screens (only managers can create/edit price lists)
- [ ] T062 Add soft delete (is_active=0) functionality for price lists to preserve historical data without deletion
- [ ] T063 [P] Add price list assignment to CustomerDetailView (show assigned price list in customer profile)
- [ ] T064 Add price snapshot immutability (price locked when item added to cart, price list updates don't affect in-progress carts)
- [ ] T065 Add validation to prevent deleting price list if customers are assigned (check foreign key constraint)
- [ ] T066 [P] Add CSV import error handling with detailed error messages (invalid SKU, invalid price format, duplicate entries)
- [ ] T067 Add manual price override with supervisor approval (cashier can override price list price with approval workflow)
- [ ] T068 Add price list mixing with discounts (price list pricing applies first, then discounts apply on top of that price)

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
- **User Story 2 (P2)**: Depends on US1 (quantity tiers build on price resolution logic)
- **User Story 3 (P3)**: Depends on US1 (customer-specific prices extend price resolution precedence)
- **User Story 4 (P4)**: Can start after US1 (UI for managing price lists)
- **User Story 5 (P5)**: Depends on US1-3 (reporting requires price resolution to be working)

### Within Each User Story

- Use-cases before composables
- Composables before UI components
- Components before integration into views
- Core implementation before audit logging
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, US1 and US4 can start in parallel
- US2 and US3 can start in parallel after US1
- Within each story, tasks marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members (with dependency awareness)

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (Price list assignment)
4. **STOP and VALIDATE**: Test US1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo (Quantity breaks)
4. Add User Story 3 → Test independently → Deploy/Demo (Customer pricing)
5. Add User Story 4 → Test independently → Deploy/Demo (Management UI)
6. Add User Story 5 → Test independently → Deploy/Demo (Reporting)
7. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (Price list assignment)
   - Developer B: User Story 4 (Management UI - can start with basic UI)
3. After US1 complete:
   - Developer A: User Story 2 (Quantity breaks)
   - Developer C: User Story 3 (Customer pricing)
4. After US1-3 complete:
   - Developer A: User Story 5 (Reporting)
5. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
