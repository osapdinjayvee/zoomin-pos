# Feature Specification: Discount Management

**Feature Branch**: `012-discount-management`
**Created**: 2026-01-21
**Status**: Draft
**Input**: Discount Management: Line-item discounts, cart discounts, promotional rules, senior/PWD discounts, and supervisor approval workflows

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Line-Item Percentage Discount (Priority: P1)

A customer purchases a ₱500 item and asks for a 10% discount. The cashier selects the line item, presses F6 (Discount shortcut), enters "10%", and the system applies ₱50 discount (new line total: ₱450). The discount displays on the register screen and prints on the receipt showing: "Original: ₱500, Discount: -₱50 (10%), Total: ₱450".

**Why this priority**: Line-item discounts are the most common discount type - cashiers need this for price matching, damaged goods, and promotional items. This is P1 because basic discount capability is essential for competitive pricing.

**Independent Test**: Can be fully tested by adding a product to cart, applying a 10% discount, and verifying that the line total updates correctly and receipt shows discount. Delivers immediate pricing flexibility.

**Acceptance Scenarios**:

1. **Given** a cart has an item priced at ₱500, **When** cashier applies 10% line discount, **Then** system calculates ₱50 discount, updates line total to ₱450, and recalculates cart subtotal/tax/total
2. **Given** a line discount is applied, **When** receipt prints, **Then** it shows original price, discount amount/percentage, and final line total clearly
3. **Given** a cashier applies 50% discount (above 20% threshold), **When** they submit, **Then** system prompts for supervisor approval before applying
4. **Given** a discount is applied, **When** sale is finalized, **Then** system creates sale_discount record with type=LINE_ITEM, amount, percentage, line_id
5. **Given** a sale with discounts is returned, **When** return is processed, **Then** refund amount matches discounted price paid, not original price

---

### User Story 2 - Cart-Level Discount (Priority: P2)

A customer buys 5 items totaling ₱2,000 and the cashier offers a ₱200 cart discount for bulk purchase. The cashier presses F7 (Cart Discount), enters "₱200", and the system applies the discount to the entire cart. The new total becomes ₱1,800, and the receipt shows "Subtotal: ₱2,000, Cart Discount: -₱200, Total: ₱1,800".

**Why this priority**: Cart discounts enable volume pricing and promotional campaigns. Priority P2 because it builds on line discounts (P1) but applies to whole transaction.

**Independent Test**: Can be tested by building a multi-item cart and applying a cart discount, verifying that total updates and receipt displays correctly. Delivers bulk pricing capability.

**Acceptance Scenarios**:

1. **Given** a cart totals ₱2,000, **When** cashier applies ₱200 cart discount, **Then** system updates cart total to ₱1,800 and recalculates tax on discounted amount
2. **Given** a cart has both line and cart discounts, **When** totals are calculated, **Then** line discounts apply first, then cart discount applies to subtotal after line discounts
3. **Given** cart discount is applied, **When** receipt prints, **Then** it shows itemized list, subtotal, cart discount line, and final total
4. **Given** a cart discount exceeds threshold (e.g., > ₱500), **When** cashier submits, **Then** system requires supervisor approval
5. **Given** a cart discount is percentage-based (15%), **When** applied to ₱2,000 cart, **Then** system calculates ₱300 discount and updates total to ₱1,700

---

### User Story 3 - Senior Citizen / PWD Discount (Priority: P3)

A senior citizen customer (60+ years old) makes a ₱1,200 purchase. The cashier presses F8 (Senior Discount), system prompts for senior ID number verification, cashier enters the ID, and system applies 20% discount per Philippine law. The receipt prints showing "SENIOR CITIZEN DISCOUNT - 20%" and the discounted total.

**Why this priority**: Senior/PWD discounts are legally mandated in Philippines but require special handling (ID verification, separate reporting). Priority P3 because it's compliance-driven but applies to subset of transactions.

**Independent Test**: Can be tested by applying senior discount to a cart and verifying 20% discount is applied correctly with ID tracking. Delivers legal compliance.

**Acceptance Scenarios**:

1. **Given** a senior citizen makes a ₱1,200 purchase, **When** cashier applies senior discount and enters ID "SC-1234567", **Then** system applies 20% discount (₱240), records senior_id, and marks discount as type=SENIOR_CITIZEN
2. **Given** senior discount is applied, **When** receipt prints, **Then** it displays "SENIOR CITIZEN DISCOUNT - ID: SC-1234567 - 20% - ₱240" for compliance documentation
3. **Given** a customer claims both senior and PWD status, **When** cashier applies discounts, **Then** system prevents stacking (only one discount type allowed per transaction)
4. **Given** senior discount is applied, **When** reporting runs, **Then** senior sales are segregated for BIR VAT exemption reporting (senior discount amount is VAT-exempt)
5. **Given** a sale with senior discount is voided, **When** void occurs, **Then** system logs both the sale and discount details for audit

---

### User Story 4 - Promotional Discount Rules (Priority: P4)

Store manager configures a promo: "Buy 2, Get 1 Free on Product X". When a cashier scans 3 units of Product X, the system automatically detects the promotion, applies a 100% discount to the 3rd unit, and displays "PROMO APPLIED: Buy 2 Get 1 Free" on screen and receipt.

**Why this priority**: Automated promotional rules reduce cashier effort and ensure consistent application. Priority P4 because manual discounts (P1-P2) can handle promotions initially before automation.

**Independent Test**: Can be tested by configuring a simple promo rule and scanning qualifying products to trigger auto-discount. Delivers marketing automation.

**Acceptance Scenarios**:

1. **Given** a promo "Buy 2 Get 1 Free on Product X" is active, **When** cashier scans 3 units of Product X, **Then** system automatically applies 100% discount to the lowest-priced unit
2. **Given** multiple promo rules exist, **When** a cart qualifies for multiple promos, **Then** system applies the best discount for customer (highest savings)
3. **Given** a promo has date restrictions (Jan 1-31), **When** cashier processes sale on Feb 1, **Then** promo does not apply
4. **Given** auto-promo is applied, **When** receipt prints, **Then** it shows promo name and discount: "PROMO: Buy 2 Get 1 Free - ₱500 savings"
5. **Given** a promo requires minimum spend (₱1000), **When** cart total is ₱900, **Then** promo does not apply until customer adds more items

---

### User Story 5 - Supervisor Approval for Large Discounts (Priority: P5)

A cashier attempts to apply a 60% discount to a ₱5,000 item (exceeding 20% threshold). The system displays "Discount requires supervisor approval" with PIN entry prompt. The supervisor enters PIN, confirms reason "Price match - competitor offer", and the discount is applied. Both cashier and supervisor IDs are logged to audit ledger.

**Why this priority**: Supervisor approval prevents fraud and unauthorized price reductions. Priority P5 because it's a control mechanism that can be added after basic discounts work.

**Independent Test**: Can be tested by attempting large discount without approval (should block), then with supervisor PIN (should succeed), verifying audit log captures both users. Delivers fraud prevention.

**Acceptance Scenarios**:

1. **Given** discount threshold is 20% and cashier applies 60% discount, **When** they submit, **Then** system prompts for supervisor PIN with reason field
2. **Given** supervisor enters PIN and reason "Price match", **When** approved, **Then** discount is applied and audit log records: cashier_user_id, supervisor_user_id, discount amount, reason
3. **Given** supervisor PIN is incorrect, **When** entered, **Then** system displays "Invalid PIN - approval denied" and discount is not applied
4. **Given** supervisor approval times out (60 sec), **When** no PIN entered, **Then** system cancels discount request and returns to cart screen
5. **Given** configurable thresholds exist (line discount 20%, cart discount ₱500, senior exempt), **When** discount exceeds threshold, **Then** appropriate approval workflow triggers

---

### Edge Cases

