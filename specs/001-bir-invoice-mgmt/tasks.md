# Tasks: BIR Invoice & Receipt Management

**Input**: Design documents from `/specs/001-bir-invoice-mgmt/`
**Prerequisites**: plan.md (required), spec.md (required for user stories)

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create database migration file `src/db/schema/migrations/001_add_invoice_tables.sql`
- [ ] T002 [P] Configure TypeScript paths for invoice module imports in `tsconfig.json`
- [ ] T003 [P] Add invoice-related dependencies to `package.json` if needed

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Create invoices table schema in `src/db/schema/invoices.sql` with all BIR-required fields
- [ ] T005 Create invoice_lines table schema in `src/db/schema/invoices.sql` with line item details
- [ ] T006 Create invoice_series table schema in `src/db/schema/invoices.sql` with sequential numbering
- [ ] T007 Create fiscal_machine_profiles table schema in `src/db/schema/invoices.sql` with PTU/ATP/MIN metadata
- [ ] T008 [P] Create invoice domain entity in `src/domain/invoice/entities/Invoice.ts`
- [ ] T009 [P] Create invoice series domain entity in `src/domain/invoice/entities/InvoiceSeries.ts`
- [ ] T010 [P] Create fiscal machine profile domain entity in `src/domain/invoice/entities/FiscalMachineProfile.ts`
- [ ] T011 Create invoice repository interface in `src/infrastructure/repositories/InvoiceRepository.ts`
- [ ] T012 Create invoice series repository interface in `src/infrastructure/repositories/InvoiceSeriesRepository.ts`
- [ ] T013 Create fiscal profile repository interface in `src/infrastructure/repositories/FiscalProfileRepository.ts`
- [ ] T014 Implement SQLite invoice repository in `src/infrastructure/repositories/sqlite/SqliteInvoiceRepository.ts`
- [ ] T015 Implement SQLite invoice series repository in `src/infrastructure/repositories/sqlite/SqliteInvoiceSeriesRepository.ts`
- [ ] T016 Implement SQLite fiscal profile repository in `src/infrastructure/repositories/sqlite/SqliteFiscalProfileRepository.ts`
- [ ] T017 Create VAT calculator utility in `src/utils/vatCalculator.ts` with tax-inclusive formulas
- [ ] T018 Create invoice number formatter utility in `src/utils/invoiceNumberFormatter.ts`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Issue Compliant Invoice at Point of Sale (Priority: P1) 🎯 MVP

**Goal**: Generate BIR-compliant invoices (VAT/Non-VAT) automatically at sale completion

**Independent Test**: Complete mock sale, finalize payment, verify invoice contains all BIR fields (TIN, date, items, amounts, VAT breakdown, proper labeling)

### Implementation for User Story 1

- [ ] T019 [P] [US1] Create GenerateInvoice use-case in `src/use-cases/invoice/GenerateInvoice.ts`
- [ ] T020 [P] [US1] Create ValidateInvoiceFields use-case in `src/use-cases/invoice/ValidateInvoiceFields.ts`
- [ ] T021 [US1] Create useInvoiceGenerator composable in `src/composables/useInvoiceGenerator.ts`
- [ ] T022 [US1] Implement invoice generation logic with VAT/Non-VAT detection based on store settings
- [ ] T023 [US1] Add invoice snapshot logic to capture price, name, tax at sale time in `src/use-cases/invoice/GenerateInvoice.ts`
- [ ] T024 [US1] Create Invoice TypeScript interfaces in `src/types/invoice.ts`
- [ ] T025 [US1] Add BIR field validation (TIN format, required fields) in `src/utils/birFieldValidator.ts`
- [ ] T026 [US1] Integrate invoice generation into sale finalization workflow in sales module
- [ ] T027 [US1] Create audit ledger entry for INVOICE_ISSUED event
- [ ] T028 [US1] Add invoice immutability enforcement in repository (prevent updates after issuance)

