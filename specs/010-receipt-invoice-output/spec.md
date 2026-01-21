# Feature Specification: Receipt & Invoice Output

**Feature Branch**: `010-receipt-invoice-output`
**Created**: 2026-01-21
**Status**: Draft
**Input**: Receipt & Invoice Output: Thermal receipt printing (ESC/POS), PDF generation, BIR-compliant templates, and reprint functionality

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Print BIR-Compliant Receipt After Sale (Priority: P1)

When a cashier completes a sale, the system automatically sends the invoice to the thermal printer. The receipt prints on 80mm thermal paper showing: store header (legal name, TIN, address, VAT status), itemized list (products, quantities, prices, discounts), subtotal/tax/total breakdown, payment method, BIR footer (PTU number, MIN, ATP details, supplier accreditation), cashier name, timestamp, and a "Thank You" message. The cash drawer pops open (if cash payment), and the customer receives their receipt within 3 seconds of sale finalization.

**Why this priority**: Receipt printing is mandatory for every sale - customers expect proof of purchase, and BIR requires compliant invoices. This is P1 because no sale is complete without a printed receipt.

**Independent Test**: Can be fully tested by completing a test sale and verifying that a BIR-compliant receipt prints with all required fields. Delivers immediate value by providing customer receipts and BIR compliance.

**Acceptance Scenarios**:

1. **Given** a cashier completes a ₱500 sale with 3 items, **When** the sale is finalized, **Then** the system prints a receipt showing: store header, 3 line items with qty/price, subtotal ₱500, VAT (12%), total ₱500, payment method CASH, BIR footer with PTU/MIN, cashier name, timestamp
2. **Given** a thermal printer is configured, **When** printing begins, **Then** the receipt completes printing within 3 seconds and the cashier can hand it to the customer
3. **Given** a sale includes discounts (₱50 line discount), **When** the receipt prints, **Then** it shows original price, discount amount, and discounted line total clearly
4. **Given** a VAT-registered store, **When** the receipt prints, **Then** it displays "VAT Invoice", VATable Sales amount, VAT amount (12%), and VAT-Exempt amount (if any)
5. **Given** the cash drawer is connected to the printer and payment method is CASH, **When** the receipt prints, **Then** the system sends ESC/POS cash drawer kick command to open the drawer

---

### User Story 2 - Reprint Invoices with Audit Trail (Priority: P2)

A customer lost their receipt and asks the cashier for a reprint. The cashier searches for the original sale by invoice number or date/customer, views the sale details, and clicks "Reprint Invoice". The system prints an identical copy of the original receipt with "REPRINT" watermark at the top, logs the reprint event to the audit ledger with the cashier's user ID and timestamp, and increments the reprint counter on the invoice record.

**Why this priority**: Reprints are common (lost receipts, faded thermal paper) and must be controlled to prevent fraud. Priority P2 because reprinting builds on core printing (P1) but adds audit controls.

**Independent Test**: Can be tested by completing a sale, then requesting a reprint and verifying that the reprint is identical to the original with "REPRINT" marker and audit log entry. Delivers customer service capability with fraud controls.

**Acceptance Scenarios**:

1. **Given** a cashier looks up invoice #SI-2026-00123, **When** they click "Reprint Invoice", **Then** the system prints an identical receipt with "REPRINT - NOT ORIGINAL" header and logs audit event with user_id, timestamp, invoice_id
2. **Given** an invoice has been reprinted 3 times, **When** the cashier requests another reprint, **Then** the system displays warning "This invoice has been reprinted 3 times" but allows the reprint with supervisor approval (configurable policy)
3. **Given** a sale was voided (status=VOIDED), **When** a cashier attempts to reprint it, **Then** the system prevents reprint with error "Cannot reprint voided sale - no valid invoice exists"
4. **Given** a reprint is requested, **When** the printer is offline, **Then** the system displays "Print failed - Retry or Print to PDF" options without creating duplicate audit entries
5. **Given** the system is offline, **When** a cashier reprints an invoice, **Then** the operation succeeds using local database and printer with zero network dependency

---

### User Story 3 - Handle Print Failures Gracefully (Priority: P3)

