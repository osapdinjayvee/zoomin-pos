# Feature Specification: Product Catalog

**Feature Branch**: `003-product-catalog`
**Created**: 2026-01-20
**Status**: Draft
**Input**: User description: "Product Catalog - Master product database with SKU, barcodes, pricing, costs, variants, tax classification, and bundle/composite product support"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create and Manage Products with Basic Information (Priority: P1)

Store administrators and managers must be able to create new products in the catalog by entering essential product information: unique SKU, product name, description, selling price, cost, unit of measure, category, brand, and tax classification. They must also be able to update product information, activate/deactivate products for sale, and search/browse the catalog. This forms the foundation for all sales transactions.

**Why this priority**: Without products in the catalog, the POS cannot ring up any sales. Product creation with SKU, name, price, and tax class is the absolute minimum required for a functioning POS system. This must work first.

**Independent Test**: Can be fully tested by creating a product (e.g., "Coca-Cola 500ml" with SKU "COKE-500", price ₱45, cost ₱32, VAT tax class), saving it, searching for it by name or SKU, retrieving it, and editing the price. Verify product appears in cashier search at register. Delivers immediate ability to sell products.

**Acceptance Scenarios**:

1. **Given** administrator is on product creation screen, **When** they enter SKU="SHIRT-001", name="Plain T-Shirt", price=₱299, cost=₱150, unit="pc", tax_class="VAT", category="Apparel", **Then** system saves product and assigns unique product_id, making it searchable and sellable
2. **Given** product "COKE-500" exists with price ₱45, **When** administrator updates price to ₱50, **Then** system saves new price and all future sales use ₱50 (historical sales retain ₱45 in their snapshots)
3. **Given** product "SHIRT-001" is active, **When** administrator deactivates it, **Then** product no longer appears in cashier product search but remains in catalog for reporting and historical sales references
4. **Given** 500 products exist in catalog, **When** cashier searches for "coca", **Then** system returns all products with "coca" in name or description (e.g., "Coca-Cola 500ml", "Coca-Cola 1L", "Coca-Cola Zero") ordered by relevance, displaying name, SKU, price

---

### User Story 2 - Associate Multiple Barcodes with Products for Fast Scanning (Priority: P2)

Products must support multiple barcodes to enable fast barcode scanning at the register. A single product can have its manufacturer barcode, internal barcode, and size/pack variant barcodes all pointing to the same product. When a barcode is scanned, the system must instantly identify the product and add it to the sale. This is critical for cashier speed and customer satisfaction.

**Why this priority**: Barcode scanning is 10x faster than typing product names. While basic product creation (P1) allows manual product lookup, barcode support (P2) enables professional-speed checkout that customers expect from a modern POS.

**Independent Test**: Can be fully tested by creating a product, adding 3 barcodes to it (e.g., "8888888888888", "COKE500", "12345"), scanning each barcode with a scanner or manually entering them, and verifying that all three barcodes correctly identify and add the same product to a test sale. Delivers barcode-speed checkout capability.

**Acceptance Scenarios**:

1. **Given** product "Coca-Cola 500ml" exists, **When** administrator adds barcode "8888888888888" (manufacturer UPC), **Then** barcode is associated with product and scanning "8888888888888" adds "Coca-Cola 500ml" to sale
2. **Given** product has barcode "8888888888888", **When** administrator adds second barcode "COKE500" (internal SKU barcode), **Then** both barcodes work: scanning either one adds the same product to sale
3. **Given** cashier scans barcode "12345" that doesn't exist in catalog, **When** scanner input is received, **Then** system displays error "Barcode not found: 12345" and prompts cashier to search manually or ask for help
4. **Given** administrator attempts to add barcode "8888888888888" to product "Pepsi 500ml", **When** that barcode is already assigned to "Coca-Cola 500ml", **Then** system prevents duplicate and displays error: "Barcode 8888888888888 already assigned to Coca-Cola 500ml"

---

### User Story 3 - Organize Products with Categories, Brands, and Tax Classes (Priority: P3)

Store managers must be able to organize products using hierarchical categories (e.g., Beverages > Soft Drinks > Cola), brands (e.g., "Coca-Cola Company"), and tax classes (e.g., VAT 12%, VAT Exempt, Zero-Rated) to enable reporting, filtering, and correct tax calculation. Categories and brands help with navigation and inventory organization. Tax classes ensure compliance with BIR requirements by automatically applying correct tax rates.

