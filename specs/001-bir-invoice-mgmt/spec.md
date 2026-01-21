# Feature Specification: BIR Invoice & Receipt Management

**Feature Branch**: `001-bir-invoice-mgmt`
**Created**: 2026-01-20
**Status**: Draft
**Input**: User description: "BIR Invoice & Receipt Management - Invoice/receipt numbering, series management, VAT/non-VAT status handling, PTU/ATP/MIN metadata storage, and invoice lifecycle"

## Clarifications

### Session 2026-01-21

- Q: When should the system issue an "Official Receipt" instead of an "Invoice"? → A: Official Receipts are for services/rentals only; Invoices are for sale of goods. System generates Invoices by default since this is a retail POS. Add optional "Service Sale" mode that generates Official Receipts when enabled.
- Q: When and how should the system capture optional buyer information (buyer_name, buyer_tin, buyer_address) during checkout? → A: Show optional "Add Buyer Info?" button after payment finalization. Skip by default for B2C retail sales; cashier clicks button to capture buyer details for B2B/corporate sales where buyer needs invoice for VAT input claims.
- Q: When multiple invoice series are active (e.g., VAT and Non-VAT), how does the system select which series to use for a sale? → A: Automatic selection based on store VAT registration status and document type. System auto-selects active series matching (VAT/NON_VAT + INVOICE/OFFICIAL_RECEIPT). If multiple matches exist, use most recently created series.
- Q: Is there a hard time limit for voiding invoices (User Story 4 mentions "within 5 minutes")? What happens if supervisor tries to void after that window? → A: No hard time limit enforced by system. Voiding allowed anytime before payment finalized (sale status=PENDING). After payment (status=COMPLETED), supervisor must create REFUND document instead of voiding. "5 minutes" was example scenario, not a constraint.
- Q: Are there limits on how many times an invoice can be reprinted? Should there be fraud detection for excessive reprints? → A: Unlimited reprints allowed with full audit logging. Each reprint logs: reprint_timestamp, user_id, reason (optional dropdown: "Printer Jam", "Customer Request", "Damaged Receipt"). System alerts supervisor if same invoice reprinted >3 times in 24 hours for fraud detection.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Issue Compliant Invoice at Point of Sale (Priority: P1)

When a cashier completes a sale transaction and finalizes payment, the system must automatically generate a BIR-compliant invoice with all legally required fields. For VAT-registered stores, every sale must produce a VAT Invoice. For non-VAT stores, sales of ₱500 or more (or any sale where the customer requests an invoice) must produce a Non-VAT Invoice.

**Why this priority**: This is the foundation of fiscal compliance. Without correct invoice issuance at every sale, the store cannot operate legally in the Philippines. This must work before any other POS features.

**Independent Test**: Can be fully tested by completing a mock sale transaction, finalizing payment, and verifying that the generated invoice contains all BIR-required fields (seller TIN, buyer information fields, transaction date, item descriptions, amounts, VAT breakdown where applicable, and proper "VAT Invoice" or "Non-VAT Invoice" labeling). Delivers immediate legal compliance for sale recording.

**Acceptance Scenarios**:

1. **Given** store is VAT-registered and cashier completes a ₱1,000 sale, **When** payment is finalized, **Then** system generates VAT Invoice with seller TIN, transaction date, item descriptions, ₱1,000 amount, ₱107.14 VAT amount (12%), invoice number from series, and "VAT Invoice" label printed prominently
2. **Given** store is non-VAT and cashier completes a ₱600 sale, **When** payment is finalized, **Then** system generates Non-VAT Invoice with seller name/TIN/address, transaction date, item descriptions, ₱600 amount (with note "VAT Exempt" or "Zero-Rated" as applicable), invoice number, and "Non-VAT Invoice" label
3. **Given** store is non-VAT and cashier completes a ₱400 sale, **When** customer requests an invoice, **Then** system generates Non-VAT Invoice even though amount is below ₱500 threshold
4. **Given** invoice is issued for a sale, **When** user attempts to edit invoice fields after issuance, **Then** system prevents modification and logs the attempt (invoices are immutable)

---

### User Story 2 - Manage Invoice Series and Sequential Numbering (Priority: P2)

Store administrators need to configure and manage invoice series with proper sequential numbering that complies with BIR requirements. Each series must have a unique prefix, starting number, and association with a specific ATP (Authority to Print) or ATG (Authority to Generate) authorization. The system must guarantee that invoice numbers are never duplicated or reused, even if a transaction is voided.

