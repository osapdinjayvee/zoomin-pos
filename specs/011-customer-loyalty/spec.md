# Feature Specification: Customer Profiles & Loyalty

**Feature Branch**: `011-customer-loyalty`
**Created**: 2026-01-21
**Status**: Draft
**Input**: Customer Profiles & Loyalty: Customer master data, loyalty points earning/redemption, store credit, and purchase history tracking

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create Customer Profile at Checkout (Priority: P1)

A first-time customer makes a purchase and the cashier asks "Would you like to join our loyalty program?". The customer agrees and provides their name and mobile number. The cashier quickly adds the customer profile (name: "Maria Santos", mobile: "09171234567") during checkout, links the sale to the new customer, and the customer immediately earns loyalty points based on their purchase amount. The customer receives their receipt showing their new points balance.

**Why this priority**: Quick customer enrollment at point of sale drives loyalty program adoption without slowing down checkout. This is P1 because basic customer profile creation enables all other loyalty features.

**Independent Test**: Can be fully tested by creating a customer profile during a sale and verifying that the customer record is saved with name/mobile and linked to the sale. Delivers immediate value by enabling customer tracking.

**Acceptance Scenarios**:

1. **Given** a cashier is at checkout with a new customer, **When** they click "Add Customer" and enter name="Maria Santos", mobile="09171234567", **Then** the system creates a customer record, generates a unique customer_id, and links the current sale to that customer
2. **Given** a customer profile is created, **When** the sale is finalized, **Then** the customer earns loyalty points based on purchase amount (e.g., ₱1000 sale = 10 points at 1% rate)
3. **Given** a mobile number already exists in the database, **When** the cashier enters it, **Then** the system displays "Customer found: [Name]" and links the sale to the existing customer instead of creating a duplicate
4. **Given** a customer provides only partial information (name but no mobile), **When** the cashier saves the profile, **Then** the system allows creation with optional fields blank (mobile, email, address are optional)
5. **Given** the system is offline, **When** a cashier creates a customer profile, **Then** the operation succeeds using local database with zero network dependency

---

### User Story 2 - Loyalty Points Earning and Balance Tracking (Priority: P2)

A returning customer makes a ₱2,500 purchase. The cashier scans the customer's loyalty card or searches by mobile number (09171234567), links the sale to the customer profile, and the system automatically calculates loyalty points earned (₱2,500 × 1% = 25 points). The customer's points balance updates from 150 to 175 points. The receipt prints showing: "Thank you Maria! Points earned: +25. Total points: 175."

**Why this priority**: Automatic points earning is the core value proposition of loyalty programs - customers want to see their points grow with each purchase. Priority P2 because it builds on customer profiles (P1) but adds the loyalty calculation logic.

**Independent Test**: Can be tested by linking a customer to a sale and verifying that points are calculated correctly, balance is updated, and receipt shows points earned. Delivers loyalty program value to customers.

**Acceptance Scenarios**:

1. **Given** a customer "Maria Santos" has 150 points balance, **When** a cashier links her to a ₱2,500 sale, **Then** the system calculates points earned (₱2,500 × 1% = 25 points), updates balance to 175, and creates a loyalty_transaction record with type=EARN, points=+25
2. **Given** a loyalty program is configured with tiered rates (Bronze 1%, Silver 2%, Gold 3%), **When** a Silver tier customer makes a ₱1,000 purchase, **Then** they earn 20 points (₱1,000 × 2%)
3. **Given** a sale includes discounted items (original ₱500, discounted to ₱400), **When** points are calculated, **Then** the system uses the actual amount paid (₱400) not the original price
4. **Given** a customer's points balance updates, **When** the receipt prints, **Then** it shows: "Points earned: +[amount]. Total points: [balance]" in the footer
5. **Given** a return transaction is processed, **When** the original sale had earned points, **Then** the system deducts points (creates loyalty_transaction with type=DEDUCT, points=-[earned_amount]) to reverse the earning

---

### User Story 3 - Loyalty Points Redemption (Priority: P3)

