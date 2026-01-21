# Feature Specification: Wholesale Pricing

**Feature Branch**: `013-wholesale-pricing`
**Created**: 2026-01-21
**Status**: Draft
**Input**: Wholesale Pricing: Price lists, customer pricing tiers, quantity breaks, and customer-specific pricing agreements

## Clarifications

### Session 2026-01-21

- Q: When a cashier attempts to apply a quantity break to a customer who has customer-specific pricing for that product, what should happen? → A: Prevent quantity breaks entirely for products with customer-specific prices (customer price is always fixed regardless of quantity)
- Q: When configuring quantity breaks for a product, should each price list have its own independent set of quantity breaks, or should quantity breaks be defined globally per product with optional filtering? → A: Each price list can have its own independent set of quantity breaks for the same product (e.g., Retail: 1-9@₱100, 10-49@₱90, 50+@₱80; Wholesale: 1-24@₱85, 25-99@₱80, 100+@₱75). Data model uses NOT NULL price_list_id in quantity_price_tiers table.
- Q: When a cashier attempts to link a second customer to a sale that already has a customer linked (with different price lists), should the system prevent linking or automatically replace? → A: Prevent linking entirely with clear error message "Sale already has customer [name] ([price list]) linked. Remove customer first to link a different customer." Cashier must explicitly click "Remove Customer" button before linking a new customer (triggers repricing).
- Q: When prices are locked during cart building, what action should trigger a cart-wide repricing to pick up new price list changes? → A: Both automatic repricing on customer link/remove AND manual "Refresh Prices" button. System automatically reprices when customer linked/removed (shows notification "Cart repriced for customer [name] - Total changed from ₱X to ₱Y"). Manual button handles edge case where manager updates price list during active sale.
- Q: When a manager attempts to delete/deactivate a price list that has customers assigned to it, what should happen? → A: Prevent deletion until all customers are reassigned. System shows error "Cannot delete price list 'Wholesale'. 5 customers are assigned. Reassign customers first." Error includes "View Customers" button to see affected customers. Manager must manually change each customer's price_list_id before price list can be set to is_active=0.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Apply Price List to Customer (Priority: P1)

A wholesale customer "ABC Hardware Store" walks into the store. The cashier scans their loyalty card or enters their mobile number, and the system automatically detects the customer has "Wholesale" price list assigned. When the cashier scans Product X (retail price ₱100), the system automatically applies the wholesale price (₱85) from the assigned price list. The receipt shows: "Product X - Wholesale Price: ₱85 (Retail: ₱100)".

**Why this priority**: Basic price list assignment to customers is the foundation of wholesale pricing - different customers pay different prices for the same products. This is P1 because it enables the core wholesale capability without complex rules.

**Independent Test**: Can be fully tested by creating a customer with an assigned price list, linking the customer to a sale, and verifying that products use the price list prices instead of base retail prices. Delivers immediate multi-tier pricing capability.

**Acceptance Scenarios**:

1. **Given** customer "ABC Hardware" has price_list_id="wholesale" assigned, **When** cashier links this customer to a sale and scans Product X (base_price=₱100, wholesale_price=₱85), **Then** the system uses ₱85 as the line price
2. **Given** a product has a price list entry (wholesale price ₱85) and a customer without price list assigned, **When** the cashier processes the sale, **Then** the system uses the base retail price (₱100)
3. **Given** a customer has a price list assigned, **When** the cashier scans a product that is NOT in that price list, **Then** the system falls back to the base retail price
4. **Given** a price list is applied, **When** the receipt prints, **Then** it optionally shows the price list name (configurable per store) like "Wholesale Price" to indicate special pricing
5. **Given** a sale with price list pricing is created, **When** finalized, **Then** the system logs the price_list_id used in sale record or sale_lines for audit and reporting purposes

---

### User Story 2 - Quantity-Based Pricing (Priority: P2)

A customer purchases 50 units of Product Y. The product has quantity breaks configured: 1-9 units = ₱100 each, 10-49 units = ₱90 each, 50+ units = ₱80 each. When the cashier scans or enters quantity 50, the system automatically applies the tier 3 price (₱80) to all 50 units, resulting in a line total of ₱4,000 (50 × ₱80). The system displays "Quantity Discount Applied: ₱80/unit (50+ units)" on the register screen.

**Why this priority**: Quantity breaks encourage bulk purchases and enable volume-based pricing without manual cashier intervention. Priority P2 because it builds on base price lists (P1) and adds automatic tier detection.