**Why this priority**: Proper invoice numbering is a BIR compliance requirement. Gaps or duplicates in invoice sequences trigger audit flags. This must be operational before the store goes live, but can be configured once during setup.

**Independent Test**: Can be fully tested by creating a new invoice series (e.g., "VAT-2026-" starting at 1), issuing 3 invoices from that series, voiding invoice #2, and verifying that the next invoice is #4 (not #2). Delivers audit-proof sequential numbering.

**Acceptance Scenarios**:

1. **Given** administrator creates new invoice series with prefix "VAT-2026-" and starting number 1, **When** three sales are completed, **Then** invoices issued are VAT-2026-00001, VAT-2026-00002, VAT-2026-00003
2. **Given** invoice VAT-2026-00002 is voided due to transaction cancellation, **When** next sale is completed, **Then** invoice issued is VAT-2026-00004 (number 00002 is marked VOIDED but never reused)
3. **Given** store has separate series for VAT invoices and Non-VAT invoices, **When** sales are completed, **Then** each series increments independently (VAT-2026-00001, NONVAT-2026-00001, VAT-2026-00002, etc.)
4. **Given** administrator views invoice series settings, **When** they review series status, **Then** system displays: series name, prefix, current number, total issued, total voided, and associated ATP/ATG authorization

---

### User Story 3 - Store and Display PTU/ATP/MIN Registration Metadata (Priority: P3)

Store administrators must be able to enter and store all BIR registration details including PTU (Permit to Use) number and date, ATP (Authority to Print) number and series range, MIN (Machine Identification Number), supplier accreditation details, and store fiscal information (TIN with branch code, VAT registration status, registered business name and address). This metadata must appear on all printed invoices in the footer section and be displayable as a printable "PTU Card" for posting at the cashier station.

**Why this priority**: Displaying PTU/MIN information is a BIR operational requirement for audits and inspections. However, the store can operate temporarily without perfect PTU display if core invoice issuance works. This is a "polish and compliance display" feature that follows basic invoice functionality.

**Independent Test**: Can be fully tested by entering PTU details in settings, printing a test invoice, and verifying that the invoice footer contains supplier name/address/TIN, accreditation number, and PTU number/date. Also verify that the "PTU Card" can be printed for posting. Delivers audit-readiness display compliance.

**Acceptance Scenarios**:

1. **Given** administrator enters PTU #123456789 dated 2026-01-15 and MIN #ABC-001, **When** administrator prints PTU Card, **Then** system generates printable card showing store name, TIN+branch, PTU#, MIN, accreditation details, and supplier information for posting at cashier station
2. **Given** PTU and supplier metadata are configured, **When** cashier prints an invoice, **Then** invoice footer contains: supplier name/address/TIN+branch, accreditation number and dates, and "PTU: 123456789 Date Issued: 2026-01-15"
3. **Given** store uses ATG (Authority to Generate) instead of PTU, **When** invoice is printed, **Then** footer shows "ATG Control Number: [number]" instead of PTU line
4. **Given** administrator updates PTU information (e.g., new PTU issued after system change), **When** invoices are printed after the update, **Then** new invoices reflect updated PTU details, but old invoices retain original PTU snapshot (historical invoices are immutable)

---

### User Story 4 - Track Invoice Lifecycle and Status Changes (Priority: P4)

The system must track the complete lifecycle of every invoice from issuance through any status changes (voided, adjusted, refunded). Users with appropriate permissions can mark an invoice as VOIDED (when a sale is canceled before completion) but the invoice record and number must be permanently retained. Any adjustments or corrections must be recorded as new audit entries, never by modifying the original invoice. Historical invoice status and all changes must be queryable for audit purposes.

**Why this priority**: Invoice lifecycle tracking is required for audit compliance and dispute resolution, but it's a secondary feature compared to core invoice issuance. Stores can operate if voiding temporarily requires supervisor manual handling, but full lifecycle management improves operational efficiency and audit trail completeness.

**Independent Test**: Can be fully tested by issuing an invoice, voiding it (with supervisor approval), attempting to modify the voided invoice (should fail), issuing a refund against a different invoice, and querying invoice history to verify all status changes are logged with timestamps and actor information. Delivers complete audit trail for fiscal document lifecycle.

**Acceptance Scenarios**:

