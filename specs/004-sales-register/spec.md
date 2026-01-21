# Feature Specification: Sales Register

**Feature Branch**: `004-sales-register`
**Created**: 2026-01-20
**Status**: Draft
**Input**: User description: "Sales Register - Core cashier interface for scanning products, building carts, applying discounts, handling holds/recalls, and preparing transactions for payment"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Scan Products and Build Cart with Real-Time Totals (Priority: P1)

When a cashier starts a new sale, they must be able to quickly add products to the cart by scanning barcodes, manually entering SKUs, or searching by product name. Each product added should immediately appear in the cart with quantity, price, and line total. The system must display running totals (subtotal, tax, and grand total) that update instantly after each item is added or quantity changed. This is the fundamental checkout workflow that must work for every single sale.

**Why this priority**: Without the ability to scan products and see totals, the POS cannot process any sales. This is the absolute core functionality that every other feature depends on. It must work perfectly from day one.

**Independent Test**: Can be fully tested by starting a new sale, scanning 3 different products (or manually entering SKUs), verifying each appears in cart with correct price from catalog, editing quantity of one item, and confirming totals recalculate correctly (subtotal, 12% VAT tax, grand total). Delivers immediate checkout capability.

**Acceptance Scenarios**:

1. **Given** cashier starts new sale and product "Coca-Cola 500ml" (barcode 8888888888888, price ₱45) exists, **When** cashier scans barcode 8888888888888, **Then** product appears in cart with qty=1, unit_price=₱45, line_total=₱45, and totals show subtotal=₱40.18, tax=₱4.82 (12% VAT), total=₱45
2. **Given** cart has "Coca-Cola 500ml" qty=1, **When** cashier scans same barcode again, **Then** quantity increases to 2, line_total updates to ₱90, totals recalculate to subtotal=₱80.36, tax=₱9.64, total=₱90
3. **Given** cart has 2 items, **When** cashier manually edits quantity of first item from 2 to 5, **Then** line total updates to ₱225 (5 × ₱45), totals recalculate instantly showing new subtotal=₱200.89, tax=₱24.11, total=₱225
4. **Given** barcode "INVALID123" doesn't exist in catalog, **When** cashier scans it, **Then** system displays error "Barcode not found: INVALID123. Try manual search or ask for help" and does not add item to cart

---

### User Story 2 - Remove Items and Edit Quantities in Cart (Priority: P2)

Cashiers must be able to correct mistakes by removing items from the cart or adjusting quantities. Common scenarios include customer changes their mind, cashier scans wrong product, or quantity needs adjustment. Each change must immediately update the cart display and recalculate totals. This ensures accurate transactions and prevents billing errors.

**Why this priority**: While adding products (P1) is most critical, the ability to correct mistakes (P2) is essential for operational accuracy and customer satisfaction. Without this, every error would require voiding the entire sale and starting over.

**Independent Test**: Can be fully tested by adding 5 products to cart, removing one product entirely, changing quantity of another product from 2 to 1, and verifying cart updates correctly with recalculated totals. Delivers error correction capability.

**Acceptance Scenarios**:

1. **Given** cart has 3 items (₱45, ₱100, ₱75 totaling ₱220), **When** cashier removes middle item (₱100), **Then** cart shows 2 remaining items, totals recalculate to subtotal=₱107.14, tax=₱12.86, total=₱120
2. **Given** cart has "T-Shirt" qty=3 at ₱299 each (line total ₱897), **When** cashier changes quantity to 1, **Then** line total updates to ₱299, totals recalculate showing new total
3. **Given** cart has 5 items, **When** cashier presses remove button on last item and confirms, **Then** item is removed from cart, remaining 4 items stay intact, totals recalculate
4. **Given** cart has only 1 item, **When** cashier removes it, **Then** cart becomes empty, totals show ₱0.00, system displays "Cart is empty. Scan or search for products to begin sale"

---

### User Story 3 - Apply Discounts to Line Items or Entire Cart (Priority: P3)