**Why this priority**: While products can be created without detailed organization (P1), categories/brands/tax classes are essential for operations at scale, reporting, and tax compliance. This is a "professional polish" feature that follows core product management.

**Independent Test**: Can be fully tested by creating a category tree (Beverages > Soft Drinks), creating a brand ("Coca-Cola Company"), creating a tax class ("VAT 12%"), assigning a product to category/brand/tax-class, running a sales report filtered by category, and verifying tax is calculated correctly in a sale. Delivers organized catalog and tax compliance.

**Acceptance Scenarios**:

1. **Given** administrator creates category "Beverages" with parent=null, **When** they create "Soft Drinks" with parent="Beverages", **Then** category hierarchy is established and products can be assigned to "Soft Drinks" (showing as Beverages > Soft Drinks in breadcrumb)
2. **Given** administrator creates brand "Coca-Cola Company", **When** they assign product "Coca-Cola 500ml" to this brand, **Then** product shows brand in product details and can be filtered by brand in reports
3. **Given** administrator creates tax class "VAT" with rate 12%, **When** cashier sells product with tax class "VAT" for ₱100, **Then** system calculates tax_amount = ₱10.71 (₱100 / 1.12 * 0.12) and displays on invoice
4. **Given** manager runs sales report filtered by category "Beverages", **When** report is generated, **Then** report shows all sales of products in Beverages category and subcategories with total revenue, quantity sold, and margin

---

### User Story 4 - Track Product Costs and Calculate Profit Margins (Priority: P4)

Administrators must be able to enter and update the cost (purchase price) for each product to enable profit margin calculations and inventory valuation. The system should display margin percentage and gross profit for each product and in sales reports. Cost information is sensitive and should only be visible to users with appropriate permissions (managers/owners, not cashiers).

**Why this priority**: Cost tracking enables business intelligence (margin analysis, pricing decisions) but is not required for basic POS operations. Products can be sold without cost data. This is a business analytics enhancement that follows operational capabilities.

**Independent Test**: Can be fully tested by creating a product with price ₱100 and cost ₱60, viewing product details to verify margin is displayed as 40% (₱40 profit / ₱100 price), making a sale, and running a profit report showing gross profit. Verify cashiers cannot see cost data. Delivers margin analysis capability.

**Acceptance Scenarios**:

1. **Given** product has price ₱100 and cost ₱60, **When** manager views product details, **Then** system displays: "Price: ₱100, Cost: ₱60, Margin: 40% (₱40 profit)"
2. **Given** manager updates cost from ₱60 to ₱70, **When** cost is saved, **Then** future margin calculations use ₱70, but historical sales retain ₱60 cost snapshot for accurate profit reports
3. **Given** cashier user (without cost visibility permission) views product list, **When** they search for a product, **Then** system shows product name, SKU, price, and stock but hides cost and margin fields
4. **Given** manager runs daily sales report, **When** report includes profit analysis, **Then** report shows: total revenue, total cost of goods sold (COGS), gross profit, and average margin percentage across all sales

---

### Edge Cases

- What happens when an administrator tries to create a product with a SKU that already exists?
  - System must prevent duplicate SKUs within the same store and display error: "SKU already exists: [SKU]. Please use a unique SKU or edit the existing product." SKU uniqueness is enforced at database level.

- How does the system handle price changes for products with open (unpaid) sales carts?
  - Open carts retain the price that was active when the product was added to the cart. Price changes only affect new sales. When cart is finalized, the snapshotted price is used for the invoice, ensuring pricing integrity.

- What happens when a product is deleted but has historical sales referencing it?
  - Products cannot be hard-deleted if they have any sales history. Instead, products must be deactivated (is_active=false), which removes them from search/sales but preserves data for reporting. System prevents deletion and suggests deactivation.

- How does the system handle barcode scanning when the same barcode is accidentally assigned to multiple products (database constraint fails to prevent)?
  - System detects multiple matches and displays disambiguation screen: "Barcode found in multiple products: 1) Coca-Cola 500ml, 2) Sprite 500ml. Select the correct product." Prevents accidental mis-ringing.

- What happens when tax rates change (e.g., VAT increases from 12% to 15%)?
  - Administrator creates a new tax class "VAT 15%" with new rate and updates products to use new tax class. Historical sales and invoices retain original 12% tax rate from their snapshots. System supports multiple active tax classes simultaneously.