1. **Given** invoice #VAT-2026-00005 is issued for a ₱2,000 sale, **When** supervisor voids the transaction within 5 minutes (pre-payment cancellation), **Then** invoice is marked VOIDED with timestamp, voiding user, reason, and original data preserved; invoice number is never reused
2. **Given** invoice #VAT-2026-00010 is issued and paid, **When** customer returns items 2 days later, **Then** system creates new REFUND document referencing original invoice (does not modify original invoice); audit ledger records REFUND_ISSUED event
3. **Given** user queries invoice history for invoice #VAT-2026-00005, **When** system displays invoice details, **Then** system shows: original issuance timestamp and user, VOIDED status timestamp and supervisor who approved, original line items and amounts, and link to audit ledger entries
4. **Given** invoice is marked VOIDED, **When** user attempts to modify any invoice field (amount, items, buyer info), **Then** system prevents modification and displays error: "Voided invoices are immutable. Create an adjustment entry if correction is needed."

---

### Edge Cases

- What happens when the invoice series reaches the maximum number defined in the ATP authorization (e.g., ending number 10000)?
  - System must alert administrator when series is within 100 numbers of the limit and prevent issuance beyond the authorized range. Administrator must apply for new ATP and configure a new series before the limit is reached.

- How does the system handle invoice generation if the database transaction fails partway through (e.g., network interruption, power loss)?
  - Invoice number allocation must occur within the same database transaction as the sale finalization. If the transaction fails, the number is not consumed. System must use database-level constraints (e.g., unique index on invoice_number + series_id) to prevent duplicate issuance even in race conditions or crash scenarios.

- What happens if two cashiers at different terminals simultaneously try to generate an invoice from the same series?
  - System must use database-level locking or atomic increment operations to ensure only one terminal can allocate a given invoice number. Second terminal receives the next sequential number. No duplicates or gaps.

- How does the system handle VAT rate changes (e.g., if BIR changes VAT from 12% to 15%)?
  - Each invoice must snapshot the VAT rate effective at the transaction date. Historical invoices show original rate; new invoices use new rate. System settings allow administrator to configure VAT rate with effective date, and invoice generation logic applies the correct rate based on sale date.

- What happens if a store transitions from non-VAT to VAT-registered status mid-year?
  - Administrator creates a new invoice series for VAT invoices with new ATP authorization. System allows multiple active series (VAT and Non-VAT) simultaneously. Cashier must select correct series based on registration status at time of sale, or system auto-selects based on store VAT status flag.

- How does the system handle invoice printing failures (e.g., printer offline, paper jam)?
  - Invoice record is created and saved in database immediately upon payment finalization, before printing. If printing fails, system allows reprint of the same invoice (same number) from the transaction history. Audit log records reprint events. No new invoice is created for reprints.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST generate a BIR-compliant invoice for every sale transaction when payment is finalized for VAT-registered stores, and for sales ≥ ₱500 or customer-requested invoices for non-VAT stores