A customer with 500 points wants to redeem them for a discount. The cashier builds a cart totaling ₱1,200, links the customer, and clicks "Redeem Points". The system shows "500 points = ₱500 discount". The cashier confirms redemption, the system applies a ₱500 cart discount, deducts 500 points (balance becomes 0), and the customer pays only ₱700. The receipt shows: "Points redeemed: -500. Discount: ₱500. Remaining points: 0."

**Why this priority**: Points redemption is the payoff for customers - they need to use their points for tangible rewards. Priority P3 because redemption can be deferred until earning is working (customers can accumulate points before redemption is enabled).

**Independent Test**: Can be tested by creating a customer with points balance, applying redemption during a sale, and verifying that points are deducted and discount is applied correctly. Delivers reward fulfillment to customers.

**Acceptance Scenarios**:

1. **Given** a customer has 500 points and the redemption rate is 1 point = ₱1, **When** the cashier redeems 500 points, **Then** the system applies a ₱500 cart discount, deducts 500 points (balance becomes 0), and creates a loyalty_transaction with type=REDEEM, points=-500
2. **Given** a customer has 300 points, **When** the cashier attempts to redeem 500 points, **Then** the system displays error "Insufficient points (available: 300, requested: 500)" and prevents redemption
3. **Given** a customer redeems points for a discount, **When** the sale is finalized, **Then** the discount is recorded as a cart-level discount with discount_type=LOYALTY_REDEMPTION for reporting purposes
4. **Given** a sale with redeemed points is returned, **When** the return is processed, **Then** the system restores the redeemed points (creates loyalty_transaction with type=REFUND, points=+[redeemed_amount])
5. **Given** a store has minimum redemption threshold (e.g., minimum 100 points), **When** a customer attempts to redeem 50 points, **Then** the system prevents redemption with message "Minimum redemption is 100 points"

---

### User Story 4 - Store Credit Issuance and Payment (Priority: P4)

A customer returns a ₱800 item but prefers store credit instead of cash refund. The cashier processes the return, selects refund method "Store Credit", and the system creates a ₱800 store credit balance for the customer. Later, the customer makes a ₱1,200 purchase. The cashier links the customer, applies the ₱800 store credit as payment, and the customer pays the remaining ₱400 in cash. The receipt shows: "Store credit used: ₱800. Remaining credit: ₱0. Cash paid: ₱400."

**Why this priority**: Store credit is valuable for returns management and customer retention but is secondary to basic loyalty points. Priority P4 because it's an alternative reward mechanism that can be added after core points earning/redemption.

**Independent Test**: Can be tested by issuing store credit to a customer and then applying it as payment on a new sale. Delivers flexible refund options and encourages repeat purchases.

**Acceptance Scenarios**:

1. **Given** a customer receives ₱800 store credit from a return, **When** the cashier issues the credit, **Then** the system creates a store_credit_transaction with type=ISSUE, amount=+800, and updates customer's credit_balance to ₱800
2. **Given** a customer has ₱800 store credit and makes a ₱1,200 purchase, **When** the cashier applies store credit as payment, **Then** the system uses ₱800 from credit (balance becomes ₱0), creates a payment record with payment_method=STORE_CREDIT, amount=800, and customer pays remaining ₱400 via another method
3. **Given** a customer has ₱300 store credit and makes a ₱200 purchase, **When** store credit is applied, **Then** the system uses ₱200 from credit (balance becomes ₱100) and the sale is fully paid with no additional tender required
4. **Given** store credit is used as payment, **When** the receipt prints, **Then** it shows store credit as a payment line item and displays remaining credit balance
5. **Given** a store credit transaction is created, **When** the system logs it, **Then** an audit ledger entry is created with event_type=STORE_CREDIT_ISSUED or STORE_CREDIT_USED, customer_id, amount, and user_id

---

### User Story 5 - Customer Purchase History (Priority: P5)

