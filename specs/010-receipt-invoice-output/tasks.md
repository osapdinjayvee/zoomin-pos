# Tasks: Receipt & Invoice Output

**Input**: Design documents from `/specs/010-receipt-invoice-output/`
**Prerequisites**: plan.md (required), spec.md (required for user stories)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4, US5)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create printing module directory structure at `src/use-cases/printing/`, `src/components/printing/`, `src/composables/`, `src/stores/`, `src/lib/printing/`
- [ ] T002 Install ESC/POS library dependency via `npm install escpos @types/escpos`
- [ ] T003 [P] Install PDF generation library via `npm install jspdf @types/jspdf`
- [ ] T004 [P] Configure printing routes in `src/router/routes/printing.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T005 Create printing database schema migration at `src/db/schema/migrations/010_add_printing_tables.sql` with receipt_templates, print_jobs, printer_configs tables
- [ ] T006 [P] Extend fiscal_machine_profiles table with ptu_number, min, atp_number, supplier_accreditation_number fields in migration
- [ ] T007 [P] Extend invoices table with print_count, last_printed_at, last_printed_by_user_id fields in migration
- [ ] T008 [P] Create TypeScript interfaces for ReceiptTemplate, PrintJob, PrinterConfig in `src/types/printing.ts`
- [ ] T009 [P] Create ESC/POS command types in `src/types/escpos.ts`
- [ ] T010 Create ReceiptTemplateRepository in `src/db/repositories/ReceiptTemplateRepository.ts` with CRUD operations
- [ ] T011 [P] Create PrintJobRepository in `src/db/repositories/PrintJobRepository.ts` for print queue management
- [ ] T012 [P] Create PrinterConfigRepository in `src/db/repositories/PrinterConfigRepository.ts` for printer settings
- [ ] T013 Create ESCPOSGenerator library in `src/lib/printing/escpos/ESCPOSGenerator.ts` with generateReceipt() generating ESC/POS byte arrays
- [ ] T014 [P] Create ESC/POS command constants in `src/lib/printing/escpos/commands.ts` (cut, drawer kick, alignment, font size)
- [ ] T015 [P] Create ESC/POS text formatters in `src/lib/printing/escpos/formatters.ts` (bold, align, truncate)
- [ ] T016 Create TemplateEngine in `src/lib/printing/templates/TemplateEngine.ts` with variable substitution ({{store.name}}, {{invoice.total}})
- [ ] T017 [P] Create BIRTemplateValidator in `src/lib/printing/templates/BIRTemplateValidator.ts` validating required BIR fields present
- [ ] T018 Seed default receipt templates: 80mm VAT, 80mm Non-VAT, 58mm VAT, 58mm Non-VAT with BIR-compliant layouts
- [ ] T019 [P] Create receipt formatter utility in `src/utils/receiptFormatter.ts` with formatCurrency(), alignColumns(), truncateText()

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Print BIR-Compliant Receipt (Priority: P1) 🎯 MVP

**Goal**: Auto-print BIR-compliant receipt after sale finalization with all required fields and cash drawer kick

**Independent Test**: Complete sale, verify receipt prints within 3 seconds with store header, items, tax breakdown, BIR footer, and cash drawer opens

### Implementation for User Story 1

- [ ] T020 [P] [US1] Create PrintReceipt use-case in `src/use-cases/printing/PrintReceipt.ts` with ESC/POS generation and printer sending
- [ ] T021 [P] [US1] Create GetInvoiceSnapshot use-case in `src/use-cases/invoice/GetInvoiceSnapshot.ts` loading immutable invoice data with lines and fiscal profile
- [ ] T022 [P] [US1] Create KickCashDrawer use-case in `src/use-cases/printing/KickCashDrawer.ts` sending ESC/POS drawer kick command
- [ ] T023 [US1] Create usePrinter composable in `src/composables/usePrinter.ts` with print(), getPrinterStatus(), discoverPrinters()
- [ ] T024 [P] [US1] Create useReceiptGenerator composable in `src/composables/useReceiptGenerator.ts` with generateReceipt(), previewReceipt()
- [ ] T025 [US1] Create printingStore in `src/stores/printingStore.ts` with Pinia state for print queue and printer status
- [ ] T026 [P] [US1] Create ReceiptPreview component in `src/components/printing/ReceiptPreview.vue` showing HTML mockup of thermal receipt
- [ ] T027 [P] [US1] Create PrinterStatusIndicator component in `src/components/printing/PrinterStatusIndicator.vue` displaying online/offline/paper out status
- [ ] T028 [US1] Integrate auto-print in PerformSale use-case: call PrintReceipt after sale finalization
- [ ] T029 [US1] Render receipt header: store legal_name, address, TIN, VAT status in ESCPOSGenerator
- [ ] T030 [US1] Render receipt body: itemized list with qty, description, unit price, line total in ESCPOSGenerator
- [ ] T031 [US1] Render tax breakdown: VATable Sales, VAT (12%), VAT-Exempt, Total in ESCPOSGenerator for VAT stores
- [ ] T032 [US1] Render receipt footer: PTU number, MIN, ATP, supplier accreditation, cashier name, thank you message in ESCPOSGenerator
- [ ] T033 [US1] Implement drawer kick command (DLE DC1) sent before receipt printing for cash sales
- [ ] T034 [US1] Truncate long product descriptions to 30 characters with ellipsis for 80mm thermal width
- [ ] T035 [US1] Format currency amounts right-aligned with 2 decimal places (₱1,234.56)
- [ ] T036 [US1] Create print_jobs record with status=PENDING before printing, update to SUCCESS/FAILED after
- [ ] T037 [US1] Create audit ledger entry for INVOICE_PRINTED event in PrintReceipt use-case
- [ ] T038 [P] [US1] Send ESC/POS full cut command at end of receipt

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Reprint Invoices with Audit (Priority: P2)

**Goal**: Enable reprinting of historical invoices with "REPRINT" watermark and audit logging

**Independent Test**: Search invoice by number, click "Reprint", verify identical receipt prints with "REPRINT" header and audit log created

### Implementation for User Story 2

- [ ] T039 [P] [US2] Create ReprintInvoice use-case in `src/use-cases/printing/ReprintInvoice.ts` with permission check and audit logging
- [ ] T040 [P] [US2] Create SearchInvoices use-case in `src/use-cases/invoice/SearchInvoices.ts` searching by invoice number, date range, customer
- [ ] T041 [US2] Create useInvoiceSearch composable in `src/composables/useInvoiceSearch.ts` with searchInvoices(), getInvoiceDetails()
- [ ] T042 [P] [US2] Create InvoiceSearchDialog component in `src/components/invoice/InvoiceSearchDialog.vue` with search filters
- [ ] T043 [P] [US2] Create ReprintDialog component in `src/components/printing/ReprintDialog.vue` with reprint count warning
- [ ] T044 [P] [US2] Create InvoiceDetailView component in `src/components/invoice/InvoiceDetailView.vue` showing invoice details and reprint button
- [ ] T045 [US2] Create InvoiceHistoryView in `src/views/invoice/InvoiceHistoryView.vue` with search and invoice list
- [ ] T046 [US2] Add "REPRINT - NOT ORIGINAL" watermark header in ESCPOSGenerator when print_type=REPRINT
- [ ] T047 [US2] Validate user has printing:reprint permission in ReprintInvoice use-case
- [ ] T048 [US2] Increment invoices.print_count and update last_printed_at in ReprintInvoice use-case
- [ ] T049 [US2] Display warning if print_count > 3: "This invoice has been reprinted N times"
- [ ] T050 [US2] Prevent reprint if invoice status=VOIDED with error message
- [ ] T051 [US2] Create audit ledger entry for INVOICE_REPRINTED event with user_id and invoice_id
- [ ] T052 [P] [US2] Add reprint button to invoice detail view with permission guard

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Print Failure Handling (Priority: P3)

**Goal**: Gracefully handle print failures without blocking sale finalization with retry/PDF/manual options

**Independent Test**: Simulate printer offline during sale, verify sale completes (status=PAID), print failure dialog appears with retry/PDF/mark options

### Implementation for User Story 3

- [ ] T053 [P] [US3] Create RetryFailedPrint use-case in `src/use-cases/printing/RetryFailedPrint.ts` re-sending stored ESC/POS commands
- [ ] T054 [P] [US3] Create MarkPrintAsResolved use-case in `src/use-cases/printing/MarkPrintAsResolved.ts` updating print job status
- [ ] T055 [US3] Create usePrintQueue composable in `src/composables/usePrintQueue.ts` with retryJob(), retryAll(), markAsResolved()
- [ ] T056 [P] [US3] Create PrintFailureDialog component in `src/components/printing/PrintFailureDialog.vue` with Retry/PDF/Mark buttons
- [ ] T057 [P] [US3] Create PrintQueueManager component in `src/components/printing/PrintQueueManager.vue` showing failed prints
- [ ] T058 [US3] Create PrintQueueView in `src/views/printing/PrintQueueView.vue` with queue management interface
- [ ] T059 [US3] Implement non-blocking print: PerformSale completes (status=PAID) even if PrintReceipt fails
- [ ] T060 [US3] Store ESC/POS commands in print_jobs.escpos_commands (base64 encoded) for retry without regeneration
- [ ] T061 [US3] Display PrintFailureDialog when print fails with error_reason: PRINTER_OFFLINE, PAPER_OUT, DRIVER_ERROR
- [ ] T062 [US3] Implement retry logic: re-send stored escpos_commands to printer without recreating invoice
- [ ] T063 [US3] Implement "Print to PDF" option calling GenerateInvoicePDF use-case (see US5)
- [ ] T064 [US3] Implement "Mark as Printed" option updating print_jobs.status to MANUAL with notes
- [ ] T065 [US3] Query print_jobs with status=FAILED to populate print queue manager
- [ ] T066 [US3] Add batch retry functionality: retry all failed prints in queue
- [ ] T067 [P] [US3] Display print queue badge count in app header showing failed print count

**Checkpoint**: At this point, User Stories 1, 2, AND 3 should all work independently

---

## Phase 6: User Story 4 - Cash Drawer Integration (Priority: P4)

**Goal**: Automatically open cash drawer via ESC/POS kick command for cash sales with manual open option

**Independent Test**: Complete cash sale, verify drawer opens before receipt prints; test manual drawer open with supervisor approval

### Implementation for User Story 4

- [ ] T068 [P] [US4] Extend KickCashDrawer use-case to support manual drawer opens with supervisor permission check
- [ ] T069 [US4] Create useCashDrawer composable in `src/composables/useCashDrawer.ts` with kickDrawer(), canOpenDrawer()
- [ ] T070 [P] [US4] Add manual drawer open button to shift dashboard with permission guard (drawer:manual_open)
- [ ] T071 [US4] Generate ESC/POS drawer kick command: DLE DC1 n t1 t2 with configurable pin and pulse duration
- [ ] T072 [US4] Send drawer kick command before receipt printing for cash payment method
- [ ] T073 [US4] Skip drawer kick for non-cash payment methods (CARD, EWALLET) in PrintReceipt use-case
- [ ] T074 [US4] Implement manual drawer open workflow with SupervisorApprovalDialog for reason input
- [ ] T075 [US4] Validate user has drawer:manual_open permission for manual opens in KickCashDrawer use-case
- [ ] T076 [US4] Create audit ledger entry for DRAWER_OPENED_MANUAL event with user_id and reason
- [ ] T077 [US4] Make drawer operation non-blocking: receipt prints even if drawer kick fails
- [ ] T078 [US4] Read drawer_kick_enabled, drawer_pin, drawer_pulse_duration from printer_configs table
- [ ] T079 [P] [US4] Log warning if drawer kick fails without failing entire print operation

**Checkpoint**: At this point, User Stories 1, 2, 3, AND 4 should all work independently

---

## Phase 7: User Story 5 - PDF Invoice Generation (Priority: P5)

**Goal**: Generate BIR-compliant PDF invoices for digital record keeping and customer email

**Independent Test**: View invoice, click "Generate PDF", verify PDF created at output path with BIR-compliant A4 layout

### Implementation for User Story 5

- [ ] T080 [P] [US5] Create GenerateInvoicePDF use-case in `src/use-cases/printing/GenerateInvoicePDF.ts` with jspdf generation
- [ ] T081 [US5] Create usePDFGenerator composable in `src/composables/usePDFGenerator.ts` with generatePDF(), viewPDF()
- [ ] T082 [P] [US5] Create PDFInvoiceGenerator library in `src/lib/printing/pdf/PDFInvoiceGenerator.ts` with jspdf layout rendering
- [ ] T083 [P] [US5] Add "Generate PDF" button to InvoiceDetailView component
- [ ] T084 [US5] Render PDF header: store name, address, TIN, VAT status centered at top
- [ ] T085 [US5] Render PDF invoice title: "VAT INVOICE" or "NON-VAT INVOICE" centered
- [ ] T086 [US5] Render PDF invoice details: invoice number, date, customer name/TIN (if provided)
- [ ] T087 [US5] Render PDF items table: columns for Qty, Description, Unit Price, Amount
- [ ] T088 [US5] Render PDF totals section: Subtotal, VATable Sales, VAT (12%), Total right-aligned
- [ ] T089 [US5] Render PDF footer: PTU, MIN, ATP, supplier accreditation, cashier name in small font
- [ ] T090 [US5] Save PDF to configurable output path (default: D:\ZoomIn\Invoices\[invoice_number].pdf)
- [ ] T091 [US5] Handle PDF generation errors (disk full, permissions) without affecting thermal print
- [ ] T092 [US5] Add "View PDF" button to open PDF in default viewer after generation
- [ ] T093 [US5] Show "RETURN INVOICE" header for return transactions (sale_type=RETURN)
- [ ] T094 [US5] Create audit ledger entry for PDF_GENERATED event
- [ ] T095 [P] [US5] Add email input option for future email delivery integration (placeholder)

**Checkpoint**: All user stories should now be independently functional

---

## Phase 8: Printer Configuration & Management

**Purpose**: Printer setup and status monitoring

- [ ] T096 [P] Create PrinterDiscovery utility in `src/lib/printing/printers/PrinterDiscovery.ts` using Electron webContents.getPrinters()
- [ ] T097 [P] Create PrinterDriver interface in `src/lib/printing/printers/PrinterDriver.ts` with abstract print(), getStatus() methods
- [ ] T098 [P] Create USBPrinterDriver in `src/lib/printing/printers/USBPrinterDriver.ts` implementing PrinterDriver for USB printers
- [ ] T099 [P] Create NetworkPrinterDriver in `src/lib/printing/printers/NetworkPrinterDriver.ts` for network printers with IP address
- [ ] T100 Create PrinterSettingsView in `src/views/settings/PrinterSettingsView.vue` for printer configuration
- [ ] T101 [P] Create printer configuration form with printer name, paper width, drawer kick settings
- [ ] T102 Implement printer status polling: check printer online/offline status every 30 seconds
- [ ] T103 [P] Update printer_configs.is_online flag based on status polling results
- [ ] T104 Display printer status in PrinterStatusIndicator: green (online), red (offline), yellow (paper low/out)

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T105 [P] Add error handling and user-friendly error messages in printing components
- [ ] T106 [P] Add loading states and spinners during print operations (receipt generation, PDF creation)
- [ ] T107 Create print notification system showing print success/failure toasts
- [ ] T108 [P] Add accessibility attributes (aria-labels, keyboard navigation) to printing components
- [ ] T109 [P] Implement print preview before printing with "Preview" button in sales flow
- [ ] T110 Add configurable receipt footer message per store (custom thank you message)
- [ ] T111 [P] Create receipt template editor UI for visual template customization (basic version)
- [ ] T112 Implement thermal receipt line spacing configuration (1/360 inch units)
- [ ] T113 [P] Add font size options: NORMAL, SMALL, LARGE for receipt body text
- [ ] T114 Performance optimization: cache ESC/POS commands in print_jobs for instant retry
- [ ] T115 [P] Add print queue auto-cleanup: archive successful prints older than 7 days

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-7)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3 → P4 → P5)
- **Printer Management (Phase 8)**: Depends on Foundational completion - can run parallel with user stories
- **Polish (Phase 9)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - Extends US1 printing but independently testable
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - Handles US1 failures but independently testable
- **User Story 4 (P4)**: Can start after Foundational (Phase 2) - Extends US1 with drawer control but independently testable
- **User Story 5 (P5)**: Can start after Foundational (Phase 2) - Alternative output format, independently testable

### Within Each User Story

- Libraries/utilities before use-cases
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
- All BIR-required fields must be present on receipts (PTU, MIN, ATP, supplier accreditation)
- Print operations are non-blocking: sale succeeds even if printer fails
- ESC/POS commands stored in print_jobs for retry without regeneration
- Cash drawer kick command: DLE DC1 with configurable pin (2 or 5) and pulse duration (default 200ms)
- Receipt templates use variable substitution: {{store.name}}, {{invoice.total}}, {{fiscal.ptu_number}}
