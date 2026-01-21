# Feature Specification: Payment Processing

**Feature Branch**: `005-payment-processing`
**Created**: 2026-01-20
**Status**: Draft
**Input**: User description: "Payment Processing - Multi-tender support including cash, card, e-wallet, split payments, change calculation, and transaction finalization with invoice generation and inventory decrement"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Process Cash Payment with Change Calculation (Priority: P1)

When a cashier completes building a cart and the customer pays with cash, the cashier must be able to quickly enter the cash tendered amount (or press exact cash button), see calculated change displayed prominently, and finalize the transaction. The system must atomically complete all operations: mark sale as PAID, generate BIR-compliant invoice, create payment record, decrement inventory, and log audit events. Receipt prints automatically. This is the most common payment method and must be rock-solid.

**Why this priority**: Cash payment is the primary tender type in Philippine retail (80%+ of transactions). Without working cash payment, the POS cannot complete any sales. This must work perfectly before any other payment types.

**Independent Test**: Can be fully tested by building cart totaling ₱145, pressing Cash (F1), entering tendered amount ₱200, verifying change displayed as ₱55, pressing Confirm, and verifying: sale status=PAID, invoice generated with correct number, receipt prints, inventory decremented, audit log shows SALE_PAID event. Delivers immediate sale completion capability.

**Acceptance Scenarios**:

1. **Given** cart total is ₱145, **When** cashier presses Cash (F1) and enters tendered ₱200, **Then** system displays "Cash Tendered: ₱200.00, Total: ₱145.00, Change: ₱55.00", Confirm button enabled
2. **Given** cash payment ready with ₱55 change calculated, **When** cashier presses Confirm (Enter), **Then** system completes in single transaction: sale status→PAID, invoice generated (VAT-2026-00042), payment record (method=CASH, amount=₱200, change=₱55), stock movements created (SALE type, qty negative), audit ledger entry (SALE_PAID), receipt prints automatically
3. **Given** cart total is ₱100, **When** cashier presses Exact Cash button, **Then** system assumes tendered=₱100, change=₱0, skips amount entry, immediately finalizes sale
4. **Given** cashier enters tendered ₱50 for ₱145 total (insufficient), **When** amount entered, **Then** system shows error "Insufficient amount. ₱95.00 short. Please enter at least ₱145.00" and disables Confirm button

---

### User Story 2 - Process Card Payment with Terminal Integration Placeholder (Priority: P2)

When customer pays by debit/credit card, cashier must be able to select Card payment method, process payment through external terminal (manual workflow in Phase 1), enter terminal reference number, and finalize transaction. System records payment as CARD tender type with reference for reconciliation. Terminal integration is manual in MVP (cashier operates separate terminal, enters approval code), with automatic integration planned for Phase 2.

**Why this priority**: Card payments are growing (15-20% of transactions) and required for professional POS. While cash (P1) is most critical, card support (P2) is essential for modern retail. Manual terminal workflow is acceptable for MVP.

**Independent Test**: Can be fully tested by building cart totaling ₱500, pressing Card (F2), simulating external terminal approval (cashier manually swipes card on separate device), entering terminal reference "TERM-12345" and last 4 digits "4242", pressing Confirm, and verifying sale finalizes with payment_method=CARD, reference stored, receipt shows card details. Delivers card payment capability.

**Acceptance Scenarios**:

1. **Given** cart total is ₱500, **When** cashier presses Card (F2), **Then** system displays "Process card on terminal. Enter approval details when complete." with fields: Terminal Reference, Last 4 Digits (optional), Amount (pre-filled ₱500)
2. **Given** cashier processes card externally and receives approval code "TERM-12345", **When** cashier enters reference and presses Confirm, **Then** system finalizes sale with payment_method=CARD, reference="TERM-12345", amount=₱500, invoice prints showing "PAID BY: Card ending ****" (if last 4 provided)
3. **Given** card terminal declines transaction, **When** cashier presses Cancel on payment screen, **Then** system returns to cart (sale remains DRAFT), cashier can try different payment method
4. **Given** cart has ₱500 total, **When** cashier enters card reference but leaves last-4-digits blank, **Then** system accepts payment (last-4 is optional), records payment with reference only, prints receipt without card number