**Checkpoint**: At this point, User Story 1 should be fully functional - sales generate BIR-compliant invoices

---

## Phase 4: User Story 2 - Manage Invoice Series and Sequential Numbering (Priority: P2)

**Goal**: Configure invoice series with atomic sequential numbering (no duplicates, no gaps when voided)

**Independent Test**: Create series, issue 3 invoices, void #2, verify next is #4 (number not reused)

### Implementation for User Story 2

- [ ] T029 [P] [US2] Create CreateInvoiceSeries use-case in `src/use-cases/invoice/CreateInvoiceSeries.ts`
- [ ] T030 [P] [US2] Create AllocateInvoiceNumber use-case in `src/use-cases/invoice/AllocateInvoiceNumber.ts`
- [ ] T031 [P] [US2] Create ValidateSeriesAvailability use-case in `src/use-cases/invoice/ValidateSeriesAvailability.ts`
- [ ] T032 [US2] Create useInvoiceSeries composable in `src/composables/useInvoiceSeries.ts`
- [ ] T033 [US2] Implement atomic number allocation with database-level locking in AllocateInvoiceNumber use-case
- [ ] T034 [US2] Add unique constraint enforcement on invoice_number + series_id in database migration
- [ ] T035 [US2] Create SeriesManagementTable component in `src/components/series/SeriesManagementTable.vue`
- [ ] T036 [US2] Create SeriesFormDialog component in `src/components/series/SeriesFormDialog.vue`
- [ ] T037 [US2] Create SeriesManagementView page in `src/views/invoice/SeriesManagementView.vue`
- [ ] T038 [US2] Add series ending alert logic (warn when < 100 numbers remaining) in useInvoiceSeries composable
- [ ] T039 [US2] Add ATP/ATG association to series configuration
- [ ] T040 [US2] Add audit logging for series creation and number allocation

**Checkpoint**: At this point, User Stories 1 AND 2 work independently - series configurable, sequential numbering enforced

---

## Phase 5: User Story 3 - Store and Display PTU/ATP/MIN Registration Metadata (Priority: P3)

**Goal**: Store BIR registration details and display on invoices/PTU card

**Independent Test**: Enter PTU details, print invoice, verify footer contains supplier info, PTU#, MIN

### Implementation for User Story 3

- [ ] T041 [P] [US3] Create UpdateFiscalProfile use-case in `src/use-cases/fiscal/UpdateFiscalProfile.ts`
- [ ] T042 [P] [US3] Create GeneratePTUCard use-case in `src/use-cases/fiscal/GeneratePTUCard.ts`
- [ ] T043 [P] [US3] Create ValidatePTUMetadata use-case in `src/use-cases/fiscal/ValidatePTUMetadata.ts`
- [ ] T044 [US3] Create useFiscalProfile composable in `src/composables/useFiscalProfile.ts`
- [ ] T045 [US3] Create FiscalProfileCard component in `src/components/fiscal/FiscalProfileCard.vue`
- [ ] T046 [US3] Create FiscalProfileForm component in `src/components/fiscal/FiscalProfileForm.vue`
- [ ] T047 [US3] Create PTUCardPreview component in `src/components/fiscal/PTUCardPreview.vue`
- [ ] T048 [US3] Create FiscalFooterPreview component in `src/components/fiscal/FiscalFooterPreview.vue`
- [ ] T049 [US3] Create FiscalProfileView page in `src/views/fiscal/FiscalProfileView.vue`
- [ ] T050 [US3] Add invoice footer rendering with PTU/ATP/MIN details in invoice template
- [ ] T051 [US3] Add supplier accreditation display in invoice footer
- [ ] T052 [US3] Implement PTU card printable output generation
- [ ] T053 [US3] Add ATP/ATG distinction handling (display "ATG Control Number" vs "PTU")
- [ ] T054 [US3] Add audit logging for PTU/ATP metadata updates

**Checkpoint**: All 3 user stories now work - invoices display PTU compliance information