- How does the system handle products with zero or negative prices (e.g., promotional giveaways or returned goods)?
  - System allows zero prices but requires manager override for negative prices. Zero-price products are useful for promotional bundles. Negative prices are restricted to prevent accidental errors or fraud.

- What happens when searching for products with special characters in names (e.g., "Men's Shirt" with apostrophe)?
  - Search must handle special characters, Unicode, and diacritics correctly. System normalizes search input and uses case-insensitive, accent-insensitive matching to ensure "mens shirt" finds "Men's Shirt".

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow administrators to create products with required fields: SKU (unique per store), name, price, cost, unit (e.g., pc, kg, liter), tax_class_id
- **FR-002**: System MUST enforce SKU uniqueness within each store using database constraints
- **FR-003**: System MUST allow administrators to update product information (name, price, cost, description, category, brand, tax class) at any time
- **FR-004**: System MUST snapshot product price, name, and tax rate at the time of sale, storing these values in sale lines to preserve historical accuracy
- **FR-005**: System MUST allow administrators to activate/deactivate products (is_active flag) without deleting them
- **FR-006**: System MUST prevent hard deletion of products that have any associated sales, inventory movements, or financial transactions
- **FR-007**: System MUST provide product search functionality supporting: name search, SKU search, barcode search, category filter, brand filter, active status filter
- **FR-008**: System MUST return search results ordered by relevance (exact matches first, then partial matches, then fuzzy matches)
- **FR-009**: System MUST display search results with: product name, SKU, price, stock availability (if inventory enabled), and active status
- **FR-010**: System MUST allow administrators to associate multiple barcodes with a single product (one-to-many relationship)
- **FR-011**: System MUST enforce barcode uniqueness across all products (one barcode can only point to one product)
- **FR-012**: System MUST provide instant barcode lookup (< 100ms) when barcode is scanned or manually entered
- **FR-013**: System MUST display error message when scanned barcode is not found in catalog: "Barcode not found: [barcode]"
- **FR-014**: System MUST prevent assigning a barcode that already exists to a different product
- **FR-015**: System MUST allow administrators to create hierarchical categories with parent-child relationships (unlimited depth)
- **FR-016**: System MUST allow administrators to create brands and assign products to brands (optional, many products to one brand)
- **FR-017**: System MUST allow administrators to create tax classes with: code (e.g., VAT, VAT_EXEMPT), rate (decimal, e.g., 0.12), display_name
- **FR-018**: System MUST assign each product to exactly one tax class (required field)
- **FR-019**: System MUST calculate tax amount for each sale line using: price, quantity, and tax_class_rate from product's tax class
- **FR-020**: System MUST display product margin as percentage: ((price - cost) / price) * 100
- **FR-021**: System MUST restrict cost and margin visibility to users with "VIEW_COST" permission (managers/owners only, not cashiers)
- **FR-022**: System MUST store products in local database offline (no internet required for product management or sales)
- **FR-023**: System MUST validate required fields on product creation: SKU, name, price >= 0, cost >= 0, unit, tax_class_id
- **FR-024**: System MUST trim whitespace from SKU, name, and barcode fields to prevent accidental duplicates

### Key Entities

- **Product**: Represents an item for sale in the store catalog. Key attributes: product_id (UUID), store_id, SKU (unique per store), name, description (optional), price (current selling price), cost (purchase cost), unit (e.g., "pc", "kg"), category_id (foreign key, optional), brand_id (foreign key, optional), tax_class_id (foreign key, required), is_active (boolean), created_at, updated_at. Can have multiple barcodes. Central entity for all sales transactions.

- **Product Barcode**: Represents a barcode identifier for a product, enabling fast scanning. Key attributes: barcode_id (UUID), product_id (foreign key), barcode (string, unique across all products). Relationship: many barcodes to one product. Used for instant product lookup during checkout.

- **Category**: Represents a hierarchical classification for products. Key attributes: category_id (UUID), store_id, name, parent_id (foreign key to categories for hierarchy, nullable). Supports unlimited nesting (e.g., Electronics > Computers > Laptops). Used for organization, navigation, and filtered reporting.

- **Brand**: Represents a product brand or manufacturer. Key attributes: brand_id (UUID), store_id, name. Relationship: many products to one brand (optional). Used for filtering, reporting, and customer navigation.