---

### User Story 3 - Process E-Wallet and Digital Payment Methods (Priority: P3)

For customers paying via GCash, PayMaya, or other e-wallet services, cashier must be able to select E-Wallet payment method, display QR code or payment instructions to customer, wait for payment confirmation (manual verification of notification in Phase 1), enter transaction reference, and finalize sale. This supports growing digital payment adoption in Philippines.

**Why this priority**: E-wallets are rapidly growing (5-10% of transactions, higher in urban areas) but less common than cash/card. Manual confirmation is acceptable for MVP. This follows cash (P1) and card (P2) workflows.

**Independent Test**: Can be fully tested by building cart totaling ₱300, pressing E-Wallet (F3), cashier instructs customer to send payment via GCash, customer shows payment confirmation screenshot, cashier enters GCash reference "GCASH-789123", presses Confirm, and verifies sale finalizes with payment_method=EWALLET, reference stored. Delivers digital payment capability.

**Acceptance Scenarios**:

1. **Given** cart total is ₱300, **When** cashier presses E-Wallet (F3) and selects "GCash", **Then** system displays "Customer pays ₱300.00 via GCash to [Store Number]. Wait for payment confirmation." with reference number entry field
2. **Given** customer completes GCash payment and shows confirmation, **When** cashier enters reference "GCASH-789123" and presses Confirm, **Then** system finalizes sale with payment_method=EWALLET, provider="GCash", reference="GCASH-789123", amount=₱300
3. **Given** e-wallet payment screen is open, **When** customer cannot complete payment, cashier presses Cancel, **Then** system returns to cart, cashier can select different payment method
4. **Given** cashier processes e-wallet payment, **When** reference format is invalid (too short), **Then** system shows validation warning but allows override with supervisor approval (to handle edge cases)

---

### User Story 4 - Handle Split/Multi-Tender Payments (Priority: P4)

When customer wants to pay with multiple methods (e.g., ₱200 cash + ₱300 card), cashier must be able to add multiple payment entries until total tender matches sale amount. System tracks remaining balance and validates full payment before allowing finalization. Common in Philippines where customers combine cash with cards/e-wallets.

**Why this priority**: Split tender is less common than single-tender payments (~5% of transactions) but important for customer service. System can function without it temporarily. This is an enhancement that follows basic payment types (P1-P3).

**Independent Test**: Can be fully tested by building cart totaling ₱500, pressing Split (F4), adding Cash ₱200 (shows remaining ₱300), adding Card ₱300 (shows remaining ₱0, Finalize enabled), pressing Finalize, and verifying sale completes with 2 payment records, both reflected in audit log and receipt. Delivers split payment capability.

**Acceptance Scenarios**:

1. **Given** cart total is ₱500, **When** cashier presses Split (F4), **Then** system displays split payment screen showing "Total: ₱500.00, Paid: ₱0.00, Remaining: ₱500.00" with tender type buttons (Cash, Card, E-Wallet)
2. **Given** split payment started, **When** cashier adds Cash ₱200, **Then** payment list shows "Cash: ₱200.00", remaining updates to ₱300.00, Finalize button disabled (payment incomplete)
3. **Given** ₱200 cash paid, ₱300 remaining, **When** cashier adds Card ₱300 with reference "TERM-456", **Then** payment list shows "Cash: ₱200.00, Card: ₱300.00", remaining=₱0.00, Finalize button enabled
4. **Given** split payment complete (₱200 cash + ₱300 card), **When** cashier presses Finalize, **Then** system creates single sale with 2 payment records, invoice shows both tenders, receipt prints "PAID BY: Cash ₱200.00 + Card ₱300.00", both audit logged

---

### User Story 5 - Handle Payment Failures and Transaction Rollback (Priority: P5)

If any step of sale finalization fails (invoice generation error, printer offline, database constraint violation), system must rollback entire transaction, display clear error message, and allow cashier to retry. No partial sales can exist (invoice without payment, payment without inventory decrement). This protects data integrity and prevents accounting discrepancies.

**Why this priority**: Payment failures are rare (~1% of transactions) but critical to handle correctly. While stores can temporarily handle failed transactions manually, automatic retry/rollback (P5) prevents data corruption and improves reliability. This is an operational safety net that follows core payment flows.