- **FR-002**: System MUST include all legally required fields on every invoice: seller registered name, TIN with branch code, address, transaction date, item descriptions, quantities, unit prices, gross amount, VAT amount (where applicable), and invoice number
- **FR-002a**: System MUST provide optional buyer information capture via "Add Buyer Info?" button after payment finalization, allowing cashier to enter buyer_name, buyer_tin, and buyer_address for B2B/corporate sales
- **FR-003**: System MUST label invoices prominently as "VAT Invoice" for VAT-registered sellers or "Non-VAT Invoice" for non-VAT sellers
- **FR-003a**: System MUST support optional "Service Sale" mode that generates "Official Receipt" documents instead of "Invoice" documents for service/rental transactions, with separate numbering series
- **FR-004**: System MUST prevent any modification of invoice data after issuance (invoices are immutable)
- **FR-005**: System MUST support multiple concurrent invoice series, each with unique prefix, starting number, and ATP/ATG authorization association
- **FR-005a**: System MUST automatically select appropriate invoice series based on store VAT registration status and document type (VAT/NON_VAT + INVOICE/OFFICIAL_RECEIPT); if multiple matching series exist, use most recently created active series
- **FR-006**: System MUST allocate invoice numbers sequentially within each series using atomic database operations to prevent duplicates or race conditions
- **FR-007**: System MUST never reuse invoice numbers, even if a transaction is voided or canceled
- **FR-008**: System MUST mark voided invoices with VOIDED status, timestamp, voiding user, and reason, while preserving original invoice data
- **FR-008a**: System MUST allow invoice voiding only for sales with status=PENDING (before payment finalized); after payment (status=COMPLETED), system must prevent voiding and require REFUND document creation instead
- **FR-009**: System MUST store PTU (Permit to Use) metadata including: PTU number, date issued, MIN (Machine Identification Number), supplier name/address/TIN+branch, accreditation number and dates
- **FR-010**: System MUST store ATP (Authority to Print) or ATG (Authority to Generate) metadata for each invoice series, including: authorization number, date issued, starting and ending invoice number range
- **FR-011**: System MUST print PTU/ATP/ATG details in invoice footer section as required by BIR: supplier name/address/TIN+branch, accreditation number/dates, PTU/ATG number and date issued
- **FR-012**: System MUST provide a printable "PTU Card" displaying all registration details for posting at the cashier station as required for BIR inspection
- **FR-013**: System MUST track invoice lifecycle status: ISSUED, VOIDED, REFUNDED (when referenced by a refund document)
- **FR-014**: System MUST record all invoice lifecycle events in the audit ledger with: timestamp, actor user, device/machine ID, event type (INVOICE_ISSUED, INVOICE_VOIDED, INVOICE_REFUNDED), and payload snapshot
- **FR-015**: System MUST allow querying invoice history by invoice number, date range, status, or customer to support audit and dispute resolution
- **FR-016**: System MUST alert administrator when an invoice series is within 100 numbers of its ATP-authorized ending number
- **FR-017**: System MUST prevent invoice issuance beyond the ATP-authorized ending number and require new series configuration
- **FR-018**: System MUST support separate VAT and Non-VAT invoice series for stores transitioning between registration statuses or operating mixed models
- **FR-019**: System MUST snapshot the applicable VAT rate (e.g., 12%) at the time of each transaction and store it with the invoice, allowing for historical accuracy if VAT rates change
- **FR-020**: System MUST omit any "valid until" or "valid for five years" phrases from invoices per updated BIR guidance (PTU validity is indefinite unless revoked)
- **FR-021**: System MUST allow unlimited reprinting of previously issued invoices (same invoice number), logging each reprint with: reprint_timestamp, user_id, and optional reason (dropdown: "Printer Jam", "Customer Request", "Damaged Receipt")
- **FR-021a**: System MUST alert supervisor if the same invoice is reprinted more than 3 times within 24 hours for fraud detection review
- **FR-022**: System MUST require supervisor/manager permission to void invoices, enforced by role-based access control
- **FR-023**: System MUST persist invoice data to local SQLite database within the same transaction as sale finalization to ensure data integrity in offline scenarios

### Key Entities

- **Invoice**: Represents a fiscal document issued at the time of sale. Key attributes: invoice_id (UUID), invoice_number (formatted string with series prefix), series_id (foreign key), sale_id (foreign key), store_id, issue_date, document_type (INVOICE/OFFICIAL_RECEIPT), invoice_type (VAT/NON_VAT), status (ISSUED/VOIDED/REFUNDED), seller_name, seller_tin, seller_address, buyer_name (optional), buyer_tin (optional), buyer_address (optional), gross_amount, vat_amount, net_amount, vat_rate_snapshot, line_items (JSON or related table), voided_at, voided_by_user_id, void_reason, created_at, updated_at. Immutable after issuance except for status changes.

- **Invoice Series**: Represents a configured invoice numbering sequence with BIR authorization. Key attributes: series_id (UUID), store_id, series_name (e.g., "VAT Invoice 2026"), series_prefix (e.g., "VAT-2026-"), starting_number, current_number (auto-incremented), ending_number (ATP limit), invoice_type (VAT/NON_VAT), atp_number, atp_date_issued, atg_control_number (alternative to ATP), is_active, created_at, updated_at. Relationship: one-to-many with Invoices.

- **Fiscal Machine Profile**: Represents BIR registration and PTU metadata for a specific machine/device. Key attributes: machine_id (UUID), store_id, machine_name, min (Machine Identification Number), ptu_number, ptu_date_issued, atg_control_number (if ATG mode), supplier_name, supplier_address, supplier_tin_with_branch, supplier_accreditation_number, supplier_accreditation_date_issued, supplier_accreditation_valid_until (if applicable), is_active, created_at, updated_at. Relationship: one machine profile per device/terminal.