During a busy hour, the thermal printer runs out of paper mid-sale. The cashier finalizes the sale (status=PAID, invoice generated, stock decremented) but the receipt fails to print. The system displays "Print failed - Paper out" error with options: "Retry Print", "Print to PDF", or "Mark as Printed". The cashier loads new paper, clicks "Retry Print", and the receipt prints successfully using the stored invoice snapshot without re-running any financial logic.

**Why this priority**: Print failures must not block sales or corrupt data - the sale must be PAID regardless of print status. Priority P3 because graceful failure handling improves reliability but basic printing (P1-P2) can work without it initially.

**Independent Test**: Can be tested by simulating printer offline condition during sale finalization and verifying that sale is PAID, UI shows retry options, and retry succeeds without data duplication. Delivers operational resilience for hardware issues.

**Acceptance Scenarios**:

1. **Given** a sale is finalized successfully (status=PAID), **When** the printer fails (offline/paper out/jam), **Then** the system displays "Print failed - [error reason]" with buttons: Retry, Print to PDF, Mark as Printed
2. **Given** a print failure occurred, **When** the cashier clicks "Retry Print", **Then** the system sends the stored invoice snapshot to the printer again without recreating the sale/invoice/stock movements
3. **Given** a print failure occurred, **When** the cashier clicks "Print to PDF", **Then** the system generates a PDF version of the receipt and saves it to a local folder (e.g., D:\\ZoomIn\\PrintFailures\\) with filename [invoice_number].pdf
4. **Given** a print failure occurred and cannot be resolved immediately, **When** the cashier clicks "Mark as Printed", **Then** the system flags the invoice as print_status=MANUAL and logs the event (for later batch printing or customer email)
5. **Given** multiple print failures occur during the day, **When** the manager reviews print failure log, **Then** they see a list of all failed prints with invoice numbers, timestamps, error reasons, and resolution status (retried/PDF/manual)

---

### User Story 4 - Cash Drawer Integration (Priority: P4)