**Independent Test**: Can be fully tested by simulating database constraint failure (duplicate invoice number), attempting payment, verifying transaction rollback (sale remains DRAFT), error message displays, cashier can retry, and second attempt succeeds with next invoice number. Delivers transactional integrity protection.

**Acceptance Scenarios**:

1. **Given** cart ready for payment, printer is offline, **When** cashier finalizes cash payment, **Then** system completes sale transaction (PAID, invoice generated, stock decremented), displays warning "Receipt printing failed. Printer offline. Reprint from Transaction History." Sale is complete despite print failure (print is non-critical)
2. **Given** database transaction fails mid-finalization (e.g., invoice number conflict), **When** error occurs, **Then** system rolls back entire transaction (sale remains DRAFT, no invoice, no payment record, no stock movement), displays error "Payment failed: database error. Please try again", cashier can retry
3. **Given** payment finalized but invoice generation step fails, **When** error detected, **Then** system rolls back all changes, sale returns to DRAFT, cashier sees "Invoice generation failed. Please contact support if problem persists", can retry or escalate
4. **Given** payment completed successfully, **When** inventory decrement step fails (e.g., negative stock validation in strict mode), **Then** system rolls back entire transaction, displays "Sale cannot complete: insufficient stock for [Product]. Adjust quantity or override", supervisor can override stock validation to complete sale

---

### Edge Cases

- What happens when cashier accidentally enters wrong cash tendered amount (e.g., ₱1000 instead of ₱100)?
  - Cashier can cancel payment screen and return to cart before confirming. After confirmation, payment is final; correction requires voiding entire sale (if pre-payment void threshold not exceeded) or processing refund (post-payment).

- How does the system handle exact change scenarios when cashier has no small bills (e.g., change is ₱3.50 but only ₱5 bills available)?
  - System calculates and displays exact change required. Cashier handling of physical change rounding is manual store policy; system records exact amounts for accounting accuracy. Store may implement "round-up donation" feature in Phase 2.

- What happens if customer walks away during card payment processing (card inserted but not completed)?
  - Cashier presses Cancel on payment screen, returns to cart (sale DRAFT). If card was already charged on terminal, cashier must void terminal transaction manually and retry. Full terminal integration in Phase 2 will handle automatic void.

- How does the system handle partial payment scenarios when customer doesn't have enough money/credit?
  - System validates tendered amount >= total before enabling Confirm. For split payment, remaining balance must reach ₱0 before Finalize enabled. If customer cannot pay full amount, cashier must remove items from cart or void sale.

- What happens when attempting to pay for a held sale that was recalled?
  - Recalled held sales work exactly like fresh sales - once recalled to DRAFT, payment proceeds normally. System validates cart hasn't been modified by another terminal (race condition protection).

- How does the system handle duplicate invoice number generation if two terminals finalize sales simultaneously?
  - Invoice number allocation uses database-level atomic increment with unique constraint. If conflict occurs (race condition), second transaction fails and automatically retries with next number. Cashier never sees the conflict.

- What happens when network/power fails during the critical payment finalization transaction?
  - If power loss occurs mid-transaction, database rollback ensures no partial data. On restart, sale is still DRAFT in memory (lost) or HELD (if saved). Cashier must rebuild cart or recall held sale. No data corruption occurs due to transactional integrity.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide payment interface accessible via keyboard shortcuts: F1 (Cash), F2 (Card), F3 (E-Wallet), F4 (Split)