- **Audit Ledger Entry**: Append-only log of all fiscal events. Key attributes: ledger_id (UUID), store_id, event_type (INVOICE_ISSUED, INVOICE_VOIDED, REFUND_ISSUED, etc.), entity_type (INVOICE, SALE, REFUND), entity_id (UUID), actor_user_id, device_id, timestamp, payload (JSON snapshot of event data), previous_hash, current_hash. Used for tamper detection and compliance auditing.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of completed sales transactions generate a BIR-compliant invoice with all required fields populated correctly
- **SC-002**: Zero duplicate invoice numbers occur across all stores and all time periods (guaranteed by database constraints and atomic operations)
- **SC-003**: Invoice generation completes within 500ms of payment finalization in offline mode (no network dependency)
- **SC-004**: Administrators can configure a new invoice series and associate it with ATP/PTU metadata in under 3 minutes
- **SC-005**: Printed invoices pass BIR format validation 100% of the time (all required fields present, proper labeling, footer compliance)
- **SC-006**: Voided invoices are traceable with complete audit history (who, when, why) within 10 seconds of query
- **SC-007**: System prevents invoice number reuse 100% of the time, even in crash scenarios or concurrent terminal operations
- **SC-008**: PTU Card can be generated and printed for posting at any cashier station within 30 seconds
- **SC-009**: Invoice reprints (when printer fails) produce identical output to original with reprint event logged for audit
- **SC-010**: System alerts administrator at least 2 business days before invoice series reaches ATP-authorized ending number (based on average daily invoice volume)

## Assumptions

- Stores will apply for and receive BIR ATP/PTU/ATG authorization before going live; this system does not handle the BIR application/registration workflow itself, only the storage and usage of issued authorization details
- Invoice numbering follows a simple sequential pattern (prefix + zero-padded number); complex numbering schemes (e.g., year-month-sequence) can be achieved by configuring the prefix appropriately
- VAT rate is configured at the store level and can be updated by administrators; the system defaults to 12% for Philippine VAT but allows customization
- "Buyer TIN" and detailed buyer information are optional for most retail sales but must be capturable when requested for corporate/B2B sales or when buyer needs the invoice for VAT input claims
- Reprinting logic assumes that invoice content is stored in the database, not regenerated from the sale; this ensures reprints are always identical to the original
- Supervisors/managers will be trained on when voiding is appropriate (e.g., pre-payment cancellations) vs. when a refund document is required (post-payment returns)
- Stores will use a single currency (PHP) for all invoices; multi-currency support is out of scope for initial implementation

## Dependencies

- **Sales Transaction Module**: Invoice generation is triggered upon sale payment finalization; requires a completed sale entity with line items, amounts, and payment tender information
- **User Authentication & RBAC**: Voiding invoices requires supervisor/manager role verification; depends on permission enforcement system
- **Audit Ledger Module**: All invoice lifecycle events must be recorded in the append-only audit ledger with hash chain for tamper detection
- **Printer Integration**: Invoice printing depends on thermal printer abstraction layer (ESC/POS protocol support) and device management
- **Database Transaction Support**: SQLite with ACID transaction guarantees required for atomic invoice number allocation and data integrity
- **Store Settings Module**: Fiscal machine profile, PTU/ATP metadata, and VAT rate configuration stored in centralized settings

## Out of Scope

- Electronic invoice transmission to BIR systems (eSales reporting) — planned for Phase 2 as a separate sync module
- Credit note / debit note generation for post-sale adjustments — planned for Phase 2 as an extension to refund handling
- Multi-store consolidated invoice reporting (HQ view) — requires sync/cloud module in Phase 2
- Invoice template customization UI (logo upload, custom header/footer) — Phase 1 uses standard BIR-compliant templates only
- PDF invoice generation for email delivery — Phase 1 focuses on thermal printer output; PDF export planned for Phase 2
- QR code generation on invoices for BIR validation — awaiting BIR guidance on QR code format requirements; planned for future iteration

## Compliance Notes

This feature is designed to comply with the following BIR issuances and guidance (as of January 2026):

- **RMC 77-2024**: Clarifications on invoicing requirements, Invoice vs Official Receipt usage
- **RR 6-2022**: Amendments to PTU validity period (no longer time-limited)
- **RMO 24-2023**: Enhanced eAccReg registration system for POS/CRM
- **RMO 15-2018**: POS/CRM post-evaluation guidelines
- **RR 11-2025**: Electronic invoicing and electronic sales reporting framework

All invoice formats and footer content are based on sample formats provided in RMC 77-2024 Annex A1-B6. Implementers must validate final printed output against the latest BIR guidance and consult with tax counsel before production use.

**Important**: This is not legal advice. Stores must work with their BIR-accredited accountant or tax consultant to ensure full compliance with their specific registration status and filing requirements.