At the start of a cash sale, the cashier counts ₱5,000 opening cash and opens the shift. When they finalize the first cash sale, the system automatically sends an ESC/POS command to the printer to kick open the cash drawer (via the printer's RJ-11 port). The drawer pops open, the cashier places the ₱500 payment inside, makes change, and closes the drawer. The receipt prints after the drawer opens.

**Why this priority**: Automated cash drawer opening streamlines checkout workflow and prevents cashiers from forgetting to open the drawer. Priority P4 because it's a convenience feature that can be manual initially (cashiers open drawer with key).

**Independent Test**: Can be tested by completing a cash sale and verifying that the cash drawer opens automatically via printer command. Delivers workflow automation and cash security.

**Acceptance Scenarios**:

1. **Given** a cash drawer is connected to the printer via RJ-11 kick port, **When** a cashier finalizes a cash sale, **Then** the system sends ESC/POS drawer kick command (ASCII DLE DC1) to the printer before printing the receipt
2. **Given** a sale is paid by card or e-wallet (non-cash), **When** the sale is finalized, **Then** the system does NOT send cash drawer kick command (drawer remains closed)
3. **Given** a cashier needs to add cash to the drawer (cash-in event), **When** they complete the cash-in transaction, **Then** the system optionally sends drawer kick command (configurable setting)
4. **Given** a supervisor wants to open the drawer without a sale (e.g., to count cash), **When** they select "Manual Drawer Open" with `drawer:manual_open` permission, **Then** the system sends kick command and logs the manual open event to audit ledger
5. **Given** the cash drawer kick command fails (printer/drawer offline), **When** the sale finalizes, **Then** the receipt still prints successfully and the system logs a warning (drawer operation is non-blocking)

---

### User Story 5 - PDF Invoice Generation (Priority: P5)

A customer requests a PDF copy of their invoice for business expense tracking. The cashier looks up the invoice, clicks "Generate PDF", and the system creates a BIR-compliant PDF invoice with the same layout as the thermal receipt but formatted for A4 paper. The PDF is saved to a local folder and optionally emailed to the customer's email address (if customer profile exists).

**Why this priority**: PDF generation is valuable for business customers and backup purposes but not essential for basic POS operations. Priority P5 because it's a nice-to-have feature that can be deferred until core thermal printing is stable.

**Independent Test**: Can be tested by generating a PDF for a test invoice and verifying that all BIR-required fields are present and properly formatted. Delivers digital record keeping capability.

**Acceptance Scenarios**:

1. **Given** a cashier views an invoice, **When** they click "Generate PDF", **Then** the system creates a PDF file with BIR-compliant layout (header, items, totals, footer) and saves it to D:\\ZoomIn\\Invoices\\[invoice_number].pdf
2. **Given** a customer provides their email, **When** the cashier generates a PDF and enters the email address, **Then** the system queues the PDF for email delivery (email sending happens asynchronously or via external service)
3. **Given** a PDF is generated, **When** the cashier clicks "View PDF", **Then** the system opens the PDF in the default PDF viewer (Adobe Reader, browser, etc.)
4. **Given** a return transaction (sale_type=RETURN), **When** a PDF is generated, **Then** it shows "RETURN INVOICE" header with original invoice reference and negative line totals clearly marked
5. **Given** PDF generation fails (disk full, permissions error), **When** the error occurs, **Then** the system displays error message "PDF generation failed - [reason]" without affecting the original thermal print operation

---

### Edge Cases

- **No Printer Configured**: What if no thermal printer is set up? → System displays warning on first sale attempt; allows "Print to PDF" or "Mark as Print Later"; manager must configure printer before normal operations
- **Printer Offline Mid-Day**: If printer goes offline after working all morning, how are sales handled? → Sales continue to finalize (PAID); receipts queue for retry; UI shows print queue count; cashier can batch retry when printer is back online
- **Duplicate Receipt Headers**: If customer returns item with receipt, does the receipt show both sale and return on one printout? → No, each transaction (sale, return) has separate invoice/receipt; return receipt references original invoice number but is a distinct document
- **Long Item Descriptions**: What if product name is too long for 80mm thermal width? → Template truncates descriptions to max 30 characters with ellipsis; full description visible in PDF version
- **VAT vs Non-VAT Receipt Templates**: Do VAT and Non-VAT stores use different templates? → Yes, template rendering adapts based on store VAT status; VAT stores show VAT breakdown, Non-VAT stores show "NON-VAT REGISTERED TAXPAYER" header
- **Multi-Language Receipts**: Should receipts support multiple languages (English/Tagalog)? → Out of scope for MVP; single language (English) with configurable custom footer message
- **QR Code for Digital Receipt**: Should receipts include QR codes linking to digital copy? → Out of scope for MVP; future enhancement for e-receipt lookup
- **Print Queue Overflow**: If 100 print failures occur, does the queue consume too much memory? → Queue max 100 items; older failures auto-archive to database with print_status=FAILED

## Requirements *(mandatory)*

### Functional Requirements

**Receipt Templates & Rendering**
- **FR-001**: System MUST support thermal receipt templates (80mm width) using ESC/POS command generation
- **FR-002**: System MUST render BIR-compliant invoice sections: Header (store name, address, TIN, VAT status), Body (items, qty, price, discounts), Tax Breakdown (VATable/VAT-Exempt/VAT amount), Footer (PTU/MIN/ATP, cashier, timestamp, thank you message)
- **FR-003**: System MUST display "VAT INVOICE" for VAT-registered stores and "NON-VAT INVOICE" for Non-VAT stores
- **FR-004**: System MUST truncate long product descriptions to fit 80mm thermal width (max 30 chars with ellipsis)
- **FR-005**: System MUST format currency amounts right-aligned with 2 decimal places (e.g., "₱1,234.56")

**Printing Operations**
- **FR-006**: System MUST automatically print receipt after sale finalization (status=PAID) without user intervention
- **FR-007**: System MUST complete receipt printing within 3 seconds for typical sales (1-10 items)
- **FR-008**: System MUST use stored invoice snapshot for printing (never recompute totals or regenerate invoice numbers during reprint)
- **FR-009**: System MUST support configurable printer settings: printer name, paper width (58mm/80mm), cut command (full/partial)

**Reprinting with Audit**
- **FR-010**: Users with `printing:reprint` permission MUST be able to reprint historical invoices
- **FR-011**: System MUST add "REPRINT - NOT ORIGINAL" watermark to reprinted receipts
- **FR-012**: System MUST log all reprint events to audit ledger with: event_type=INVOICE_REPRINTED, user_id, invoice_id, timestamp
- **FR-013**: System MUST track reprint count per invoice and display warning if reprints exceed threshold (configurable, default 3)
- **FR-014**: System MUST prevent reprinting of voided sales (status=VOIDED)

**Print Failure Handling**
- **FR-015**: System MUST finalize sales (status=PAID) regardless of print success/failure (print is non-blocking for data integrity)
- **FR-016**: System MUST display print failure UI with options: Retry Print, Print to PDF, Mark as Printed when print fails
- **FR-017**: System MUST store print failures in print_queue table with: invoice_id, error_reason, retry_count, status (PENDING/FAILED/RESOLVED)
- **FR-018**: System MUST allow batch retry of queued print failures from Print Queue Management screen

**Cash Drawer Integration**
- **FR-019**: System MUST send ESC/POS cash drawer kick command (DLE DC1) to thermal printer for cash sales
- **FR-020**: System MUST NOT send drawer kick for non-cash payment methods (card, e-wallet)
- **FR-021**: System MUST support manual drawer open with supervisor permission (`drawer:manual_open`) and log event to audit ledger
- **FR-022**: System MUST treat cash drawer operations as non-blocking (sale succeeds even if drawer kick fails)

**PDF Generation (Optional)**
- **FR-023**: System MUST support PDF generation for invoices with BIR-compliant A4 layout
- **FR-024**: System MUST save PDFs to configurable local directory (default: D:\\ZoomIn\\Invoices\\)
- **FR-025**: System MUST name PDF files as [invoice_number].pdf (e.g., SI-2026-00123.pdf)
- **FR-026**: System MUST display "Generate PDF" and "View PDF" options in invoice detail view

**BIR Compliance**
- **FR-027**: System MUST include all BIR-required fields on receipts: seller name/TIN, buyer name/TIN (if provided), items/amounts, VAT amount, transaction date
- **FR-028**: System MUST display PTU information in receipt footer: PTU number, Machine Identification Number (MIN), ATP number (if applicable)
- **FR-029**: System MUST display supplier accreditation details in footer (supplier name, accreditation number, valid dates) as per BIR accreditation rules
- **FR-030**: System MUST support configurable receipt templates per store to accommodate different ATP registrations

### Key Entities

- **Print Template**: Store-level template configuration. Attributes: template_id, store_id, template_type (THERMAL_80MM, THERMAL_58MM, PDF_A4), header_lines (store name, TIN, etc.), footer_lines (PTU, thank you message), paper_width, cut_command
- **Print Job**: Represents a print request. Attributes: print_job_id, invoice_id, print_type (ORIGINAL, REPRINT), status (PENDING, SUCCESS, FAILED), error_reason, retry_count, created_at, completed_at
- **Printer Configuration**: Terminal-level printer settings. Attributes: device_id, printer_name (OS printer name), connection_type (USB, NETWORK), paper_width (58mm/80mm), drawer_kick_enabled (boolean)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Receipt printing completes within 3 seconds of sale finalization for 95% of transactions (1-10 items)
- **SC-002**: 100% of BIR-required fields are present on all printed receipts (validated via template audit)
- **SC-003**: Print failure rate < 5% under normal conditions (printer online, paper loaded)
- **SC-004**: 100% of reprints are logged to audit ledger with user_id and timestamp
- **SC-005**: Print failure recovery (retry/PDF/mark) succeeds within 10 seconds of user action
- **SC-006**: Cash drawer kick command executes within 500ms of sale finalization (non-blocking)
- **SC-007**: PDF generation completes within 5 seconds for typical invoices (1-10 items, single page)
- **SC-008**: Zero data loss for sales when printer fails (sale always PAID regardless of print status)
- **SC-009**: Receipt template rendering handles edge cases correctly (long descriptions truncated, currency formatted, VAT breakdown accurate)
- **SC-010**: Print queue management allows batch retry of up to 100 failed prints within 30 seconds

## Out of Scope *(defer to future iterations)*

- **Multi-Language Receipts**: Supporting English/Tagalog language switching on receipts
- **QR Code Digital Receipts**: QR codes linking to online receipt viewer
- **Email Receipts Automatically**: Auto-emailing receipts to customers after sale
- **Customer Display Integration**: Showing real-time sale items/totals on secondary display
- **Label Printing**: Printing product labels or shelf tags
- **Kitchen Printing**: Sending order tickets to kitchen printers (restaurant POS feature)
- **Custom Receipt Branding**: Logo images, custom fonts, colored receipts (basic text-only templates in MVP)
- **Advanced Template Builder UI**: Visual drag-and-drop template editor (templates configured via settings files in MVP)

## Dependencies

This feature depends on:
- **BIR Invoice Management (Feature #1)**: Receipt templates render invoice data with PTU/ATP/MIN metadata
- **Payment Processing (Feature #5)**: Receipt shows payment method and tender details
- **User Authentication & Authorization (Feature #6)**: Reprint permission checks, manual drawer open permission
- **Audit Ledger (Feature #2)**: All reprint and manual drawer open events logged
- **Operating System Printer Drivers**: Thermal printers must be configured as OS printers with ESC/POS driver

## Assumptions

1. **Thermal Printers as Default**: Most stores will use 80mm thermal printers (ESC/POS compatible); A4 printers are secondary option
2. **OS Printer Configuration**: Printers are configured at operating system level; app uses OS print API (not direct USB communication in MVP)
3. **Single Printer Per Terminal**: Each POS terminal has one configured thermal printer; multi-printer support out of scope
4. **Drawer via Printer RJ-11**: Cash drawers connect to printer kick port; standalone USB/serial drawers not supported in MVP
5. **Print Failure Non-Blocking**: All print operations are non-blocking; sale must succeed even if printer is offline
6. **Stored Invoice Snapshot**: All receipt data comes from stored invoice record; no runtime recalculation during print/reprint
7. **No Cloud Printing**: All printing happens locally; cloud/network printing (print from back office to store printer) out of scope
8. **PDF Saved Locally**: PDFs save to local disk; cloud storage integration (Dropbox, Google Drive) out of scope
9. **English-Only Templates**: Receipt text in English; multi-language support deferred
10. **Offline Operation**: All printing operations (print, reprint, PDF) function 100% offline using local database and local printers

## Compliance Notes

### BIR Requirements (from `.docs/06-bir-compliance-ph.md`)

- Receipts must be BIR-compliant invoices with all required fields: seller name/TIN, buyer name/TIN (if VAT claim), items/amounts, VAT breakdown, transaction date
- PTU information (PTU number, MIN) must be displayed on all receipts for machine identification during BIR inspection
- ATP details (Authority to Print) must be included if using pre-printed invoices (not applicable for software-generated receipts but metadata should be available)
- Supplier accreditation details must be displayed as per BIR accreditation requirements for POS software vendors

### Audit Requirements (from `.docs/08-security-and-audit.md`)

- All reprints must be logged to audit ledger to detect potential fraud (excessive reprinting, unauthorized reprints)
- Manual cash drawer opens must be logged with user_id to track unauthorized access
- Print failures must be logged for operational monitoring and reconciliation

## Clarifications

### Session 2026-01-21

**Q1: When printing receipts on 80mm thermal paper, what is the exact character width per line, and how should long product names or descriptions be handled?**
→ A: 80mm thermal receipt uses 48 characters per line (at standard 9x17 font for ESC/POS). Product names truncate at 22 characters for line item display (with ellipsis: "Very Long Product Na..."). Full name appears in parentheses on next line if > 22 chars (optional, configurable). Price column right-aligned in 10-char field. Quantity left-aligned in 5-char field. Format: "Qty Product Name...          Price". Use monospace layout. For 58mm paper: 32 characters per line with adjusted column widths (16 char name, truncate longer).

**Q2: Should the system send ESC/POS cut command after every receipt, or only after the final page in multi-page scenarios?**
→ A: Send cut command after EVERY receipt (single cut per receipt). ESC/POS command: `0x1D 0x56 0x00` (full cut) or `0x1D 0x56 0x01` (partial cut, preferred for tear-off). Multi-page receipts (rare, > 50 lines) send cut after final page only. Configurable per printer: some printers auto-cut, disable command if duplicate cutting occurs. Default: enable partial cut. Test with store's specific printer model during setup.

**Q3: When generating PDF invoices, should the PDF be saved automatically to disk, or only generated on-demand when user clicks "View PDF"?**
→ A: Generate PDF on-demand only (lazy generation). When user clicks "View PDF" button, system checks if PDF exists at `./invoices/2026/01/SI-2026-00123.pdf`. If exists, open it. If not, generate from invoice database record, save to disk, then open. This saves disk space (most invoices never need PDF) while ensuring PDFs are available when needed. Batch export option (for accountant) generates all PDFs for date range. PDFs never auto-delete; kept for 7 years per BIR retention requirement.

**Q4: For reprint audit logging, should the system store a reference to which specific printer or device was used for the reprint?**
→ A: Yes, log device_id and printer_name in audit ledger. Audit log entry for INVOICE_REPRINT event includes: invoice_id, user_id (who reprinted), device_id (which terminal), printer_name (which printer config), reprint_reason (optional dropdown: "Customer request", "Faded paper", "Printer error", "Other"), timestamp. This enables forensic analysis if fraud suspected (e.g., excessive reprints from specific terminal). Print_job table also stores device_id for cross-reference.

**Q5: When cash drawer kick command fails (drawer doesn't open), should the system retry, display error, or silently continue?**
→ A: Silently continue with non-blocking warning toast. Cash drawer kick is "best effort" - failure doesn't block sale completion. If kick command fails (timeout, printer offline, hardware issue), log warning to console/debug log but display only brief toast: "Drawer kick failed - open manually". Don't show modal error or block UI. Sale is already PAID. Cashier manually opens drawer with key if needed. Audit log records kick_attempted=true, kick_success=false for hardware troubleshooting. Config option: disable_drawer_kick for printers without kick port.

**Updated Functional Requirements:**

- **FR-031**: System MUST format 80mm receipts at 48 characters per line, truncating product names at 22 characters with ellipsis, using monospace layout
- **FR-032**: System MUST send ESC/POS partial cut command (0x1D 0x56 0x01) after each receipt, configurable per printer
- **FR-033**: System MUST generate PDFs on-demand (lazy) when user clicks "View PDF", saving to ./invoices/YYYY/MM/[invoice_number].pdf
- **FR-034**: System MUST log device_id, printer_name, and reprint_reason in audit ledger for all INVOICE_REPRINT events
- **FR-035**: System MUST handle cash drawer kick failures silently with non-blocking toast warning, logging kick_attempted and kick_success to audit log

**Updated Key Entities:**

- **Print Template**: Added specification: 80mm = 48 chars/line, 58mm = 32 chars/line, product name column = 22 chars (80mm) or 16 chars (58mm)
- **Print Job**: Added fields: device_id, printer_name for audit cross-reference; kick_attempted, kick_success for drawer diagnostics
- **Printer Configuration**: Added field: disable_drawer_kick boolean for printers without kick port

## References

This specification is based on authoritative documentation in the `.docs` directory per project constitution v1.1.0:

- **`.docs/09-printing-and-peripherals.md`** - Sections 1-3 (Printing goals, printer types, print templates, reprint rules, print failure handling, cash drawer integration)
- **`.docs/06-bir-compliance-ph.md`** - Sections 2, 4, 5 (BIR invoice requirements, required fields for VAT claims, PTU/MIN display requirements, supplier accreditation details)
- **`.docs/01-requirements.md`** - Section 1.1 (Receipt/Invoice output: thermal printer ESC/POS, PDF output phase 2)
- **`.docs/02-architecture.md`** - Section 4.6 (Fiscal module: invoice template rendering)