- **FR-002**: System MUST display payment screen showing: sale total, tender type, tendered amount entry field (for cash), remaining balance (for split), Confirm/Cancel buttons
- **FR-003**: System MUST calculate change for cash payments: change = tendered_amount - sale_total, displayed prominently before confirmation
- **FR-004**: System MUST validate tendered amount >= sale total for single cash payment, showing error and disabling Confirm if insufficient
- **FR-005**: System MUST provide "Exact Cash" shortcut that assumes tendered amount equals sale total and skips amount entry (F1 twice)
- **FR-006**: System MUST support card payment entry with fields: terminal reference (required), last 4 digits (optional), amount (pre-filled, read-only)
- **FR-007**: System MUST support e-wallet payment entry with fields: provider selection (GCash, PayMaya, Other), transaction reference (required), amount (pre-filled)
- **FR-008**: System MUST support split/multi-tender payment allowing multiple payment entries until total tender = sale total
- **FR-009**: System MUST track and display remaining balance during split payment: remaining = sale_total - sum(payment_entries)
- **FR-010**: System MUST enable Finalize button only when remaining balance = ₱0.00 (fully paid) for split payment
- **FR-011**: System MUST execute sale finalization as single atomic database transaction including: sale status → PAID, invoice generation with next serial number, payment record(s) creation, stock movement records (SALE type, negative quantities), audit ledger entry (SALE_PAID event)
- **FR-012**: System MUST rollback entire transaction if any step fails, leaving sale in DRAFT status and displaying specific error message
- **FR-013**: System MUST generate BIR-compliant invoice during finalization using next available invoice number from configured series
- **FR-014**: System MUST create payment record(s) with: payment_id (UUID), sale_id, payment_method (CASH/CARD/EWALLET), amount, reference (for card/ewallet), change_amount (for cash), created_at
- **FR-015**: System MUST create stock movement records for each sale line with: movement_type=SALE, quantity (negative), unit_cost (from product), reference_type=SALE, reference_id=sale_id
- **FR-016**: System MUST create audit ledger entry with: event_type=SALE_PAID, entity_type=SALE, entity_id=sale_id, payload snapshot (full sale+payments+invoice), actor_user_id, device_id, timestamp
- **FR-017**: System MUST automatically trigger receipt/invoice printing after successful payment finalization
- **FR-018**: System MUST handle printer failure gracefully: complete transaction, display "Print failed" warning, offer reprint option from transaction history
- **FR-019**: System MUST reset register to new empty sale (DRAFT) after successful payment and printing
- **FR-020**: System MUST prevent payment finalization if sale has no lines (empty cart), displaying error "Cannot pay for empty sale"
- **FR-021**: System MUST allow cashier to cancel payment screen before confirmation, returning to cart with sale remaining DRAFT
- **FR-022**: System MUST prevent modification of sale after payment is confirmed (status = PAID); corrections require refund workflow
- **FR-023**: System MUST complete all finalization operations within 2 seconds for typical sale (5 items, 1 payment, invoice generation, receipt print)
- **FR-024**: System MUST work fully offline, storing all completed sales locally with sync to cloud when available (Phase 2)

### Key Entities

- **Sale Payment**: Represents a single tender entry for a sale. Key attributes: payment_id (UUID), sale_id (foreign key), payment_method (enum: CASH, CARD, EWALLET), amount, change_amount (for cash only), reference (terminal/transaction reference for card/ewallet), provider (e.g., "GCash" for ewallet), created_at. Relationship: many payments to one sale (split tender). Immutable after sale is PAID.

- **Stock Movement**: Represents inventory change triggered by sale. Key attributes: movement_id (UUID), store_id, product_id, location_id (if multi-location), movement_type=SALE, quantity (negative for sales, e.g., -2), unit_cost (for COGS calculation), reference_type=SALE, reference_id=sale_id, created_by_user_id, created_at. Used to decrement available stock and calculate cost of goods sold.