- **Tax Class**: Represents a tax rate category for products. Key attributes: tax_class_id (UUID), store_id, code (e.g., "VAT", "VAT_EXEMPT", "ZERO_RATED"), rate (decimal, e.g., 0.12 for 12%), display_name (e.g., "VAT 12%"). Relationship: many products to one tax class (required). Used for automatic tax calculation on sales and invoice generation.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Administrators can create a complete product (all required fields) in under 1 minute from product creation screen
- **SC-002**: Product search returns results within 200ms for catalogs up to 10,000 products
- **SC-003**: Barcode lookup completes within 100ms after scan, enabling 30+ items per minute checkout speed
- **SC-004**: 100% of products with barcodes are scannable and correctly identify the product on first scan (zero barcode mismatch rate)
- **SC-005**: Tax calculation is 100% accurate using product tax class rate, preventing BIR compliance issues
- **SC-006**: Zero duplicate SKU or barcode conflicts occur due to database constraint enforcement
- **SC-007**: Historical sales data remains accurate after product price/cost changes (100% of old sales retain original prices from snapshots)
- **SC-008**: Cashiers can search and add any active product to a sale within 5 seconds (search by name, SKU, or barcode)
- **SC-009**: Category and brand filtering reduces search results by at least 80% when applied, improving product findability
- **SC-010**: Profit margin reports are available for managers with 100% accuracy based on product cost and sale price data

## Assumptions

- SKU format is defined by the store; system does not enforce any specific SKU pattern (alphanumeric, length, prefix) beyond uniqueness
- Barcode format supports common standards (EAN-13, UPC-A, Code128, QR codes) but system treats all barcodes as strings without format validation
- Price and cost are stored as decimal numbers in the local currency (PHP for Philippine stores); no multi-currency support required in Phase 1
- Product units (e.g., "pc", "kg", "liter") are free-text fields; predefined unit lists can be added later for consistency but are not required initially
- Category hierarchy depth is unlimited but practical limit is 5 levels (e.g., Root > L1 > L2 > L3 > L4); UI should handle deep hierarchies gracefully
- Brand is optional; not all products require brand assignment (e.g., generic or unbranded products)
- Tax classes are configured by administrators based on BIR registration status; system provides common presets (VAT 12%, VAT Exempt, Zero-Rated, Non-VAT) but allows custom classes
- Product images and detailed specifications (size, color, material) are out of scope for MVP; focus is on transactional data required for sales
- Product variants (size, color) are handled as separate products in Phase 1; dedicated variant/matrix support planned for Phase 2

## Dependencies

- **Store Settings Module**: Products are scoped to stores; requires store configuration with TIN, VAT status, and currency
- **Tax Calculation Engine**: Tax classes must integrate with tax calculation logic during sale processing
- **Inventory Module**: Products are linked to stock movements and balances; product catalog must exist before inventory tracking can function
- **Sales Module**: Products are added to sale lines; product lookup by barcode/name/SKU required at checkout
- **User Authentication & RBAC**: Cost visibility restricted by "VIEW_COST" permission; requires permission enforcement
- **Database Transaction Support**: Product creation and barcode association must be transactional to prevent orphaned records

## Out of Scope

- Product variants and matrix support (size/color grids) — separate products used in Phase 1; variant engine planned for Phase 2
- Product images and photo management — Phase 1 uses text-only product data; image support planned for Phase 2
- Composite products and bundles (selling multiple products as one) — basic bundle support may be manual; automated bundle decrement planned for Phase 2
- Product import/export via CSV or API — Phase 1 requires manual product entry; bulk import tools planned for Phase 2
- Advanced product attributes (size, weight, color, custom fields) — Phase 1 uses description field for freeform text; structured attributes planned for Phase 2
- Multi-store product catalog sync (sharing products across branches) — Phase 1 uses local catalog per store; sync planned for Phase 2
- Product audit trail (who changed what price when) — changes trigger audit ledger events, but detailed change history UI planned for Phase 2
- Dynamic pricing rules (time-of-day, seasonal, promotional) — Phase 1 uses static prices; price rule engine planned for Phase 2
- Product lifecycle management (discontinued, seasonal availability) — Phase 1 uses is_active flag only; lifecycle states planned for Phase 2

## Clarifications

### Session 2026-01-21

**Q1: What specific data types and constraints should be used for product price and cost fields to ensure precision and prevent rounding errors in tax calculations?**
→ A: Use DECIMAL(12,2) for both price and cost fields to store values up to 9,999,999,999.99 with 2 decimal places. Minimum value is 0.00 (non-negative constraint). Maximum price is 9,999,999,999.99. Database enforces CHECK (price >= 0 AND cost >= 0). Application layer validates max 2 decimal places. This precision supports Philippine peso amounts and prevents floating-point rounding errors in tax calculations.