A customer calls the store asking about their last 3 purchases. The manager searches for the customer by mobile number, opens their profile, and views the purchase history tab showing: a list of all sales with dates, invoice numbers, amounts, and items purchased. The manager can click any sale to view full details and reprint the receipt if needed.

**Why this priority**: Purchase history provides customer service value and enables personalized marketing but is not essential for basic transactions. Priority P5 because it's a reporting/analytics feature that can be added after core loyalty operations.

**Independent Test**: Can be tested by creating a customer with multiple linked sales and verifying that purchase history displays all transactions with accurate details. Delivers customer service and analytics capability.

**Acceptance Scenarios**:

1. **Given** a customer has made 5 purchases, **When** a manager views their purchase history, **Then** the system displays a list of all 5 sales sorted by date (most recent first) with columns: date, invoice number, total amount, payment method, cashier
2. **Given** a manager clicks on a sale in purchase history, **When** the detail view opens, **Then** it shows full sale information: items purchased, quantities, prices, discounts, loyalty points earned/redeemed, and "Reprint Receipt" button
3. **Given** a customer has both sales and returns in their history, **When** viewing purchase history, **Then** returns are clearly marked (e.g., "RETURN - Invoice #SI-2026-00123 - ₱-450.00") with negative amounts
4. **Given** a manager filters purchase history by date range, **When** they select "Last 30 days", **Then** the system displays only sales from the past 30 days
5. **Given** a manager exports customer purchase history, **When** they click "Export to CSV", **Then** the system generates a CSV file with all customer transactions including: date, invoice, items, amount, points earned, points redeemed

---

### Edge Cases

- **Duplicate Mobile Numbers**: What if two customers accidentally have the same mobile number? → System should prevent duplicate mobile numbers with unique constraint; if cashier attempts to add duplicate, system prompts to update existing customer or use different mobile
- **Points Expiry**: Should loyalty points expire after a certain period (e.g., 12 months)? → Out of scope for MVP; future feature could add expiry date to loyalty_transactions and scheduled job to expire old points
- **Negative Points Balance**: Can a customer have negative points (e.g., from excessive returns)? → System prevents points redemption if balance < redemption amount; returns can reduce balance to negative (flagged for manager review)
- **Store Credit Expiry**: Does store credit expire? → Out of scope for MVP; store credit does not expire (but future policy could add expiry rules)
- **Customer Merge**: If duplicate customers exist, can they be merged? → Out of scope for MVP; manual merge via database admin tools only; proper duplicate detection (P1) prevents this issue
- **Loyalty Tier Changes**: If a customer's tier changes (Bronze → Silver), when does the new tier rate apply? → New tier rate applies to next transaction after tier change; retroactive point recalculation out of scope
- **Anonymous Purchases**: Can customers opt out of loyalty program? → Yes, cashiers can process sales without linking to customer; loyalty features simply not applied
- **Customer Data Privacy**: How is customer data protected (GDPR/DPA compliance)? → Out of scope for MVP; future feature for consent management, data export, right to be forgotten

## Requirements *(mandatory)*

### Functional Requirements

**Customer Profile Management**
- **FR-001**: System MUST support customer profile creation with fields: name (required), mobile (unique, optional), email (optional), address (optional), birthdate (optional), TIN (optional for business customers)
- **FR-002**: System MUST prevent duplicate mobile numbers with unique constraint and display error "Mobile number already exists - link to existing customer?"
- **FR-003**: System MUST support quick customer lookup by: mobile number, name (partial match), customer_id
- **FR-004**: System MUST allow linking a customer to a sale at any point during checkout (before or after items scanned)
- **FR-005**: Users with `customers:manage` permission MUST be able to create, edit, and deactivate customer profiles