- **Invoice** (from Feature #1): Generated during payment finalization. Links to sale via sale_id foreign key. Contains invoice number, seller/buyer info, line items snapshot, amounts, VAT breakdown, and BIR-required metadata.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Cash payments complete within 5 seconds from F1 press to receipt printing (scan-scan-scan-F1-Enter-print workflow)
- **SC-002**: Change calculation is 100% accurate across all transactions (zero calculation errors)
- **SC-003**: Payment finalization transaction completes within 2 seconds for typical 5-item sale including invoice generation and stock decrement
- **SC-004**: 100% transactional integrity maintained (zero partial sales with invoice-but-no-payment or payment-but-no-stock-decrement)
- **SC-005**: System handles payment failures gracefully with automatic rollback in 100% of error cases (zero data corruption)
- **SC-006**: Split/multi-tender payments handle up to 5 tender entries without performance degradation (< 3 second finalization)
- **SC-007**: Printer failures do not block sale completion (100% of sales finalize successfully even if print fails, with reprint option available)
- **SC-008**: Invoice numbers are sequentially unique with zero duplicates (guaranteed by atomic increment and database constraints)
- **SC-009**: Audit trail captures 100% of payment events with complete payment details (method, amount, reference, timestamp, actor)
- **SC-010**: Cashiers can process 20+ transactions per hour including all payment types without system slowdown or errors

## Assumptions

- Cash tendered amounts are entered manually by cashier (no automatic cash drawer integration in Phase 1); cash drawer integration planned for Phase 2
- Card terminal integration is manual in Phase 1 (separate physical terminal, cashier enters approval codes); automated terminal API integration planned for Phase 2
- E-wallet QR code generation and automatic confirmation planned for Phase 2; Phase 1 uses manual reference entry after customer shows payment confirmation
- Receipt printing uses thermal printer with ESC/POS protocol; print failure does not block sale completion (print is non-critical, can be reprinted)
- Invoice number series must be pre-configured by administrator before first sale (covered in BIR Invoice Management feature #1)
- Stock movements are recorded at sale finalization; real-time stock availability checking during cart building is optional (warning-only)
- Payment processing works fully offline; no internet connection required for cash/card/ewallet payments (cloud sync for payment aggregation is Phase 2)
- Change rounding (e.g., to nearest ₱0.05) is not implemented; system calculates exact change; manual rounding is store policy
- Split payment validation ensures exact match (no overpayment); if customer tenders more than required, cashier must adjust amounts before finalizing
- Refund processing (inverse of payment) is separate workflow (Return feature, not covered in this spec)

## Dependencies

- **Sales Register Module**: Payment processes cart from DRAFT sale; requires sale_id and cart contents
- **BIR Invoice Management Module**: Payment finalization generates invoice using invoice series and numbering logic
- **Product Catalog Module**: Stock movements require product cost data for COGS calculation
- **Inventory Module**: Stock movement records must be created and stock balances updated
- **Audit Ledger Module**: All payment events must be logged with complete payload snapshots
- **Printer Integration**: Receipt/invoice printing triggered after finalization; graceful degradation if printer unavailable
- **User Authentication Module**: Cashier user_id recorded in payment, stock movement, and audit records
- **Database Transaction Support**: Atomic multi-step finalization requires BEGIN/COMMIT/ROLLBACK transaction handling

## Out of Scope

- Automatic card terminal integration via API — Phase 1 uses manual terminal operation; API integration planned for Phase 2
- E-wallet QR code generation and automatic payment confirmation — Phase 1 uses manual reference entry; API integration planned for Phase 2
- Cash drawer integration and automatic open on cash payment — Phase 1 assumes cashier opens drawer manually; hardware integration planned for Phase 2
- Gift card and store credit as tender types — separate payment methods requiring balance tracking; planned for Phase 2 Customer module
- Layaway and installment payment plans — multi-payment workflows requiring separate payment schedule tracking; Phase 2
- Tip and gratuity handling — hospitality-specific feature; planned for Phase 2 if required
- Payment reversal (card chargeback, e-wallet refund) — handled through Return/Refund workflow, not direct payment reversal
- Multi-currency support — Phase 1 uses PHP only; multi-currency for tourist stores planned for Phase 2
- Payment reporting and reconciliation dashboard — covered in separate Reporting module
- Automatic end-of-day payment reconciliation and settlement — Z-reading export provides data; automated reconciliation planned for Phase 2

## Workflow Notes

This feature implements the final step of the sale lifecycle described in:
- `.docs/05-workflows.md` - Section 1.2: Sale posting (transaction boundaries) and Section 2: Cash sale sequence
- `.docs/04-ui-ux.md` - Section 4.2: Totals panel with tender buttons and payment modal

**Sale State Transition**:
- Payment initiation: DRAFT → PAYMENT (in-progress)
- Payment success: PAYMENT → PAID (final)
- Payment cancellation: PAYMENT → DRAFT (cashier cancels)
- Payment failure: PAYMENT → DRAFT (automatic rollback)

**Critical Transaction Boundary**:
When sale becomes PAID, system MUST execute in single atomic transaction:
1. Update sale status → PAID, set completed_at timestamp
2. Generate invoice with next serial number (BIR compliance)
3. Create payment record(s) with all tender details
4. Create stock movement records (negative quantities for SALE type)
5. Write audit ledger entry (SALE_PAID event with complete payload)
6. (Optional) Enqueue sync outbox for cloud replication (Phase 2)

If any step fails → ROLLBACK entire transaction, display error, allow retry.

**Important**: This feature completes the end-to-end sale flow started in Sales Register (Feature #4). Together they form the core POS transaction workflow: Scan → Cart → Payment → Invoice → Receipt.

## Clarifications

### Session 2026-01-21

**Q1: When calculating change for cash payments, should the system round change amounts to the nearest 5 centavos (₱0.05) or use exact centavo amounts?**
→ A: System calculates and displays exact change to the centavo (₱0.01 precision). No automatic rounding. Change amount stored in database as DECIMAL(12,2). Example: if total is ₱145.47 and tendered is ₱200, change is ₱54.53 exactly. Manual rounding (giving ₱54.55 or ₱54.50) is cashier/store discretion and not tracked by system. This ensures accounting accuracy matches physical cash tendered.

**Q2: In split payment scenarios, what happens if the sum of entered tender amounts exceeds the sale total (overpayment)?**
→ A: System prevents overpayment. When cashier attempts to add a tender that would make sum(payments) > sale_total, show error: "Amount exceeds remaining balance. Remaining: ₱[X]. Please enter ₱[X] or less." User must adjust the amount before adding. This prevents accounting errors where change is unclear (which tender gets change?). For exact match only, remaining must equal ₱0.00 before Finalize enabled.

**Q3: What is the exact transaction isolation level and locking strategy used during payment finalization to prevent race conditions with concurrent sales?**
→ A: Use SERIALIZABLE isolation level for payment finalization transaction. Transaction locks: exclusive lock on sale record (SELECT ... FOR UPDATE on sales WHERE sale_id=?), shared lock on invoice_series (to read next_number), exclusive lock when updating next_number (atomic increment). If conflict detected (e.g., duplicate invoice number despite atomic increment), rollback and retry automatically up to 3 times with exponential backoff (10ms, 50ms, 200ms). If still fails, show error to cashier: "Payment failed due to high transaction volume. Please try again."

**Q4: When payment finalization fails and rolls back, should the system preserve the payment attempt details (entered tender amounts, references) for retry, or require cashier to re-enter?**
→ A: System preserves entered payment details in UI state for convenience. After rollback, payment screen remains open with all fields populated (cash amount, card reference, etc.) and displays error banner: "Payment failed: [reason]. Please retry." Cashier can press Confirm again to retry with same details or Cancel to modify. This reduces re-entry friction for transient errors (e.g., network hiccup). If cashier cancels, all payment data is discarded and cart returns to DRAFT.

**Q5: How should the system handle stock movement creation when inventory tracking is disabled for specific products (e.g., services or non-inventory items)?**
→ A: Check product.track_inventory flag before creating stock movement. If product.track_inventory = false, skip stock movement record creation for that line item. Payment finalization transaction still succeeds. Stock movement records only created for lines where product.track_inventory = true. This supports mixed carts (physical goods + services). Invoice and payment records always created regardless of inventory tracking setting.

**Updated Functional Requirements:**

- **FR-025**: System MUST calculate change with exact centavo precision (DECIMAL(12,2)) without automatic rounding
- **FR-026**: System MUST prevent overpayment in split tender by rejecting entries that would exceed remaining balance
- **FR-027**: System MUST use SERIALIZABLE isolation level for payment finalization transaction with SELECT FOR UPDATE on sale record and atomic invoice number increment
- **FR-028**: System MUST retry failed payment finalization automatically up to 3 times with exponential backoff (10ms, 50ms, 200ms) before showing error
- **FR-029**: System MUST preserve entered payment details in UI after rollback to allow retry without re-entry
- **FR-030**: System MUST skip stock movement creation for products with track_inventory=false while still completing payment finalization

**Updated Key Entities:**

- **Sale Payment**: Added constraint: for split tender, SUM(amount) MUST equal sale.total exactly, no overpayment allowed
- **Stock Movement**: Added condition: only created if product.track_inventory = true, allowing mixed carts with services/non-inventory items