Cashiers with appropriate permissions must be able to apply discounts to individual line items (e.g., 10% off one product) or to the entire cart (e.g., senior citizen discount). Discounts can be percentage-based or fixed amount. If discount exceeds a configurable threshold (e.g., 20% or ₱500), supervisor approval via PIN entry is required. All discounts must be recorded in the audit trail with reason codes and approver information.

**Why this priority**: Discounts are common in retail (promotions, loyalty, price adjustments) but are not required for basic sales. While important for operations, the store can function temporarily without discount capability. This follows core cart management (P1, P2).

**Independent Test**: Can be fully tested by adding products to cart, applying 10% discount to one line (verify price adjusts), applying ₱100 cart discount (verify total adjusts), attempting 50% discount that requires supervisor PIN, and verifying audit log captures discount events. Delivers promotional pricing capability.

**Acceptance Scenarios**:

1. **Given** cart has "T-Shirt" at ₱299, **When** cashier applies 10% line discount, **Then** line shows original price ₱299, discount -₱29.90, final line total ₱269.10, totals recalculate with discount reflected
2. **Given** cart total is ₱1,000, **When** cashier applies ₱100 cart discount, **Then** discount line appears showing -₱100, totals show subtotal=₱892.86, tax=₱107.14, discount=₱100, grand total=₱900
3. **Given** cashier attempts 50% discount (exceeds 20% threshold), **When** discount is entered, **Then** system prompts for supervisor PIN, cashier enters supervisor PIN, supervisor approves with reason "Manager special", discount is applied, audit log records: cashier_id, supervisor_id, discount_amount, reason="Manager special"
4. **Given** cart has 3 items with line discounts already applied, **When** cashier applies cart-level discount, **Then** both line discounts and cart discount stack correctly, final total reflects all discounts

---

### User Story 4 - Hold/Suspend and Recall Sales for Later Completion (Priority: P4)

Cashiers must be able to suspend an in-progress sale (putting it "on hold") when interrupted by phone calls, customer requests help finding products, or multiple customers are in queue. Held sales are temporarily saved with optional notes (customer name, queue number). Later, any cashier can recall held sales to complete them. This improves workflow flexibility and prevents lost sales during busy periods.

**Why this priority**: Hold/recall is operationally valuable for managing multiple customers and interruptions, but stores can function without it by asking customers to wait. This is a workflow enhancement that follows core cart operations (P1-P3).

**Independent Test**: Can be fully tested by building a cart with 5 items totaling ₱500, pressing Hold button, adding note "Customer #3 - John", starting new sale with different products, then recalling held sale by note/number, and verifying original cart is restored with all items intact. Delivers queue management capability.

**Acceptance Scenarios**:

1. **Given** cashier has active cart with 5 items totaling ₱500, **When** cashier presses Hold (F8 or button), enters note "Customer #3", **Then** cart is saved as held sale, cashier screen resets to empty new sale, held sale appears in "Held Sales" list with note, timestamp, and total
2. **Given** 3 sales are on hold, **When** cashier opens Held Sales list, **Then** system displays all held sales showing: hold time, customer note, item count, total amount, sorted by oldest first
3. **Given** held sale exists from 10 minutes ago, **When** cashier recalls it, **Then** cart is restored with original items, quantities, prices, and any discounts applied before hold, cashier can continue editing or proceed to payment
4. **Given** held sale is recalled and completed as payment, **When** payment finalizes, **Then** held sale is removed from hold list, invoice is generated normally, audit log shows sale was held and recalled with timestamps

---

### User Story 5 - Void Pre-Payment Transactions with Supervisor Approval (Priority: P5)

Cashiers must be able to cancel (void) a sale before payment when customer decides not to purchase, items are unavailable, or transaction needs to restart. Voiding requires supervisor approval if cart value exceeds threshold (e.g., ₱1,000) or if store policy always requires approval. Voided sales are marked VOIDED status but never deleted, creating audit trail. No inventory movements occur since items weren't sold.

**Why this priority**: Voids are needed for error correction and customer service but happen less frequently than normal sales. Stores can temporarily handle voids manually if needed. This is an operational safety net that follows core sales workflows.