**Loyalty Points Earning**
- **FR-006**: System MUST calculate loyalty points earned based on configurable earn rate (default 1% of purchase amount = points)
- **FR-007**: System MUST support tiered loyalty levels (Bronze/Silver/Gold) with different earn rates per tier
- **FR-008**: System MUST create loyalty_transaction record with type=EARN, points (positive), reference_sale_id when points are earned
- **FR-009**: System MUST update customer points_balance atomically when loyalty transactions are created
- **FR-010**: System MUST display points earned on receipt: "Points earned: +[amount]. Total points: [balance]"
- **FR-011**: System MUST deduct points when sales are returned (create loyalty_transaction with type=DEDUCT, negative points)

**Loyalty Points Redemption**
- **FR-012**: System MUST allow customers to redeem points for cart discounts based on configurable redemption rate (default 1 point = ₱1)
- **FR-013**: System MUST validate sufficient points balance before allowing redemption (balance >= redemption amount)
- **FR-014**: System MUST create loyalty_transaction with type=REDEEM, negative points, reference_sale_id when redemption occurs
- **FR-015**: System MUST apply redemption as cart-level discount with discount_type=LOYALTY_REDEMPTION
- **FR-016**: System MUST restore redeemed points when sales with redemptions are returned (type=REFUND transaction)
- **FR-017**: System MUST enforce configurable minimum redemption threshold (e.g., minimum 100 points per redemption)

**Store Credit Management**
- **FR-018**: System MUST support issuing store credit to customers with amount and reason (e.g., "Refund for Invoice #SI-2026-00123")
- **FR-019**: System MUST create store_credit_transaction with type=ISSUE, positive amount when credit is issued
- **FR-020**: System MUST update customer credit_balance atomically when store credit transactions are created
- **FR-021**: System MUST allow applying store credit as payment method during checkout (payment_method=STORE_CREDIT)
- **FR-022**: System MUST validate sufficient credit balance before allowing usage (balance >= requested amount)
- **FR-023**: System MUST create store_credit_transaction with type=USE, negative amount when credit is applied as payment

**Purchase History**
- **FR-024**: System MUST track all sales linked to a customer in purchase history (sale_id, customer_id, date, amount, invoice_number)
- **FR-025**: System MUST display customer purchase history sorted by date (most recent first) with filters: date range, sale type (sale/return)
- **FR-026**: System MUST show loyalty points earned and redeemed per transaction in purchase history
- **FR-027**: System MUST support exporting customer purchase history to CSV

**Audit & Reporting**
- **FR-028**: System MUST log all customer profile changes (create, edit, deactivate) to audit ledger
- **FR-029**: System MUST log all store credit issuance and usage to audit ledger with user_id, amount, reason
- **FR-030**: System MUST generate loyalty program summary report showing: total customers, total points issued, total points redeemed, points liability (outstanding balance)

### Key Entities

- **Customer**: Represents a customer profile. Attributes: customer_id, store_id, name, mobile (unique), email, address, birthdate, TIN, loyalty_tier (BRONZE/SILVER/GOLD), points_balance, credit_balance, is_active, created_at, updated_at
- **Loyalty Transaction**: Tracks points earning/redemption. Attributes: transaction_id, customer_id, type (EARN/REDEEM/DEDUCT/REFUND), points (signed), reference_sale_id, created_at, notes
- **Store Credit Transaction**: Tracks store credit issuance/usage. Attributes: transaction_id, customer_id, type (ISSUE/USE), amount (signed), reference_sale_id, reason, created_by_user_id, created_at
- **Loyalty Program Configuration**: Store-level settings. Attributes: earn_rate_bronze, earn_rate_silver, earn_rate_gold, redemption_rate (points to currency), min_redemption_points, tier_upgrade_threshold (points or spend)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Customer profile creation completes in < 5 seconds during checkout (name + mobile entry)
- **SC-002**: Loyalty points calculation executes in < 100ms during sale finalization
- **SC-003**: 100% of points earned/redeemed are logged to loyalty_transaction table with reference_sale_id
- **SC-004**: Points balance accuracy: points_balance always equals SUM(loyalty_transactions.points) for the customer (verified via reconciliation)
- **SC-005**: Customer lookup by mobile number returns results in < 300ms for database with up to 50,000 customers
- **SC-006**: Store credit payment application completes in < 500ms during checkout
- **SC-007**: Purchase history view loads in < 2 seconds for customers with up to 100 transactions
- **SC-008**: Zero data loss for loyalty transactions during power failure (all operations use atomic database transactions)
- **SC-009**: Duplicate mobile number prevention: 100% of duplicate attempts are blocked with error message
- **SC-010**: Receipt printing shows correct points earned/redeemed and balances for 100% of transactions