**Independent Test**: Can be tested by configuring quantity breaks for a product and scanning various quantities to verify that the correct tier price is applied automatically. Delivers bulk pricing incentive.

**Acceptance Scenarios**:

1. **Given** Product Y has quantity breaks (1-9 = ₱100, 10-49 = ₱90, 50+ = ₱80) and customer orders 50 units, **When** the cashier enters quantity 50, **Then** the system applies ₱80/unit (tier 3) for line total ₱4,000
2. **Given** quantity breaks exist and customer orders 9 units, **When** cashier enters quantity 9, **Then** the system applies ₱100/unit (tier 1) for line total ₱900
3. **Given** customer increases quantity from 9 to 10 units, **When** the quantity updates, **Then** the system automatically reprices the line to ₱90/unit (tier 2), updating total from ₱900 to ₱900 (10 × ₱90)
4. **Given** a product has both price list pricing and quantity breaks, **When** calculating final price, **Then** the system first selects the price list price (or base if none), then applies quantity break to that price list
5. **Given** quantity pricing is applied, **When** the sale is finalized, **Then** the system records the quantity_tier_id or tier_price in sale_lines for reporting (e.g., track bulk sales vs retail sales)

---

### User Story 3 - Customer-Specific Pricing Agreements (Priority: P3)

A major distributor "XYZ Trading Corp" has negotiated custom pricing for specific products. For Product Z, they pay ₱75 (below standard wholesale ₱85 and retail ₱100). When the cashier links customer "XYZ Trading" and scans Product Z, the system applies the customer-specific price ₱75 from the pricing agreement. The register displays "Custom Agreement Price: ₱75" to alert the cashier that special pricing is in effect.

**Why this priority**: Customer-specific pricing enables custom contracts with high-value customers but requires more complex price resolution logic. Priority P3 because it's advanced pricing that applies to a smaller subset of customers after base price lists and quantity breaks are working.

**Independent Test**: Can be tested by creating a customer-specific price for a product, linking that customer to a sale, and verifying the custom price overrides all other pricing. Delivers contract pricing flexibility.

**Acceptance Scenarios**:

1. **Given** customer "XYZ Trading" has a customer-specific price of ₱75 for Product Z (base ₱100, wholesale ₱85), **When** cashier links this customer and scans Product Z, **Then** the system applies ₱75 (customer-specific price takes precedence)
2. **Given** a customer has customer-specific pricing for Product Z but not Product Y, **When** both products are scanned, **Then** Product Z uses ₱75 (customer price) and Product Y uses the price list price (wholesale ₱85) or base retail
3. **Given** a customer-specific price exists with an expiration date (valid until 2026-03-31), **When** a sale is processed on 2026-04-01, **Then** the system ignores the expired customer price and falls back to price list or base price
4. **Given** customer-specific pricing is applied, **When** the sale is finalized, **Then** the system logs a flag (pricing_type=CUSTOMER_SPECIFIC) in sale_lines for audit and margin reporting
5. **Given** multiple price sources exist (base, price list, quantity break, customer-specific), **When** determining final price, **Then** the system follows precedence: customer-specific > quantity break > price list > base retail

---

### User Story 4 - Price List Management Interface (Priority: P4)

A store manager needs to create a new "Distributor" price list with custom pricing for 200 products. They open the Price List Management screen, click "Create Price List", enter name "Distributor", set effective dates (2026-02-01 to 2026-12-31), and either: (a) bulk import a CSV file with product SKUs and prices, or (b) manually add products one by one. The system validates all SKUs exist, checks for price anomalies (prices below cost), and saves the price list. The manager then assigns this price list to 5 distributor customers via the Customer Management screen.

**Why this priority**: A UI for managing price lists is essential for non-technical users to maintain pricing without database access. Priority P4 because basic pricing can initially be configured via SQL before a full UI is built.

**Independent Test**: Can be tested by creating a price list through the UI, adding products, assigning to customers, and verifying that sales use the new price list correctly. Delivers self-service price management.

**Acceptance Scenarios**:

1. **Given** a manager creates a new price list "Distributor" with name, description, effective_date_start, effective_date_end, **When** they save, **Then** the system creates a price_lists record with is_active=1
2. **Given** a manager adds products to the price list (SKU "PROD-001" at ₱75, "PROD-002" at ₱120), **When** they save, **Then** the system creates price_list_items records linked to the price list and validates that SKUs exist
3. **Given** a manager uploads a CSV with 200 rows (columns: sku, price), **When** they submit the import, **Then** the system validates all SKUs, checks for duplicate entries, and creates price_list_items in batch
4. **Given** a price list item has a price below product cost (price ₱60, cost ₱70), **When** saving, **Then** the system warns "Price below cost - margin will be negative" but allows save if manager confirms
5. **Given** a manager assigns a price list to a customer, **When** they select customer "ABC Hardware" and set price_list_id="distributor", **Then** the customer record updates and future sales automatically use that price list

---

### User Story 5 - Price List Reporting and Analysis (Priority: P5)

A store owner wants to analyze which customers and price lists are generating the most revenue and margin. They open the Pricing Report, select date range (last 30 days), and view a breakdown: "Retail Price List: ₱450,000 revenue, 35% margin; Wholesale Price List: ₱280,000 revenue, 22% margin; Distributor Price List: ₱120,000 revenue, 15% margin". The report also shows top 10 customers by revenue for each price list and highlights negative-margin transactions for review.

**Why this priority**: Reporting enables data-driven pricing decisions and identifies margin erosion. Priority P5 because it's an analytics feature that can be added after core pricing operations work.

**Independent Test**: Can be tested by creating sales with different price lists and running the pricing report to verify accurate revenue, margin, and customer breakdowns. Delivers business intelligence.

**Acceptance Scenarios**:

1. **Given** sales exist with different price lists over 30 days, **When** manager runs the Pricing Report, **Then** the system displays summary: price_list_name, total_revenue, total_cost, gross_margin_pct, transaction_count
2. **Given** the report filters by date range (2026-01-01 to 2026-01-31), **When** generated, **Then** it includes only sales within that period and groups by price_list_id
3. **Given** the report shows customer breakdown, **When** viewing the "Wholesale" price list section, **Then** it displays top 10 customers by revenue with customer_name, total_purchases, avg_margin
4. **Given** transactions with negative margin exist (selling below cost due to customer-specific pricing), **When** the report is generated, **Then** it highlights these transactions in a "Negative Margin Alert" section with product, customer, price, cost, loss amount
5. **Given** a manager exports the pricing report, **When** they click "Export to CSV", **Then** the system generates a CSV with detailed line-level data: sale_id, customer, product, quantity, price_used, pricing_type, cost, margin

---

### Edge Cases

- **Price List Effective Dates**: What if a sale is processed on a date outside the price list's effective range? → System treats price list as inactive and falls back to base retail price
- **Conflicting Quantity Breaks and Customer Price**: If a product has both quantity breaks and customer-specific price, which applies? → Customer-specific price takes precedence (highest priority), quantity breaks ignored for that customer
- **Price Changes During Cart Building**: If a manager updates a price list while a cashier is building a cart, does the price change mid-cart? → Prices are locked when item is added to cart (sale_lines captures price snapshot); repricing only occurs if cart is explicitly refreshed
- **Deleted Price List**: Can a price list be deleted if customers are assigned to it? → System prevents deletion if customers are using it (soft delete with is_active=0 instead, or require reassigning customers first)
- **Multiple Customers on One Sale**: If two different customers with different price lists are on the same transaction, which price list applies? → System disallows linking multiple customers to one sale (or uses the first customer linked)
- **Manual Price Override**: Can a cashier manually override a price list price? → Yes, with supervisor approval (same as manual discount workflow), logged for audit
- **Mixing Discounts and Price Lists**: Can a customer with wholesale pricing also receive a 10% discount? → Yes, price list pricing is applied first, then discounts apply on top of that price
- **Return with Price List Pricing**: What price is refunded on return? → Refund matches the price paid (price list price), not base retail, using the sale_lines.price snapshot

## Requirements *(mandatory)*

### Functional Requirements

**Price Lists**
- **FR-001**: System MUST support multiple named price lists (e.g., "Retail", "Wholesale", "Distributor", "VIP")
- **FR-002**: System MUST allow each price list to have optional effective_date_start and effective_date_end for time-based pricing
- **FR-003**: System MUST support price_list_items linking product_id to custom price for that list
- **FR-004**: System MUST allow a product to have entries in multiple price lists (same product can be ₱100 retail, ₱85 wholesale, ₱75 distributor)
- **FR-005**: System MUST support soft delete (is_active flag) for price lists to preserve historical data