**Independent Test**: Can be fully tested by building cart with ₱1,500 total, pressing Void button, entering supervisor PIN when prompted, selecting void reason "Customer canceled", and verifying cart is cleared, sale record marked VOIDED in database, and audit log captures void event with reason and approver. Delivers transaction cancellation capability.

**Acceptance Scenarios**:

1. **Given** cart has ₱800 worth of items (below ₱1,000 threshold), **When** cashier presses Void, **Then** system prompts for reason (dropdown: customer canceled, pricing error, system error, other), cashier selects reason, cart is voided without supervisor PIN, sale status=VOIDED, audit log records SALE_VOIDED event
2. **Given** cart has ₱1,500 (exceeds threshold), **When** cashier attempts void, **Then** system requires supervisor PIN, cashier enters supervisor PIN, system prompts for reason, after approval cart is cleared, sale marked VOIDED, audit log shows cashier_id, supervisor_id, reason, void_timestamp
3. **Given** cashier voids sale, **When** viewing transaction history, **Then** voided sale appears with VOIDED status, original items/totals visible (greyed out), timestamp, who voided, and reason displayed
4. **Given** no items are in cart (empty), **When** cashier presses Void, **Then** system displays "No active sale to void" and does not create void record

---

### Edge Cases

- What happens when a product's price changes in the catalog while it's already in an active cart?
  - Cart retains the price that was active when the product was added. Price changes only affect new items added after the change. This prevents mid-checkout price surprises for customers.

- How does the system handle scanning the same barcode 50+ times rapidly (e.g., customer buying bulk)?
  - System handles rapid scans by incrementing quantity on each scan. If scan rate exceeds reasonable threshold (e.g., 10 scans per second), system may prompt cashier to manually enter quantity instead to prevent accidental over-scanning.

- What happens when network/database failure occurs while building a cart (before payment)?
  - Cart data is held in memory until payment. If system crashes, in-progress carts are lost (acceptable since no financial transaction occurred). After restart, cashier starts fresh sale. Hold/suspend feature provides protection against this if used proactively.

- How does the system handle cashier searching for product by name when multiple similar products exist (e.g., "coke")?
  - Search returns ranked results (exact matches first, then partial matches). Cashier selects correct product from list. System may display product image thumbnail (if available) and SKU to aid identification.

- What happens when a held sale has been suspended for hours and products or prices have changed?
  - Recalled held sales use original prices from when hold occurred (snapshot). If product was deactivated, held sale can still complete with warning message. If major catalog changes occurred, supervisor may need to review and approve recalled sale.

- How does the system prevent two cashiers from accidentally recalling and completing the same held sale simultaneously (race condition)?
  - When held sale is recalled, system marks it as "in progress" by specific cashier/device. If another cashier attempts to recall same sale, system displays: "Sale currently being processed by [Cashier Name] at [Terminal]. Cannot recall."

- What happens when attempting to add out-of-stock products to cart (if inventory tracking enabled)?
  - System behavior is configurable: WARN (allow sale but show warning badge), BLOCK (prevent adding to cart with error message), or IGNORE (allow sale, let inventory go negative). Default recommended is WARN for better customer experience while alerting cashier.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow cashiers to start a new sale, creating a draft sale record with status=DRAFT, cashier_user_id, device_id, and timestamp