## Out of Scope *(defer to future iterations)*

- **Points Expiry**: Automatic expiry of points after 12 months
- **Loyalty Tiers Auto-Upgrade**: Automatic tier promotion based on spend thresholds
- **Birthday Rewards**: Bonus points or discounts on customer birthdays
- **Referral Program**: Points for referring new customers
- **Customer Segmentation**: RFM analysis, customer groups for targeted marketing
- **Email/SMS Marketing**: Sending promotional messages to customers
- **Customer Mobile App**: Self-service loyalty app for customers
- **Points Transfer**: Transferring points between customers
- **Multi-Store Loyalty**: Unified loyalty across multiple store locations
- **Advanced Redemption Options**: Redeem points for specific products, not just discounts

## Dependencies

This feature depends on:
- **Sales Register (Feature #4)**: Sales must support customer linking
- **Payment Processing (Feature #5)**: Store credit as payment method
- **Returns & Refunds (Feature #9)**: Returns trigger points deduction and store credit issuance
- **Audit Ledger (Feature #2)**: Customer changes and store credit logged
- **User Authentication & Authorization (Feature #6)**: Permission checks for customer management
- **Database Transactions**: Points/credit balance updates must be atomic

## Assumptions

1. **Single Store Loyalty**: Loyalty program is scoped to single store; multi-store programs out of scope for MVP
2. **Manual Tier Assignment**: Loyalty tiers assigned manually by manager; automatic tier upgrades deferred
3. **Mobile Number as Identifier**: Mobile number is primary lookup field; customer cards/barcodes out of scope
4. **Points = Currency**: Simple 1:1 redemption rate (1 point = ₱1); complex redemption tiers deferred
5. **No Points Expiry**: Loyalty points do not expire in MVP; expiry rules deferred
6. **Store Credit Never Expires**: Store credit remains valid indefinitely
7. **Earning Based on Amount Paid**: Points calculated on final amount paid (after discounts, including tax)
8. **Returns Deduct Points**: Returns reverse points earned on original sale; no grace period
9. **Offline Operation**: All customer/loyalty operations function 100% offline using local SQLite
10. **No Customer Self-Service**: Customers cannot view/manage their loyalty accounts online; cashier-only access in MVP

## Compliance Notes

### Data Privacy (General)

- Customer data (name, mobile, email, address) should be protected per local data privacy laws
- Customer consent for data collection should be obtained at enrollment (out of scope for technical implementation in MVP, but business process should exist)
- Customers should have right to access and delete their data (manual process via manager in MVP)

### Audit Requirements (from `.docs/08-security-and-audit.md`)

- All customer profile changes must be logged to audit ledger for accountability
- Store credit issuance must be logged with user_id to prevent unauthorized credit creation
- Loyalty point adjustments (manual corrections) must be logged with reason and approver

## Clarifications

### Session 2026-01-21

**Q1: When calculating loyalty points earned, should the calculation base be on pre-tax subtotal, post-tax total, or final amount paid after discounts?**
→ A: Calculate points on FINAL AMOUNT PAID (after all discounts, including tax). Formula: points_earned = FLOOR(final_total / points_currency_divisor). Example: if divisor=10, ₱145 final total → 14 points. This rewards customer for actual money spent, not pre-discount amounts. Senior/PWD discounts reduce final amount, thus reduce points (fair). Cart-level discounts also reduce points. Line-level discounts reduce total before points calc. Points stored as integers (no fractional points).

**Q2: Should loyalty point expiry be based on fixed date (e.g., Dec 31 annually) or rolling expiry from earned date (e.g., 1 year from earn date)?**
→ A: Use rolling expiry from earned date (more flexible). Each loyalty_transaction record has: earned_at timestamp, expires_at = earned_at + configured_expiry_days (default 365 days). When redeeming points, system uses FIFO (oldest points redeemed first). Expired points auto-deduct via scheduled job (runs daily): CREATE adjustment transaction with type=EXPIRY for points where expires_at < NOW(). Customer sees "X points expiring soon" warning on receipt if expiry within 30 days.

**Q3: When customer returns a product from a sale where they earned loyalty points, should points be immediately deducted or only if point balance goes negative?**
→ A: Immediately deduct points (no grace period). Return transaction creates loyalty_transaction with type=RETURN_REVERSAL, points_delta=negative (deduct). If return causes point balance to go negative, allow it (balance can be negative temporarily). Customer must "repay" negative balance before redeeming points again. Display warning on next sale: "Customer balance: -50 points. Cannot redeem until positive." This prevents point abuse while allowing legitimate returns.

**Q4: Should loyalty tier upgrades happen automatically in real-time when spend threshold reached, or via batch process daily?**
→ A: Real-time automatic upgrade (instant gratification). After sale finalization, check if customer.lifetime_spend >= next_tier_threshold. If yes, update customer.loyalty_tier_id immediately and create audit entry. Tier downgrades (if implemented) run via scheduled batch process (monthly review). Example: Bronze→Silver at ₱10,000 lifetime spend happens instantly when crossing threshold. Tiers have: tier_id, tier_name, min_lifetime_spend, points_multiplier, benefits_description.

**Q5: When applying store credit to a sale, should partial credit use be allowed, or must full credit balance be applied?**
→ A: Allow partial credit use (flexible). Store credit works like payment tender. Cashier enters amount to apply (default=full balance, can adjust). Example: customer has ₱500 credit, sale total ₱300 → apply ₱300, remaining ₱200 stays in credit_balance. If sale total ₱800, customer can apply all ₱500 credit + pay ₱300 cash (split payment). Credit treated as payment_method=STORE_CREDIT in sale_payments table. Credit transactions have type=ISSUED, REDEEMED, ADJUSTED, EXPIRED.

**Updated Functional Requirements:**

- **FR-031**: System MUST calculate loyalty points on final amount paid (post-discount, post-tax), using formula: points = FLOOR(final_total / points_currency_divisor)
- **FR-032**: System MUST use rolling expiry for loyalty points, setting expires_at = earned_at + configured_expiry_days per transaction
- **FR-033**: System MUST immediately deduct points for returns via RETURN_REVERSAL transaction, allowing negative point balances temporarily
- **FR-034**: System MUST upgrade loyalty tiers in real-time when lifetime_spend crosses threshold, creating audit entry immediately
- **FR-035**: System MUST allow partial store credit redemption, treating credit as payment tender type with flexible amount entry

**Updated Key Entities:**

- **Loyalty Transaction**: Added fields: earned_at (timestamp), expires_at (timestamp), points_delta (int, can be negative), transaction_type (enum: EARN, REDEEM, RETURN_REVERSAL, MANUAL_ADJUST, EXPIRY)
- **Customer**: Added field: lifetime_spend DECIMAL(12,2) for tier qualification, updated in real-time with each completed sale
- **Loyalty Tier**: Added fields: min_lifetime_spend, points_multiplier, benefits_description for tier qualification rules
- **Store Credit Transaction**: Added clarification: type includes REDEEMED with amount_used field for partial redemption tracking

## References

This specification is based on authoritative documentation in the `.docs` directory per project constitution v1.1.0:

- **`.docs/01-requirements.md`** - Section 1.5 (Customers: profiles, loyalty points/tiers, store credit, purchase history)
- **`.docs/03-data-model.md`** - Section 3.8 (Customers schema - implied structure for customers, loyalty_transactions tables)
- **`.docs/02-architecture.md`** - Section 4.3 (Customers module: profiles, loyalty, store credit)
