# Feature Specification: Returns & Refunds

**Feature Branch**: `009-returns-refunds`
**Created**: 2026-01-21
**Status**: Draft
**Input**: Returns & Refunds: Process customer returns with invoice lookup, partial returns, refund routing (cash/card/store credit), and stock restoration

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Return by Invoice Lookup with Full Refund (Priority: P1)

A customer brings back a defective product with their receipt showing invoice #SI-2026-00123. The cashier presses F4 (Returns shortcut), enters the invoice number, and the system displays the original sale with all items, quantities, and prices. The cashier selects the defective item (1 unit of "Shampoo 500ml" sold for ₱89.75), confirms the return reason "Defective product", and processes the refund. The system creates a return transaction, restores the stock to inventory (+1 unit), refunds ₱89.75 in cash (matching original tender), prints a return receipt, and logs the event to the audit ledger.

**Why this priority**: Returns with receipt/invoice are the most common and straightforward return scenario - customers have proof of purchase, making validation simple. This is P1 because returns handling is essential for customer satisfaction and must work reliably to avoid disputes.

**Independent Test**: Can be fully tested by creating a sale, then processing a return for that sale using the invoice number, and verifying that the return transaction is created, stock is restored, refund is issued, and audit log is updated. Delivers immediate value by enabling basic return handling.

**Acceptance Scenarios**:

1. **Given** a customer presents invoice #SI-2026-00123 for a ₱450.00 sale (1 item), **When** the cashier enters the invoice number and selects the item for return, **Then** the system displays original sale details, creates a return transaction with sale_type=RETURN, status=PAID, original_sale_id link, restores stock (+1 unit), and refunds ₱450.00 cash
2. **Given** an invoice is looked up successfully, **When** the cashier selects all items from the original sale for return, **Then** the system processes a full return with refund amount matching the original total
3. **Given** a return is processed, **When** the system finalizes the transaction, **Then** a return receipt is printed showing: return invoice number, original invoice reference, returned items with quantities/prices, refund amount, refund method, cashier name, timestamp
4. **Given** a return transaction is completed, **When** the system saves the return, **Then** an audit ledger entry is created with event_type=RETURN_PROCESSED, user_id, original_sale_id, return_sale_id, refund_amount, and timestamp
5. **Given** the system is offline, **When** a cashier processes a return, **Then** the operation succeeds using local database with zero network dependency

---

### User Story 2 - Partial Returns (Priority: P2)

A customer purchased 5 items on one invoice but wants to return only 2 of them. The cashier looks up the invoice, sees all 5 items listed with their quantities, and selects only the 2 items the customer is returning. The system calculates the partial refund amount (₱178.50 for the 2 items) and processes the return, leaving the other 3 items as non-returned on the original sale.

**Why this priority**: Partial returns are common in retail (customer keeps some items, returns others from the same purchase). Priority P2 because it builds on the core return functionality (P1) but adds complexity in partial refund calculation and tracking which items were returned.

**Independent Test**: Can be tested by creating a sale with 3 different products, then returning only 2 of them, and verifying that the refund amount matches only the returned items and stock is restored for only those items. Delivers operational flexibility for mixed-item returns.

**Acceptance Scenarios**:

1. **Given** an original sale has 3 line items (Product A qty=2 @₱50, Product B qty=1 @₱100, Product C qty=3 @₱25), **When** the cashier selects only Product A (qty=2) and Product C (qty=1) for return, **Then** the system calculates refund amount=₱125 (₱100 + ₱25), creates return lines for only those items, and restores stock only for returned products
2. **Given** a partial return is processed, **When** the system creates stock movements, **Then** RETURN movements are created only for returned items (Product A +2 units, Product C +1 unit), not for items kept by customer
3. **Given** an item has quantity > 1 on the original sale (qty=5), **When** the cashier returns only partial quantity (qty=2), **Then** the system allows partial quantity return and calculates refund as unit_price × returned_quantity
4. **Given** a partial return is completed, **When** the original invoice is looked up again later, **Then** the system displays which items/quantities have already been returned and prevents duplicate returns beyond original purchased quantity
5. **Given** a customer attempts to return more quantity than originally purchased (bought 3, returning 5), **When** the cashier submits the return, **Then** the system displays error "Cannot return more than purchased quantity (max: 3)" and prevents the return

---

### User Story 3 - Refund Routing to Original Tender (Priority: P3)