- **FR-002**: System MUST provide product search functionality accepting: barcode scan, SKU manual entry, or product name fuzzy search
- **FR-003**: System MUST add products to cart within 100ms of barcode scan or search selection, ensuring instant feedback
- **FR-004**: System MUST display each cart line showing: product name, SKU, quantity, unit price, line-level discount (if any), line total
- **FR-005**: System MUST calculate and display running totals: subtotal (sum of line totals), discount total, tax total, grand total
- **FR-006**: System MUST recalculate all totals instantly (< 50ms) whenever cart contents change (add, remove, edit quantity, apply discount)
- **FR-007**: System MUST compute tax amount for each line using product's tax_class_rate and tax-inclusive pricing logic: tax = (price / (1 + rate)) * rate
- **FR-008**: System MUST allow cashiers to edit line quantity by clicking quantity field and typing new number, with validation: qty > 0
- **FR-009**: System MUST allow cashiers to remove individual lines from cart with confirmation prompt: "Remove [Product Name]?"
- **FR-010**: System MUST increment quantity automatically when same product/barcode is scanned multiple times
- **FR-011**: System MUST allow cashiers with "APPLY_DISCOUNT" permission to apply line-level discounts (percentage or fixed amount)
- **FR-012**: System MUST allow cashiers with "APPLY_DISCOUNT" permission to apply cart-level discounts affecting entire transaction
- **FR-013**: System MUST require supervisor approval (PIN entry) when discount exceeds configured threshold (percentage or amount)
- **FR-014**: System MUST prompt for discount reason code when applying discounts, with predefined reasons: Promotion, Loyalty, Manager Special, Price Match, Damaged Item, Other
- **FR-015**: System MUST record all discount events in audit log with: discount_amount, discount_type (LINE/CART), reason, approver_user_id (if required), cashier_user_id
- **FR-016**: System MUST provide Hold/Suspend function accessible via F8 hotkey or button, prompting for optional note (customer name/queue number)
- **FR-017**: System MUST save held sales with: all cart contents, totals, cashier_id, device_id, hold_timestamp, customer_note, status=HELD
- **FR-018**: System MUST provide Recall function showing list of all held sales with: hold_time, customer_note, item_count, total_amount, sorted oldest first
- **FR-019**: System MUST restore held sale's complete cart (items, quantities, prices, discounts) when recalled, allowing cashier to continue editing
- **FR-020**: System MUST remove held sale from hold list once payment is completed or sale is voided
- **FR-021**: System MUST provide Void function requiring supervisor approval when cart value exceeds configured threshold or if policy=always_require_approval
- **FR-022**: System MUST prompt for void reason when voiding: Customer Canceled, Pricing Error, System Error, Out of Stock, Other (free text)
- **FR-023**: System MUST mark voided sales with status=VOIDED, preserving original sale data (items, totals, timestamps) for audit purposes
- **FR-024**: System MUST record void events in audit log with: SALE_VOIDED event type, void_reason, approver_user_id (if required), cashier_user_id, original_sale_amount
- **FR-025**: System MUST prevent voiding after payment is completed (post-payment requires refund workflow, not void)
- **FR-026**: System MUST maintain keyboard focus in product search/scan input field by default, automatically refocusing after item added
- **FR-027**: System MUST display clear error messages for: barcode not found, product inactive, insufficient permissions, invalid quantity

### Key Entities

- **Sale (Draft)**: Represents an in-progress transaction at the register. Key attributes: sale_id (UUID), store_id, device_id, cashier_user_id, status (DRAFT, HELD, VOIDED, PAID), subtotal, discount_total, tax_total, total, customer_note (for held sales), opened_at, updated_at. Status=DRAFT while being built, changes to PAID when finalized or VOIDED if canceled. Relationship: one-to-many with Sale Lines.

- **Sale Line**: Represents a single product in the cart. Key attributes: sale_line_id (UUID), sale_id (foreign key), product_id, product_name_snapshot (preserves name at sale time), SKU_snapshot, quantity, unit_price_snapshot, discount_amount (line-level), tax_amount, line_total, tax_class_id, created_at. Snapshots preserve product data as it was during sale, protecting against catalog changes. Immutable after sale is paid.