**Customer Assignment**
- **FR-006**: System MUST allow assigning a default price_list_id to a customer record
- **FR-007**: System MUST automatically apply the customer's assigned price list when customer is linked to a sale
- **FR-008**: System MUST allow customer to have no price list assigned (defaults to base retail pricing)
- **FR-009**: System MUST validate that assigned price_list_id exists and is active before allowing assignment

**Quantity-Based Pricing**
- **FR-010**: System MUST support configurable quantity breaks for products (e.g., tier 1: 1-9 units at ₱100, tier 2: 10-49 at ₱90, tier 3: 50+ at ₱80)
- **FR-011**: System MUST automatically detect which quantity tier applies based on line quantity
- **FR-012**: System MUST recalculate line price when quantity is updated (tier change triggers repricing)
- **FR-013**: System MUST support quantity breaks per price list (wholesale customers may have different quantity tiers than retail)
- **FR-014**: System MUST prevent overlapping quantity ranges (e.g., tier 1: 1-10, tier 2: 10-20 is invalid - gaps or exact boundaries required)

**Customer-Specific Pricing**
- **FR-015**: System MUST support customer-specific prices for individual products (overrides all other pricing)
- **FR-016**: System MUST validate customer-specific prices against product SKUs (SKU must exist)
- **FR-017**: System MUST support optional expiration dates for customer-specific pricing (valid_from, valid_until)
- **FR-018**: System MUST log all customer-specific pricing applications in sale_lines for audit and margin analysis

**Price Resolution Logic**
- **FR-019**: System MUST follow price precedence: customer-specific > quantity break > price list > base retail price
- **FR-020**: System MUST snapshot the final resolved price in sale_lines.price at time of cart addition (immutable after sale finalized)
- **FR-021**: System MUST log the pricing_type used for each sale line (RETAIL/PRICE_LIST/QUANTITY_BREAK/CUSTOMER_SPECIFIC) for reporting
- **FR-022**: System MUST recalculate tax based on final resolved price (VAT applies to price list price, not base retail)

**Price List Management**
- **FR-023**: System MUST provide UI for creating, editing, and deactivating price lists (name, description, dates, is_active)
- **FR-024**: System MUST provide UI for adding/editing price_list_items (bulk import CSV or manual entry)
- **FR-025**: System MUST validate imported CSV: check all SKUs exist, detect duplicates, validate price format
- **FR-026**: System MUST warn when price < cost (below-cost pricing allowed but requires confirmation)
- **FR-027**: System MUST display which customers are assigned to a price list before allowing deactivation

**Reporting**
- **FR-028**: System MUST generate Price List Revenue Report showing: price_list_name, total_revenue, total_cost, gross_margin_pct, transaction_count
- **FR-029**: System MUST generate Customer Pricing Report showing: customer_name, price_list_assigned, total_purchases, avg_margin
- **FR-030**: System MUST highlight negative-margin transactions (price < cost) for management review
- **FR-031**: System MUST support export to CSV for all pricing reports

### Key Entities