- **Discount Stacking**: Can line and cart discounts be combined? → Yes, line discounts apply first, then cart discount on subtotal
- **Negative Line Total**: Can discount exceed line price (100%+ discount)? → System prevents discounts > 100% with validation error
- **Senior + Promo**: Can senior citizen also get promotional discounts? → Implementation choice; default: senior takes precedence (higher savings for customer)
- **Discount on Already Discounted Price**: If product has sale price, does line discount apply to sale price or original? → Applies to current price in cart (sale price if active)
- **Return with Discount**: What price is refunded on return? → Refund matches amount paid (discounted price), not original
- **Discount Editing**: Can cashier modify discount after applying? → Yes, can remove/edit discount before sale finalization
- **Loyalty + Manual Discount**: Can loyalty points redemption and manual discount combine? → Yes, both can apply (treated as separate discounts)

## Requirements *(mandatory)*

### Functional Requirements

**Line-Item Discounts**
- **FR-001**: System MUST support line-item discounts as percentage (e.g., 10%) or fixed amount (e.g., ₱50)
- **FR-002**: System MUST recalculate line total, subtotal, tax, and cart total when discount is applied
- **FR-003**: System MUST prevent discounts > 100% of line price
- **FR-004**: System MUST display original price, discount, and final price on receipt
- **FR-005**: System MUST create sale_discount record with type=LINE_ITEM, line_id, amount, percentage, reason

**Cart-Level Discounts**
- **FR-006**: System MUST support cart discounts as percentage or fixed amount
- **FR-007**: System MUST apply cart discounts to subtotal after line-item discounts
- **FR-008**: System MUST recalculate tax on discounted subtotal amount
- **FR-009**: System MUST display cart discount as separate line on receipt

**Senior/PWD Discounts**
- **FR-010**: System MUST support senior citizen discount (20%) with ID verification
- **FR-011**: System MUST support PWD discount (20%) with ID verification
- **FR-012**: System MUST prevent stacking of senior and PWD discounts (one per transaction)
- **FR-013**: System MUST record senior/PWD ID number in sale_discount record
- **FR-014**: System MUST mark senior/PWD discount amounts as VAT-exempt for BIR reporting

**Promotional Rules (Optional)**
- **FR-015**: System MUST support configurable promotional rules: Buy X Get Y Free, Minimum Spend Discount, Product Combo Discount
- **FR-016**: System MUST automatically detect qualifying transactions and apply promo discounts
- **FR-017**: System MUST allow single best promo per transaction (prevent promo stacking unless configured)
- **FR-018**: System MUST validate promo date ranges and eligibility criteria

**Supervisor Approval**
- **FR-019**: System MUST require supervisor approval for discounts exceeding configurable thresholds (default: line 20%, cart ₱500)
- **FR-020**: System MUST prompt for supervisor PIN and reason when approval required
- **FR-021**: System MUST log both cashier and supervisor user IDs to audit ledger for approved discounts
- **FR-022**: System MUST timeout approval requests after 60 seconds with auto-cancel

**Reporting & Audit**
- **FR-023**: System MUST generate discount summary report: total discounts by type, by cashier, by reason
- **FR-024**: System MUST segregate senior/PWD discounts for BIR VAT exemption reporting
- **FR-025**: System MUST log all manual discounts to audit ledger with user_id, amount, reason

### Key Entities

- **Sale Discount**: Tracks applied discounts. Attributes: discount_id, sale_id, line_id (optional), type (LINE_ITEM/CART/SENIOR/PWD/PROMO/LOYALTY), amount, percentage, reason, senior_id, cashier_user_id, approved_by_user_id, created_at
- **Promotional Rule**: Configured promo. Attributes: promo_id, name, type (BUY_X_GET_Y/MIN_SPEND/COMBO), conditions (min_qty, required_products), discount_type, discount_value, start_date, end_date, is_active
- **Discount Configuration**: Store-level settings. Attributes: line_discount_threshold_pct, cart_discount_threshold_amount, require_reason_for_manual_discount, allow_discount_stacking

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Discount application completes in < 200ms (line or cart discount)
- **SC-002**: 100% of discounts are logged to sale_discounts table with type, amount, user_id
- **SC-003**: Receipt displays all discounts clearly with amounts and percentages for 100% of transactions
- **SC-004**: Supervisor approval workflow completes in < 10 seconds (cashier request to supervisor PIN to approval logged)
- **SC-005**: Senior/PWD discount reporting segregates 100% of VAT-exempt amounts for BIR compliance
- **SC-006**: Promotional rules auto-apply correctly for 95% of qualifying transactions (verified via test scenarios)
- **SC-007**: Discount stacking rules prevent invalid combinations (senior + PWD, > 100% discount) with 100% accuracy
- **SC-008**: Zero unauthorized large discounts (all discounts > threshold have supervisor approval logged)
- **SC-009**: Discount summary report loads in < 2 seconds for queries spanning 30 days
- **SC-010**: Return refund amounts match discounted prices paid for 100% of transactions