- **Cart (UI State)**: Transient in-memory representation of active sale for UI rendering. Not a separate database entity but derived from Sale + Sale Lines. Contains: list of lines, computed totals, UI state (selected line, edit mode, etc.). Persisted to database only when Hold is pressed or Payment initiates.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Cashiers can scan and add products to cart with < 100ms response time, enabling checkout speed of 30+ items per minute
- **SC-002**: Totals recalculate within 50ms of any cart change, providing instant feedback with no perceptible lag
- **SC-003**: 100% of scanned barcodes correctly identify products and add them to cart on first scan (zero barcode lookup failures for valid barcodes)
- **SC-004**: Cashiers can complete a 3-item cash sale in under 10 seconds: scan-scan-scan-F1-Enter, including invoice printing
- **SC-005**: Cart editing (quantity change, item removal) updates display and totals within 50ms with zero UI freezes or delays
- **SC-006**: Discount application completes within 200ms including supervisor approval flow (if required), maintaining smooth checkout pace
- **SC-007**: Held sales can be recalled and restored in under 2 seconds with 100% cart data integrity (no lost items or incorrect totals)
- **SC-008**: Void operations complete within 3 seconds including supervisor approval and reason selection, clearing cart for next customer
- **SC-009**: System handles 20+ simultaneous held sales without performance degradation (supports busy store with multiple registers and queue management)
- **SC-010**: Zero data loss occurs for active carts during hold/recall workflow (100% cart restoration accuracy)

## Assumptions

- Cashiers are trained on keyboard shortcuts (F1-F12) for fast operation; mouse/touch is available as fallback but keyboard-first UX is optimized
- Barcode scanners are configured to append Enter key after scan, automatically triggering search without manual confirmation
- Product catalog is pre-populated before sales begin; cashiers do not create products during checkout (separate admin function)
- Tax calculation uses tax-inclusive pricing model common in Philippines: displayed price includes VAT, tax is extracted for invoice breakdown
- Discount thresholds and approval requirements are configured per store in settings; default threshold is 20% for line discounts, ₱500 for cart discounts
- Held sales expire after configurable period (default 24 hours); expired holds are automatically removed from recall list but retained in history
- Cashiers work on dedicated terminals/devices; mobile POS scenarios (tablets, phones) use same logic but adapted touch UI
- Network/internet connectivity is optional; all cart operations work fully offline using local database

## Dependencies

- **Product Catalog Module**: Cart relies on product lookup by barcode/SKU/name; requires fast search with < 100ms response time
- **Tax Calculation Engine**: Line totals and cart totals require accurate tax computation based on product tax classes
- **User Authentication & RBAC**: Discount application and void operations require permission checks; supervisor approval requires PIN verification
- **Audit Ledger Module**: All discount and void events must be logged for compliance and fraud prevention
- **Database Transaction Support**: Hold/recall and void operations require transactional integrity to prevent data loss
- **UI Framework**: Register interface requires real-time reactive updates as cart changes; performance-critical rendering

## Out of Scope