**Q2: When a product is deactivated (is_active=false), should it still appear in open/unpaid carts, and what happens if the cart is finalized after deactivation?**
→ A: Products already in open carts remain in those carts with their snapshotted data (price, name, tax_rate) even after deactivation. Cart can be finalized normally. Deactivation only prevents adding the product to NEW carts. This prevents disruption to in-progress sales while removing the product from future availability. Sale line stores product_id for reference but relies on snapshot fields for transaction integrity.

**Q3: How should barcode lookup handle partial matches or barcode prefixes when multiple barcodes start with the same digits?**
→ A: Barcode lookup uses exact match only (strict equality). No partial matching, no prefix matching. If barcode scanned is "12345" and database has "123456789", it returns "Barcode not found: 12345". This prevents ambiguity and ensures fast lookup with indexed equality search. For manual barcode entry with autocomplete, UI layer may show suggestions, but final lookup is exact match only.

**Q4: What is the maximum allowed depth for category hierarchies, and how should the system prevent circular parent-child relationships?**
→ A: Maximum category depth is 10 levels (enforced at application layer with validation before save). Database enforces parent_id foreign key constraint. Application validates no circular references by traversing parent chain upward before save - if traversal reaches starting category_id or exceeds 10 levels, reject with error: "Circular reference detected" or "Maximum depth exceeded". Root categories have parent_id=NULL. UI displays full breadcrumb up to 10 levels.

**Q5: When tax class rate changes (e.g., VAT from 12% to 13%), should existing products automatically update to the new rate, or should administrators reassign products manually?**
→ A: Tax class rate updates are PROHIBITED once the tax class has been used in any sale. Instead, administrators must create a NEW tax class (e.g., "VAT_13" with rate 0.13) and manually reassign products to the new tax class. This ensures historical invoices retain original tax rates. Database enforces immutability via application-level validation: before updating tax_class.rate, check if tax_class_id exists in any sale_line records; if yes, block update with error: "Cannot modify tax rate. Create new tax class instead."

**Updated Functional Requirements:**

- **FR-025**: System MUST use DECIMAL(12,2) data type for price and cost fields with CHECK constraints (price >= 0 AND cost >= 0) and maximum value 9,999,999,999.99
- **FR-026**: System MUST allow products in open carts to be finalized even after product is deactivated, using snapshotted cart data
- **FR-027**: System MUST perform exact-match-only barcode lookup with no partial or prefix matching
- **FR-028**: System MUST enforce maximum category depth of 10 levels and prevent circular parent-child relationships via traversal validation
- **FR-029**: System MUST prevent modification of tax_class.rate if tax class has been used in any historical sales; require creating new tax class instead

**Updated Key Entities:**

- **Product**: Added constraints: price DECIMAL(12,2) CHECK (price >= 0), cost DECIMAL(12,2) CHECK (cost >= 0), max values 9,999,999,999.99
- **Category**: Added constraint: maximum depth 10 levels, circular reference validation before save
- **Tax Class**: Added constraint: rate field immutable if tax_class_id referenced in any sale_line; administrators must create new tax class for rate changes

## Compliance Notes

This feature supports the following compliance and operational requirements:

- **BIR Invoice Requirements**: Product name, price, and tax information are snapshotted at sale time and included in invoice data, ensuring invoices remain accurate even after catalog changes
- **Tax Classification**: Tax classes enable correct VAT/Non-VAT invoice generation per BIR requirements (see `.docs/06-bir-compliance-ph.md`)
- **Data Integrity**: Product catalog is stored in local database with referential integrity constraints, supporting offline operation per constitution Principle I (Offline-First)
- **Audit Trail**: Product changes (price updates, activation/deactivation) should trigger audit ledger events for compliance tracking (integration with audit module)

This feature implements the catalog structure described in:
- `.docs/03-data-model.md` - Section 5.4: Catalog schema with products, barcodes, categories, brands, and tax classes
- `.docs/02-architecture.md` - Section 4.1: Core modules - Catalog (products, variants, price lists)

**Important**: Product catalog is the foundation for all sales and inventory operations. Accuracy, performance, and offline reliability are critical for store operations and customer satisfaction.