## Out of Scope *(defer to future iterations)*

- **Customer-Specific Discounts**: Automatic discounts based on customer tier (handled by loyalty redemption in Feature #11)
- **Dynamic Pricing**: Time-based or demand-based price adjustments
- **Coupon Codes**: Entering alphanumeric coupon codes for discounts
- **Bundle Pricing**: Fixed price for product bundles (different from Buy X Get Y)
- **Volume Tier Pricing**: Automatic discounts for bulk quantities (e.g., 10+ units = 5% off)
- **Employee Discounts**: Special discount rates for staff purchases
- **Advanced Promo Engine**: Complex rules with multiple conditions, exclusions, priorities

## Dependencies

This feature depends on:
- **Sales Register (Feature #4)**: Discounts applied to cart lines and totals
- **User Authentication & Authorization (Feature #6)**: Supervisor approval requires PIN authentication
- **Audit Ledger (Feature #2)**: All discounts logged for accountability
- **BIR Invoice Management (Feature #1)**: Senior/PWD VAT exemption impacts invoice generation
- **Customer Loyalty (Feature #11)**: Loyalty redemption is separate discount type

## Assumptions

1. **Manual Discounts Primary**: Most discounts applied manually by cashiers; automated promo rules secondary
2. **Single Senior/PWD Discount**: Customer cannot claim both senior and PWD status on same transaction
3. **Discount Before Tax**: Discounts apply to pre-tax amounts; tax calculated on discounted subtotal
4. **No Retroactive Discounts**: Discounts applied during cart building only; cannot discount finalized sales (use return/resale instead)
5. **Threshold-Based Approval**: Supervisor approval triggered by amount/percentage thresholds, not product categories
6. **Promo Rules Simple**: MVP supports basic promo types (Buy X Get Y, Min Spend); complex rules deferred
7. **No Discount Limits Per Day**: System does not enforce daily discount budgets or limits per cashier
8. **Offline Operation**: All discount operations function 100% offline using local SQLite
9. **Senior ID Manual Entry**: Cashier manually enters senior/PWD ID; barcode scanning of ID out of scope
10. **Discount Reporting Daily**: Discount summary reports run daily; real-time discount monitoring out of scope

## Compliance Notes

### BIR Requirements (Senior/PWD VAT Exemption)

- Senior citizen and PWD discounts must be tracked separately for BIR VAT exemption reporting
- Senior/PWD discount amounts are considered VAT-exempt sales under Philippine law
- Invoice receipts must clearly show senior/PWD discount with ID number for audit compliance

### Audit Requirements (from `.docs/08-security-and-audit.md`)

- All manual discounts must be logged to audit ledger to detect fraud or excessive discounting
- Supervisor approvals for large discounts must log both cashier and approver user IDs
- Discount reports must be available for management review to identify patterns or abuse

## Clarifications

### Session 2026-01-21

**Q1: When multiple discount types are applied to the same sale (line discount + promo + senior citizen), what is the exact precedence/stacking order?**
→ A: Discounts apply in sequence (multiplicative stacking, not additive). Order: 1) Line-level discounts first (reduce line_total). 2) Automatic promo discounts (applied to eligible lines after line discounts). 3) Senior/PWD cart-level discount (applies to subtotal after steps 1-2, 20% of eligible items only). 4) Manual cart-level discount last (applies to remaining subtotal). Formula: final_total = ((price - line_discount) - promo_discount) * 0.8 (if senior) - cart_discount. This prevents over-discounting while maintaining fairness.

**Q2: For senior citizen and PWD discounts, should the 20% apply to the entire cart total or only to specific VAT-exempt item categories?**
→ A: Apply 20% to ALL items in cart (not category-restricted in MVP). Philippine senior/PWD law grants 20% discount on all retail purchases (with some exclusions like alcohol/tobacco, but POS doesn't enforce category restrictions automatically). Cashier responsible for manual adjustment if prohibited items present. Invoice shows: senior_discount_amount, senior_id_number, VAT-exempt portion. Phase 2 may add category exclusions if required by specific store policy.

**Q3: When a promotion rule "Buy 2 Get 1 Free" is triggered, should the system automatically add the free item to the cart or just apply discount to cheapest item?**
→ A: Apply discount to cheapest item (simplest approach). For "Buy 2 Get 1 Free", when 3 items detected, apply 100% discount to line with lowest unit_price. No automatic item addition. Discount reason code= "PROMO_BUY2GET1". Cashier manually adds 3rd item first. Alternative "Buy X Get Discount" applies % discount instead of free item. Full automation (auto-add free items) requires complex cart manipulation and is Phase 2 enhancement.

**Q4: Should discount approval thresholds be configured per discount type (line vs cart vs promo) or a single threshold for all manual discounts?**
→ A: Configure per discount type for flexibility. Settings table has: line_discount_threshold_percent (default 20%), line_discount_threshold_amount (default ₱500), cart_discount_threshold_percent (default 15%), cart_discount_threshold_amount (default ₱1000). Supervisor approval required if EITHER percentage OR amount threshold exceeded. Promos and senior/PWD discounts never require approval (automatic). This balances fraud prevention with operational flexibility.

**Q5: When a discount causes a line total or cart total to become zero or negative, should the system allow it with supervisor approval or block entirely?**
→ A: Allow zero, block negative (same as cart validation). Discount can reduce line_total to ₱0.00 (100% discount = free item, with supervisor approval). System blocks discount that would make total negative, showing error: "Discount cannot exceed line price. Maximum: ₱[line_total]". This enables promotional giveaways while preventing accounting errors. Zero-dollar items still appear on invoice for audit trail.

**Updated Functional Requirements:**

- **FR-031**: System MUST apply discounts in sequence: line discounts → promo discounts → senior/PWD discount (20% of subtotal) → manual cart discount, using multiplicative stacking
- **FR-032**: System MUST apply senior citizen and PWD 20% discount to entire cart total, recording senior_id_number and marking as VAT-exempt
- **FR-033**: System MUST handle "Buy X Get Y" promos by applying discount to cheapest item, not automatically adding free items to cart
- **FR-034**: System MUST configure supervisor approval thresholds per discount type: line_discount_threshold_percent, line_discount_threshold_amount, cart_discount_threshold_percent, cart_discount_threshold_amount
- **FR-035**: System MUST allow discounts reducing line_total to ₱0.00 (with approval) but block negative totals entirely

**Updated Key Entities:**

- **Sale Discount**: Added field: discount_sequence_order (int) indicating application order; discount_stack_type (enum: LINE, PROMO, SENIOR_PWD, MANUAL_CART)
- **Discount Rules (Promo)**: Added clarification: Buy X Get Y promos apply discount_percent to cheapest qualifying item, not auto-add items
- **Store Settings**: Added fields: line_discount_threshold_percent, line_discount_threshold_amount, cart_discount_threshold_percent, cart_discount_threshold_amount

## References

This specification is based on authoritative documentation in the `.docs` directory per project constitution v1.1.0:

- **`.docs/05-workflows.md`** - Section 4 (Discounts and overrides: line discount, cart discount, promo discount, approval workflow)
- **`.docs/01-requirements.md`** - Section 1.1 (Sales Register: discount capabilities implied in checkout workflow)
- **`.docs/03-data-model.md`** - Section 5.6 (Sales schema: sale_discounts table implied)