- Payment processing and tender handling — covered in separate Payment Processing feature (Feature #5)
- Invoice generation and printing — triggered after payment, covered in BIR Invoice Management (Feature #1)
- Inventory decrement at sale time — occurs during payment finalization, covered in Inventory Module
- Customer lookup and loyalty point application — planned for Phase 2 Customer module
- Advanced discount rules engine (buy-one-get-one, tiered pricing) — Phase 1 uses manual discounts only; automated promotions in Phase 2
- Product bundles and combo deals — Phase 1 treats each product separately; bundle engine planned for Phase 2
- Gift card and store credit as tender types — covered in Payment Processing, not register cart building
- Returns and refunds — separate Return workflow (inverse of sale, requires original invoice lookup)
- Multi-device cart synchronization — Phase 1 carts are device-local; cloud cart sync planned for Phase 2
- Price override at line level — Phase 1 uses discounts for price adjustments; direct price override planned for Phase 2 with stricter permissions

## Clarifications

### Session 2026-01-21

**Q1: When calculating line totals and tax amounts, should rounding occur at the line level or only at the cart total level to prevent cumulative rounding errors?**
→ A: Rounding occurs at BOTH line level and cart total level. Each sale_line calculates: line_subtotal = ROUND(unit_price * quantity, 2), line_tax = ROUND(line_subtotal * tax_rate / (1 + tax_rate), 2), line_total = ROUND(line_subtotal, 2). Cart totals are sum of rounded line values: cart_subtotal = SUM(line_subtotal), cart_tax = SUM(line_tax), cart_total = SUM(line_total). This ensures invoice line items show exact centavo amounts and match grand total. All rounding uses HALF_UP strategy (0.5 rounds up).

**Q2: When a held sale is recalled after several hours, should the system validate that all products are still active and available, or allow completion with original snapshot data regardless of catalog changes?**
→ A: System allows completion with original snapshot data (permissive approach). When held sale is recalled, display warning banner if any products have been deactivated: "Warning: 1 product in this cart is no longer active. Complete sale or remove item." Cashier can proceed. If product was deleted (hard delete, shouldn't happen but edge case), show error and prevent finalization. This balances customer service (honoring held prices) with data integrity.

**Q3: What is the exact behavior when cashier attempts to apply a discount that would result in negative line total or cart total?**
→ A: System prevents discounts that would make line_total or cart_total negative. Validation before applying discount: If discount_amount >= line_total (for line discount) or discount_amount >= cart_subtotal (for cart discount), show error: "Discount amount cannot exceed item price. Maximum discount: ₱[max_allowed]." Maximum line discount is line_total - 0.01. Maximum cart discount is cart_subtotal - 0.01. This prevents negative totals while allowing nearly-free items (₱0.01 minimum).

**Q4: When multiple cashiers are logged in at different terminals, how is the held sales list filtered - does each cashier see only their own held sales, or all held sales store-wide?**
→ A: Cashiers see ALL held sales store-wide (all devices, all cashiers) by default. Held sales list shows: hold_timestamp, customer_note, cashier_name (who held it), device_name, item_count, total. Filter toggle: "My Holds Only" shows only current_cashier_id holds. This enables teamwork (any cashier can help any customer) while allowing personal queue management. Lock mechanism prevents concurrent recall as specified in edge cases.

**Q5: What is the maximum allowed cart size (number of line items) before the system should warn or prevent adding more items for performance reasons?**
→ A: Maximum cart size is 500 line items (hard limit enforced at application layer). At 400 items, show warning: "Cart has 400 items. Consider splitting into multiple transactions. Maximum 500 items allowed." At 500 items, block adding more with error: "Maximum cart size reached (500 items). Complete this sale or remove items before adding more." This limit prevents UI performance degradation and extreme edge cases while supporting bulk purchases. Typical cart has 1-20 items; 500 is extreme safety limit.

**Updated Functional Requirements:**

- **FR-028**: System MUST round all monetary calculations using HALF_UP strategy to 2 decimal places: line totals at line level, cart totals as sum of rounded line values
- **FR-029**: System MUST allow held sale completion with deactivated products if original snapshot data exists, displaying warning banner to cashier
- **FR-030**: System MUST prevent discounts that would result in negative line_total or cart_total, enforcing minimum final amount of ₱0.01 per line and cart
- **FR-031**: System MUST display all store-wide held sales in recall list by default, with optional "My Holds Only" filter showing current cashier's holds
- **FR-032**: System MUST enforce maximum cart size of 500 line items, displaying warning at 400 items and blocking additions at 500 items

**Updated Key Entities:**

- **Sale (Draft)**: Added constraint: maximum 500 sale_line records per sale_id
- **Sale Line**: Added rounding specification: line_subtotal, line_tax, line_total all DECIMAL(12,2) rounded using HALF_UP at calculation time

## Workflow Notes

This feature implements the cart-building phase of the sale lifecycle described in:
- `.docs/05-workflows.md` - Section 1: Sale lifecycle state machine (DRAFT → HELD → PAID → VOIDED states)
- `.docs/04-ui-ux.md` - Section 4: Register screen layout and Section 5: Register workflows (fast cash sale path)

**Sale State Transitions in Register**:
- New sale starts in DRAFT status
- Hold operation: DRAFT → HELD
- Recall operation: HELD → DRAFT (restored)
- Void operation: DRAFT → VOIDED (terminal state, no further changes)
- Payment operation: DRAFT → PAYMENT → PAID (handled by Payment Processing feature)

**Important**: This feature focuses on pre-payment cart building and management. The actual payment finalization (PAYMENT → PAID transition) including invoice generation, stock decrement, and audit logging is handled by the Payment Processing module (Feature #5).