---

## Phase 6: User Story 4 - Track Invoice Lifecycle and Status Changes (Priority: P4)

**Goal**: Track invoice status (ISSUED, VOIDED, REFUNDED) with complete audit trail

**Independent Test**: Issue invoice, void it (supervisor approval), verify status change logged, original data preserved

### Implementation for User Story 4

- [ ] T055 [P] [US4] Create CancelInvoice use-case in `src/use-cases/invoice/CancelInvoice.ts`
- [ ] T056 [P] [US4] Create GetInvoiceSnapshot use-case in `src/use-cases/invoice/GetInvoiceSnapshot.ts`
- [ ] T057 [US4] Create useInvoiceHistory composable in `src/composables/useInvoiceHistory.ts`
- [ ] T058 [US4] Add invoice status tracking (ISSUED, VOIDED, REFUNDED) in Invoice entity
- [ ] T059 [US4] Create InvoiceHistoryTable component in `src/components/invoice/InvoiceHistoryTable.vue`
- [ ] T060 [US4] Create VoidInvoiceDialog component in `src/components/invoice/VoidInvoiceDialog.vue`
- [ ] T061 [US4] Create InvoiceDetailCard component in `src/components/invoice/InvoiceDetailCard.vue`
- [ ] T062 [US4] Create InvoiceHistoryView page in `src/views/invoice/InvoiceHistoryView.vue`
- [ ] T063 [US4] Add supervisor approval requirement for invoice voiding
- [ ] T064 [US4] Add void reason code capture and storage
- [ ] T065 [US4] Create audit ledger entries for INVOICE_VOIDED events
- [ ] T066 [US4] Add invoice status change timestamp tracking
- [ ] T067 [US4] Implement invoice history query with filters (date range, status, customer)
- [ ] T068 [US4] Add invoice immutability enforcement (prevent modification of voided invoices)

**Checkpoint**: All 4 user stories complete - full invoice lifecycle tracking operational

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T069 [P] Create eSales Journal export format utility in `src/utils/esalesFormatter.ts`
- [ ] T070 [P] Create ExportESalesJournal use-case in `src/use-cases/invoice/ExportESalesJournal.ts`
- [ ] T071 Create useESalesExport composable in `src/composables/useESalesExport.ts`
- [ ] T072 Add eSales CSV export functionality with all BIR-required columns
- [ ] T073 Create InvoiceStatusBadge UI component in `src/components/invoice/InvoiceStatusBadge.vue`
- [ ] T074 Create InvoiceTypeIndicator UI component in `src/components/invoice/InvoiceTypeIndicator.vue`
- [ ] T075 Create VATBreakdownCard component in `src/components/invoice/VATBreakdownCard.vue`
- [ ] T076 Add invoice reprint capability (same number, log reprint event)
- [ ] T077 Add ReprintInvoiceDialog component in `src/components/invoice/ReprintInvoiceDialog.vue`
- [ ] T078 Create invoice search functionality in `src/components/invoice/InvoiceSearchDialog.vue`
- [ ] T079 Add VAT rate configuration and snapshot logic for rate changes
- [ ] T080 Add support for multiple active series (VAT + Non-VAT simultaneously)
- [ ] T081 Code cleanup and refactoring for invoice module
- [ ] T082 Add integration with sales module payment finalization
- [ ] T083 Add permission checks for series management and voiding

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-6)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3 → P4)
- **Polish (Phase 7)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - Integrates with US1 invoice generation
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - Adds metadata to US1 invoices
- **User Story 4 (P4)**: Can start after Foundational (Phase 2) - Tracks lifecycle of US1 invoices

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
- Domain entities within a story marked [P] can run in parallel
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
6. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1
   - Developer B: User Story 2
   - Developer C: User Story 3
   - Developer D: User Story 4
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- All BIR compliance requirements are non-negotiable
- Invoice immutability must be enforced at database and application levels
- Sequential numbering requires atomic operations (database locks)