- **Price List**: Named pricing tier. Attributes: price_list_id, store_id, name, description, effective_date_start, effective_date_end, is_active, created_at, updated_at
- **Price List Item**: Product price within a price list. Attributes: price_list_item_id, price_list_id, product_id, price, created_at, updated_at, UNIQUE(price_list_id, product_id)
- **Quantity Price Tier**: Quantity-based pricing rule. Attributes: quantity_tier_id, product_id, price_list_id (optional, null=applies to base retail), min_quantity, max_quantity (null=unlimited), price, created_at
- **Customer Specific Price**: Custom price for a customer-product pair. Attributes: customer_price_id, customer_id, product_id, price, valid_from, valid_until, created_at, updated_at, UNIQUE(customer_id, product_id, valid_from)
- **Customer**: (extended from Feature #11) Add field: default_price_list_id (REFERENCES price_lists.id, nullable)
- **Sale Line**: (extended from Feature #4) Add fields: price_list_id, pricing_type (enum: RETAIL/PRICE_LIST/QUANTITY_BREAK/CUSTOMER_SPECIFIC), quantity_tier_id

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Price resolution (determining final price from base/list/quantity/customer) completes in < 50ms per line item
- **SC-002**: 100% of sales with price list customers correctly apply the assigned price list (verified via sale_lines.price_list_id)
- **SC-003**: Quantity break repricing occurs automatically within < 100ms when quantity is updated in cart
- **SC-004**: Customer-specific pricing takes precedence over all other pricing for 100% of qualifying transactions
- **SC-005**: Price list import (CSV with 500 products) completes in < 10 seconds with validation errors displayed
- **SC-006**: Price List Revenue Report generates in < 3 seconds for queries spanning 30 days
- **SC-007**: Zero pricing errors due to missing fallback (every product always resolves to a valid price: customer > quantity > list > base)
- **SC-008**: 100% of price list pricing is logged in sale_lines with pricing_type for audit and margin analysis
- **SC-009**: Price list effective date validation prevents using inactive price lists (0% usage of expired lists)
- **SC-010**: Wholesale customers complete checkout at same speed as retail customers (< 5 second checkout time for 10-item cart)

## Out of Scope *(defer to future iterations)*

- **Dynamic Pricing**: Real-time price adjustments based on demand, time of day, or inventory levels
- **Tiered Customer Groups**: Automatic price list assignment based on customer tier/segment (manual assignment only in MVP)
- **Product Category Pricing**: Bulk price list rules applied to entire categories (e.g., all Electronics 10% off retail)
- **Promotional Price Lists**: Temporary price lists for campaigns (e.g., "Black Friday Prices") - handled by discount promotions instead
- **Multi-Currency Pricing**: Price lists in different currencies (PHP only in MVP)
- **Regional Price Lists**: Different pricing by store location or region
- **Advanced Quantity Rules**: Non-linear quantity breaks (e.g., first 10 at ₱100, next 10 at ₱90, rest at ₱80)
- **API for Price Lookups**: External systems querying prices via API
- **Competitive Price Matching**: Automatic price adjustments based on competitor prices
- **Cost-Plus Pricing Calculator**: UI to auto-calculate prices based on cost + margin percentage

## Dependencies

This feature depends on:
- **Product Catalog (Feature #3)**: Products must exist with base prices and costs for price lists to reference
- **Sales Register (Feature #4)**: Price resolution occurs during cart building and checkout
- **Customer Profiles (Feature #11)**: Price lists are assigned to customers; customer linkage triggers price list application
- **Audit Ledger (Feature #2)**: All customer-specific pricing and manual overrides logged for accountability
- **User Authentication (Feature #6)**: Supervisor approval required for manual price overrides or below-cost pricing

## Assumptions

1. **Single Price List Per Customer**: A customer can only have one default price list assigned (not multiple active lists)
2. **Price List Currency**: All prices are in PHP (Philippine Pesos); no multi-currency support
3. **Price Precedence Fixed**: Customer-specific always overrides quantity breaks and price lists (no configurable precedence)
4. **Quantity Tiers Non-Overlapping**: Quantity ranges must have clear boundaries (1-9, 10-49, 50+) with no gaps or overlaps
5. **Price Snapshot on Cart Add**: Price is locked when item is added to cart; price list updates don't affect in-progress carts
6. **No Retroactive Repricing**: Finalized sales cannot be repriced if price list changes; only new sales use updated prices
7. **Price List Per Store**: Price lists are scoped to store_id (multi-branch stores can have different price lists)
8. **Offline Operation**: All pricing operations function 100% offline using local SQLite database
9. **CSV Import Format**: Standard format (sku, price) with optional columns (cost, description) for validation only
10. **Tax Calculation**: Tax (VAT) is calculated on the final resolved price (price list price, not base retail)

## Compliance Notes

### BIR Requirements (Invoice Pricing)

- Invoices must reflect the actual price paid (price list price), not base retail price
- Price lists do not affect VAT calculation method (VAT-registered items remain VAT-able at 12%)
- Senior/PWD discounts apply to price list prices (20% discount on wholesale price if customer is senior with wholesale pricing)

### Audit Requirements (from `.docs/08-security-and-audit.md`)

- All customer-specific pricing agreements must be logged with user_id (who created the custom price)
- Manual price overrides (cashier changing price list price) require supervisor approval and audit log entry
- Price list changes (adding/removing products, changing prices) should be logged for historical analysis
- Negative-margin sales (price < cost) must be tracked and reported for management review

## References

This specification is based on authoritative documentation in the `.docs` directory per project constitution v1.1.0:

- **`.docs/03-data-model.md`** - Section 3.2 (Catalog: price_lists, price_list_items mentioned)
- **`.docs/00-product-vision.md`** - Section V1 (Multi-store: price lists, customer pricing tiers)
- **`.docs/02-architecture.md`** - Catalog module (products, variants, price lists)
- **`.docs/01-requirements.md`** - Section 1.1 (Sales Register: pricing logic implied)