A customer returns an item that was originally paid for by card (₱1,250.00). The cashier processes the return and the system automatically suggests refunding to the original payment method (card). The cashier confirms, and the system creates a refund payment record with payment_method=CARD, instructs the cashier to process the card refund on the terminal manually, and records the card terminal reference number for audit purposes.

**Why this priority**: Refund routing (matching refund method to original payment) is important for accounting accuracy and customer preference, but adds complexity. Priority P3 because basic returns (P1-P2) can default to cash refunds initially while refund routing is implemented.

**Independent Test**: Can be tested by creating sales with different payment methods (cash, card, e-wallet) and verifying that returns suggest the matching refund method and record the refund payment correctly. Delivers better customer experience and accounting accuracy.

**Acceptance Scenarios**:

1. **Given** an original sale was paid in cash, **When** the cashier processes the return, **Then** the system defaults to refund_method=CASH and creates a sale_payment record with payment_method=CASH, amount=negative refund amount
2. **Given** an original sale was paid by card, **When** the cashier processes the return, **Then** the system suggests refund_method=CARD, prompts cashier to process card refund on payment terminal, and records terminal reference number
3. **Given** an original sale was paid by e-wallet (GCash), **When** the cashier processes the return, **Then** the system suggests refund_method=EWALLET with note "Instruct customer to check for refund in GCash account within 3-5 days"
4. **Given** a customer prefers store credit instead of original tender refund, **When** the cashier selects refund_method=STORE_CREDIT, **Then** the system creates a store credit balance for the customer (if customer profile exists) and prints a store credit voucher
5. **Given** an original sale was paid with split payment (₱500 cash + ₱500 card), **When** the full sale is returned, **Then** the system prorates the refund across both payment methods (₱500 cash refund + ₱500 card refund) or allows cashier to select single refund method with supervisor approval

---

### User Story 4 - No-Receipt Returns with Supervisor Approval (Priority: P4)

A customer wants to return a product but does not have the receipt. The cashier scans the product barcode and the system finds the product in the catalog. The cashier selects "No-Receipt Return", enters reason "Lost receipt", and requests supervisor approval. A supervisor enters their PIN, the system validates they have `returns:no_receipt` permission, and approves the return. The system creates a return transaction without linking to an original sale, uses the current catalog price for the refund amount, restores stock, and logs both the cashier and supervisor to the audit ledger.

**Why this priority**: No-receipt returns are less common and require more controls (supervisor approval, policy validation) to prevent fraud. Priority P4 because this is a secondary workflow that can be deferred until core return flows (P1-P3) are stable.

**Independent Test**: Can be tested by attempting a no-receipt return without supervisor approval (should be blocked), then with supervisor approval (should succeed), and verifying that audit log captures both users. Delivers operational flexibility for customer service while maintaining fraud controls.

**Acceptance Scenarios**:

1. **Given** a customer requests a no-receipt return, **When** the cashier scans the product and selects "No-Receipt Return", **Then** the system prompts for supervisor approval with reason_code field (required)
2. **Given** a supervisor with `returns:no_receipt` permission enters their PIN, **When** they approve the no-receipt return, **Then** the system creates a return transaction with sale_type=RETURN, original_sale_id=NULL, reason_code="No receipt - [reason]", approved_by_user_id=[supervisor_id]
3. **Given** a no-receipt return is approved, **When** the system calculates refund amount, **Then** it uses the current catalog price (not historical sale price, since there's no original sale)
4. **Given** a cashier attempts a no-receipt return but supervisor does not approve, **When** the supervisor cancels or times out (60 seconds), **Then** the return is aborted and no transaction is created
5. **Given** a no-receipt return policy is configured with restrictions (e.g., max refund ₱500, only within 7 days of likely purchase), **When** the return violates policy, **Then** the system displays policy violation warning and requires additional supervisor override

---

### User Story 5 - Exchange Flow (Return + Resale) (Priority: P5)

A customer wants to exchange a product for a different size/color. The cashier looks up the original sale, processes the return (refund ₱299.00), then immediately starts a new sale for the exchange product (₱299.00). The system can optionally link the return and new sale as an "exchange" transaction, or treat them as separate return + sale operations. The net cash impact is zero if prices match, or the customer pays the difference if the new item costs more.

**Why this priority**: Exchanges are a convenience feature that streamlines return-then-repurchase workflows, but they can be handled as two separate transactions (return + sale) in MVP. Priority P5 because it's operationally nice to have but not essential for core return functionality.

**Independent Test**: Can be tested by processing a return followed immediately by a new sale, verifying that both transactions are recorded correctly and optionally linked as an exchange. Delivers convenience but is not blocking for basic return operations.

**Acceptance Scenarios**:

1. **Given** a customer wants to exchange Product A for Product B (same price), **When** the cashier processes the return and then the new sale, **Then** the system records two separate transactions (return + sale) with optional exchange_transaction_id linking them
2. **Given** an exchange where the new product costs more (original ₱299, new ₱349), **When** the cashier completes both transactions, **Then** the customer pays the ₱50 difference in cash or card
3. **Given** an exchange where the new product costs less (original ₱349, new ₱299), **When** the cashier completes both transactions, **Then** the system refunds the ₱50 difference to the customer
4. **Given** an exchange is initiated but the customer changes their mind about the new product, **When** the cashier cancels the new sale (status=VOIDED), **Then** the return transaction remains PAID and the customer receives their full refund without purchasing a new item
5. **Given** an exchange transaction is completed, **When** the system generates reports, **Then** daily sales reports can optionally display exchanges separately from regular sales and returns for clearer net sales analysis

---

### Edge Cases

- **Return Outside Policy Window**: What if a customer tries to return an item 60 days after purchase but policy is 30 days? → System displays policy violation warning; requires supervisor override with reason; logs override to audit ledger
- **Damaged/Opened Product Returns**: Can a customer return a product that is opened or damaged? → Configurable per product category; system prompts for condition assessment (New/Opened/Damaged); damaged returns may refund at reduced amount or require supervisor approval
- **Return of Discounted Items**: If an item was sold with 20% discount, what amount is refunded? → Refund matches the actual sale price (discounted amount), not the original catalog price; refund calculation uses sale_lines.line_total from original sale
- **Multiple Returns from Same Invoice**: Can a customer return items from the same invoice on different days? → Yes, system tracks returned quantities per line item; prevents total returned quantity from exceeding original quantity
- **Return After Price Change**: If product price changed from ₱100 (sale time) to ₱120 (return time), what amount is refunded? → Refund uses original sale price (₱100), not current catalog price; ensures accounting accuracy
- **Return Limits Per Customer**: Should there be fraud detection for excessive returns? → Out of scope for MVP; future feature could flag customers with high return rates for manager review
- **Stock Restoration for Non-Resaleable Items**: If a returned item is damaged and cannot be resold, should stock be restored? → Yes, stock is always restored via RETURN movement; manager creates separate ADJUST movement with negative quantity and reason="Damaged - not resaleable" if item is discarded
- **Refund Larger Than Current Cash Drawer Balance**: What if refund amount exceeds cash on hand in drawer? → System displays warning "Insufficient cash in drawer (available: ₱X, refund: ₱Y)"; cashier can request cash-in from manager or offer alternative refund method

## Requirements *(mandatory)*

### Functional Requirements

**Invoice Lookup & Validation**
- **FR-001**: System MUST support invoice lookup by: invoice number, date range, customer name/ID, product barcode
- **FR-002**: System MUST display original sale details when invoice is found: invoice number, sale date, cashier, items with quantities/prices, total amount, payment method(s)
- **FR-003**: System MUST validate return eligibility based on configurable return policy: time window (default 30 days from sale date), product category restrictions (e.g., no returns on perishables)
- **FR-004**: System MUST display policy violation warnings and require supervisor override for: returns outside time window, restricted category returns, high-value returns (configurable threshold)
- **FR-005**: System MUST track returned quantities per line item and prevent returns exceeding original purchased quantity

**Return Transaction Creation**
- **FR-006**: System MUST create a return transaction with the following attributes: sale_type=RETURN, status=PAID, original_sale_id (link to original sale), return_reason_code, cashier_user_id, approved_by_user_id (if supervisor approval), completed_at timestamp
- **FR-007**: System MUST create return lines matching selected items from original sale with quantities and prices (can be negative line_total or positive return lines - implementation choice)
- **FR-008**: System MUST calculate refund amount as SUM(unit_price × returned_quantity) for selected items, including proportional tax and discount adjustments
- **FR-009**: System MUST create return transaction, stock movements, and refund payment atomically within a single database transaction (all succeed or all rollback)
- **FR-010**: System MUST generate a unique return invoice number distinct from the original sale invoice number

**Stock Restoration**
- **FR-011**: System MUST create RETURN stock movements automatically when a return transaction is finalized, with movement_type=RETURN, positive quantity, reference_type=SALE_ID, reference_id=[return_sale_id]
- **FR-012**: System MUST restore stock balances for returned products immediately upon return finalization (same atomic transaction)
- **FR-013**: System MUST link RETURN stock movements to the return transaction for audit traceability

**Refund Payment Processing**
- **FR-014**: System MUST suggest refund payment method matching the original sale payment method (cash→cash, card→card, e-wallet→e-wallet)
- **FR-015**: System MUST allow cashier to override suggested refund method and select alternative (cash, card, e-wallet, store credit) with optional supervisor approval for policy compliance
- **FR-016**: System MUST create refund payment records in sale_payments table with payment_method, negative amount (or amount with refund flag), reference (terminal ref for card, GCash ref for e-wallet)
- **FR-017**: System MUST handle split payment returns by prorating refund across original payment methods OR allowing single refund method selection
- **FR-018**: System MUST update shift expected_cash calculation for cash refunds (cash_refunds decrease expected cash at shift close)

**No-Receipt Returns**
- **FR-019**: System MUST support no-receipt returns with supervisor approval (user must have `returns:no_receipt` permission)
- **FR-020**: System MUST create no-receipt return transactions with original_sale_id=NULL, reason_code (required), approved_by_user_id, and use current catalog price for refund calculation
- **FR-021**: System MUST enforce configurable no-receipt return policy: maximum refund amount limit, product eligibility, time-since-product-active restrictions
- **FR-022**: System MUST log both cashier and supervisor user IDs to audit ledger for no-receipt returns

**Return Receipts & Printing**
- **FR-023**: System MUST print a return receipt upon finalization showing: return invoice number, original invoice reference (if available), returned items with quantities/prices, refund amount, refund method, cashier name, supervisor name (if applicable), timestamp
- **FR-024**: System MUST display the return receipt for reprinting from transaction history if printing fails

**Audit & Reporting**
- **FR-025**: System MUST log all return transactions to audit ledger with event_type=RETURN_PROCESSED, user_id (cashier), approved_by_user_id (if applicable), original_sale_id, return_sale_id, refund_amount, refund_method, return_reason_code, timestamp
- **FR-026**: System MUST provide return history view with filters: date range, cashier, refund method, return reason, original invoice number
- **FR-027**: System MUST generate returns summary report showing: total returns count, total refund amount, returns by reason code, returns by product, no-receipt returns count
- **FR-028**: System MUST support exporting return history to CSV for external analysis

**Exchange Workflow (Optional)**
- **FR-029**: System MUST support optional exchange workflow linking a return transaction and a new sale transaction with exchange_transaction_id for reporting purposes
- **FR-030**: System MUST calculate price difference for exchanges and collect payment (if new item costs more) or issue refund (if new item costs less)

### Key Entities

- **Return Transaction**: Specialized sale record with sale_type=RETURN. Attributes: return_sale_id, original_sale_id, store_id, device_id, cashier_user_id, approved_by_user_id, status (PAID), sale_type (RETURN), subtotal (negative or positive), discount_total, tax_total, total, return_reason_code, notes, opened_at, completed_at, invoice_id
- **Return Line**: Line item for returned product. Attributes: return_line_id, return_sale_id, original_sale_line_id, product_id, description, quantity (positive or negative), unit_price, line_total
- **Refund Payment**: Payment record for refund. Attributes: refund_payment_id, return_sale_id, payment_method (CASH, CARD, EWALLET, STORE_CREDIT), amount (negative or flagged as refund), reference (terminal ref, GCash ref), created_at
- **Return Policy Configuration**: Store-level settings. Attributes: return_window_days (default 30), restricted_categories (list of category_ids), require_supervisor_for_no_receipt (boolean), no_receipt_max_amount (default ₱500), high_value_return_threshold (default ₱5000)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Invoice lookup by invoice number returns results in < 500ms for database with up to 50,000 sales
- **SC-002**: Return transaction finalization (create return, restore stock, issue refund, print receipt) completes in < 5 seconds
- **SC-003**: 100% of finalized returns have corresponding RETURN stock movements (one per returned line item)
- **SC-004**: Stock balance accuracy maintained: returned items restore inventory correctly (verified via reconciliation reports)
- **SC-005**: 100% of returns are logged to audit ledger with cashier user_id, refund amount, and return reason
- **SC-006**: Supervisor approval workflow for no-receipt returns completes in < 10 seconds (from cashier request to supervisor PIN to approval logged)
- **SC-007**: Return receipt printing succeeds or offers reprint option within < 3 seconds of finalization
- **SC-008**: Zero data loss for return transactions during power failure (all operations use atomic database transactions)
- **SC-009**: Return policy validation (time window, category restrictions) executes in < 200ms and displays clear policy violation messages
- **SC-010**: Returns reporting (daily returns summary) loads in < 2 seconds for queries spanning 30 days with up to 1,000 returns

## Out of Scope *(defer to future iterations)*

- **Automated Restocking Fee Calculation**: Deducting a percentage from refund for opened/used items (manual adjustment only in MVP)
- **Return Merchandise Authorization (RMA)**: Pre-approval workflow for high-value returns before customer brings item back
- **Customer Return History Tracking**: Flagging customers with high return rates for fraud detection
- **Supplier Return Integration**: Processing returns to suppliers (vendor RMAs)
- **Gift Returns**: Returning items purchased as gifts without revealing original price
- **Return Shipping Labels**: Handling e-commerce returns with shipping label generation
- **Advanced Exchange Logic**: Bundle/kit component exchanges, size/color matrix exchanges
- **Return Trending Analytics**: Identifying products with high return rates for quality issues

## Dependencies

This feature depends on:
- **BIR Invoice Management (Feature #1)**: Return invoices must follow BIR invoice numbering and format requirements
- **Audit Ledger (Feature #2)**: All return transactions must be logged immutably
- **Product Catalog (Feature #3)**: Return lines reference product_id and use product pricing
- **Sales Register (Feature #4)**: Returns reference original sale transactions
- **Payment Processing (Feature #5)**: Refund payment processing uses same payment handling infrastructure
- **User Authentication & Authorization (Feature #6)**: Supervisor approval requires PIN authentication and permission checks (`returns:no_receipt`, `returns:override_policy`)
- **Shift Management (Feature #7)**: Cash refunds affect shift expected_cash calculation
- **Stock Movements (Feature #8)**: RETURN movements restore inventory automatically
- **Database Transactions**: Return creation, stock restoration, and refund must be atomic

## Assumptions

1. **Receipt/Invoice as Proof**: Most returns will have the original receipt/invoice; no-receipt returns are exceptions requiring approval
2. **Return to Original Store**: Customers return items to the same store where purchased; cross-store returns are out of scope for MVP
3. **Full Refund at Sale Price**: Returns refund the exact amount paid at time of sale (including discounts, excluding rounded differences)
4. **Stock Always Restored**: All returns restore inventory via RETURN movements; damaged items are handled via separate ADJUST movements after return
5. **Manual Card/E-Wallet Refunds**: Card refunds are processed manually on payment terminal; e-wallet refunds are handled out-of-band by payment provider; system records reference numbers only
6. **Return Policy Configured at Setup**: Store manager configures return policy (time window, restrictions) during initial system setup; policy changes are infrequent
7. **No Automated Fraud Detection**: System does not automatically flag suspicious return patterns; manager reviews return reports manually
8. **Exchange as Two Transactions**: Exchanges are handled as separate return + sale transactions linked by optional exchange_transaction_id; not a special transaction type
9. **Offline Operation**: All return operations (invoice lookup, return processing, refunds) function 100% offline using local SQLite database
10. **Return Receipt Format**: Return receipts follow similar format to sale receipts with "RETURN" header and original invoice reference

## Compliance Notes

### BIR Requirements (from `.docs/06-bir-compliance-ph.md`)

- Return invoices must be BIR-compliant with unique invoice numbers, PTU/ATP/MIN information, and proper fiscal journal entries
- Return transactions must be logged to audit ledger for examination in case of BIR inspection (proof of refunds)
- Returns affect gross sales calculations in Z-readings and eSales Journal exports (sales - returns = net sales)

### Data Integrity (from `.docs/08-security-and-audit.md`)

- Return transactions are immutable once created (status=PAID); corrections require creating compensating transactions
- Supervisor approval for policy overrides must be logged with both cashier and supervisor user IDs for accountability
- Stock restoration via RETURN movements must be append-only; no deletion or modification of movement records

## Clarifications

### Session 2026-01-21

**Q1: When a return transaction is created, should it be linked to the original sale via foreign key, or only via text reference in notes field?**
→ A: Link via dedicated field: original_sale_id (foreign key to sales table). Returns table has: return_sale_id (primary key), original_sale_id (FK, nullable for no-receipt returns), return_type (WITH_RECEIPT, NO_RECEIPT, EXCHANGE). This enables queries like "all returns for original sale #123" and enforces referential integrity. Original invoice data is also snapshotted in return record for audit. No-receipt returns have original_sale_id=NULL but still create valid return transaction.

**Q2: Should partial returns create a single return transaction with multiple lines, or separate return transactions for each returned item?**
→ A: Single return transaction with multiple lines (matches original sale structure). If customer returns 2 of 5 purchased items, create one return_sale with 2 sale_lines (negative quantities). This simplifies audit trail: one return links to one original sale. Return_sale_id appears on return receipt/invoice. Multiple separate returns from same original sale create multiple return_sale records, each linking to same original_sale_id.

**Q3: When return window policy is violated (e.g., 15-day limit exceeded), should system block the return completely or allow with supervisor override?**
→ A: Allow with supervisor override (flexible approach). When return exceeds policy window: display warning "Return exceeds 15-day policy. Supervisor approval required." Supervisor enters PIN + override_reason ("Customer goodwill", "Defective product", etc.). Return proceeds normally with approved_by_user_id logged. This balances policy enforcement with customer service flexibility. Config option: strict_mode=true blocks returns entirely (no override).

**Q4: For exchange transactions, should the system create two separate transactions (return + new sale) or one combined exchange transaction?**
→ A: Create TWO linked transactions for clarity. Exchange workflow: 1) Create return_sale (negative lines for returned items, refund payment). 2) Create new_sale (positive lines for new items, tender payment). Link via exchange_group_id (UUID shared by both transactions). Return receipt shows "Exchange Return", new sale receipt shows "Exchange Purchase". Both transactions have separate audit entries but are grouped for reporting. This maintains clear transaction boundaries and simplifies accounting.

**Q5: When returning a product that was purchased at a discounted price, should the refund amount match the discounted price paid or the current catalog price?**
→ A: Refund the ORIGINAL DISCOUNTED PRICE (what customer paid). Return sale_line copies price snapshot from original sale_line: original_unit_price, original_discount_amount, original_line_total. Customer gets refunded exactly what they paid, regardless of current catalog price. This is fair and matches customer expectations. If product price increased, customer doesn't get extra; if price decreased, they don't lose money. Original invoice is immutable source of truth for refund amounts.

**Updated Functional Requirements:**

- **FR-031**: System MUST link return transactions to original sales via original_sale_id foreign key field, nullable for no-receipt returns
- **FR-032**: System MUST create single return transaction with multiple sale_lines for partial returns, not separate transactions per item
- **FR-033**: System MUST allow supervisor override for policy violations (return window, no-receipt limit) with override_reason and approved_by_user_id logging
- **FR-034**: System MUST create two linked transactions for exchanges via shared exchange_group_id field: one return transaction + one new sale transaction
- **FR-035**: System MUST refund original discounted price from sale_line snapshot, not current catalog price, ensuring customer refunded exactly what they paid

**Updated Key Entities:**

- **Return Sale**: Added fields: original_sale_id (FK, nullable), return_type (WITH_RECEIPT/NO_RECEIPT/EXCHANGE), exchange_group_id (UUID, nullable, links return+sale for exchanges)
- **Return Sale Line**: Added clarification: copies price snapshots (original_unit_price, original_discount, original_line_total) from original sale_line for accurate refund amounts
- **Return Policy Override**: Added fields: override_reason (text), approved_by_user_id (FK to users), policy_violated (enum: RETURN_WINDOW, NO_RECEIPT_LIMIT, etc.)

## References

This specification is based on authoritative documentation in the `.docs` directory per project constitution v1.1.0:

- **`.docs/05-workflows.md`** - Section 3 (Return workflow: invoice lookup, return transaction creation, stock movements, refund payments, audit entries)
- **`.docs/01-requirements.md`** - Section 1.1 (Returns/Refunds: return by receipt, no-receipt returns, exchange flow, partial returns, refund routing)
- **`.docs/03-data-model.md`** - Section 5.6 (Sales schema: sale_type RETURN, status REFUNDED, sale_payments for refunds)
- **`.docs/02-architecture.md`** - Section 4.4 (Sales module: return workflow as inverse of sale finalization)
