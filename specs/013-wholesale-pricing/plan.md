# Implementation Plan: Wholesale Pricing

**Branch**: `013-wholesale-pricing` | **Date**: 2026-01-21 | **Spec**: [spec.md](./spec.md)

## Summary

Implement wholesale pricing system with price lists, customer assignment, quantity breaks, and customer-specific pricing. Enables multi-tier pricing (retail, wholesale, distributor, VIP) with automatic price resolution based on precedence: customer-specific > quantity break > price list > base retail price. System must support CSV import for bulk price list management and generate pricing reports for margin analysis.

## Technical Context

**Language/Version**: TypeScript 5.x, Vue 3 (Composition API)
**Primary Dependencies**: Vue 3, Pinia (state management), shadcn-vue (UI components), Vite, better-sqlite3 (Node.js SQLite driver)
**Storage**: SQLite (local database, offline-first)
**Testing**: Vitest (unit tests), Playwright (E2E tests)
**Target Platform**: Desktop (Electron) - primary, Mobile (Capacitor) - future
**Project Type**: Web application (Vue SPA with future Electron/Capacitor wrappers)
**Performance Goals**: Price resolution < 50ms per line item, CSV import 500 products < 10s, reports < 3s for 30-day range
**Constraints**: Offline-capable (100% SQLite), BIR-compliant pricing snapshots, append-only audit for custom pricing
**Scale/Scope**: Support 1000+ products, 100+ customers, 10+ price lists per store

## Price Resolution Logic

When determining the final price for a product, the system follows this precedence order (highest to lowest):

1. **Customer-Specific Price** (`customer_specific_prices` table) - Highest priority
   - Check if customer has active price for this product
   - Respect `valid_from` and `valid_until` dates

2. **Quantity Break Price** (`quantity_price_tiers` table for customer's price list)
   - Apply if quantity meets tier threshold
   - Requires customer to have price list assigned
   - **Note**: Disabled for products with customer-specific prices (see clarifications)

3. **Price List Price** (`price_list_items` for customer's assigned price list)
   - Apply if customer has active price list
   - Check price list `effective_date_start/end`

4. **Base Retail Price** (`products.price`) - Fallback
   - Default price from product catalog

**Implementation**: See `src/use-cases/pricing/ResolvePriceForSale.ts`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle Compliance

✅ **I. Offline-First**: All pricing operations work 100% offline using local SQLite
✅ **II. Data Integrity & Auditability**: Price snapshots in sale_lines, customer-specific pricing logged to audit_ledger
✅ **III. Compliance-Oriented**: Price list pricing reflected in BIR invoices (actual price paid, not base retail)
✅ **IV. Test-Driven Development**: Each user story (P1-P5) has test scenarios; tests written before implementation
✅ **V. Extensibility & Modularity**: Price resolution is service-layer logic, can be extended with plugins (e.g., external pricing APIs)

### Gates

✅ **Security**: Price list management requires appropriate permissions (manager/owner role)
✅ **Performance**: Price resolution optimized with indexes on product_id, customer_id, price_list_id
✅ **Technology**: Vue 3 + shadcn-vue components, SQLite for storage
✅ **Compliance**: Manual price overrides require supervisor approval and audit logging
✅ **Documentation**: References `.docs/03-data-model.md` (price_lists, price_list_items), `.docs/01-requirements.md`

**GATE STATUS**: ✅ PASS - No violations. All constitution principles satisfied.

## Project Structure

### Documentation (this feature)

```text
specs/013-wholesale-pricing/
├── plan.md              # This file
├── research.md          # Phase 0: Technical research (pricing patterns, Vue composables, SQLite optimization)
├── data-model.md        # Phase 1: Database schema (price_lists, price_list_items, quantity_tiers, customer_prices)
├── quickstart.md        # Phase 1: Developer setup guide
├── contracts/           # Phase 1: API contracts (composables interface, use-case signatures)
│   ├── composables.ts   # Vue composable interfaces (usePriceResolution, usePriceListManager)
│   └── use-cases.ts     # Use-case signatures (ResolvePriceForProduct, ImportPriceList, GeneratePricingReport)
└── tasks.md             # Phase 2: Implementation tasks (created by /tasks command)
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── ui/                              # shadcn-vue base components (reused)
│   │   ├── data-table/                  # Reusable DataTable component
│   │   │   ├── DataTable.vue            # Main table with sorting, filtering, pagination
│   │   │   ├── DataTablePagination.vue  # Pagination controls
│   │   │   ├── DataTableToolbar.vue     # Search/filter toolbar
│   │   │   └── columns.ts               # Column definition helpers
│   │   ├── dialog/                      # Dialog components
│   │   ├── form/                        # Form components (Input, Select, etc.)
│   │   ├── button/
│   │   ├── card/
│   │   ├── badge/
│   │   └── alert/
│   ├── pricing/                         # Feature-specific components
│   │   ├── PriceListTable.vue           # Price list management table (uses DataTable)
│   │   ├── PriceListForm.vue            # Create/edit price list form
│   │   ├── PriceListItemForm.vue        # Add/edit price list items
│   │   ├── PriceListImportDialog.vue    # CSV import dialog
│   │   ├── QuantityTierForm.vue         # Configure quantity breaks
│   │   ├── CustomerPriceForm.vue        # Customer-specific pricing dialog
│   │   ├── PriceResolutionDisplay.vue   # Shows price breakdown (base → list → quantity → custom)
│   │   └── PricingReportViewer.vue      # Pricing report display (uses DataTable)
│   └── shared/
│       ├── CurrencyDisplay.vue          # Format PHP currency
│       ├── DateRangePicker.vue          # Date range selector
│       └── ExportButton.vue             # CSV export button
│
├── composables/
│   ├── usePriceResolution.ts            # Price resolution logic (customer-specific > qty > list > base)
│   ├── usePriceListManager.ts           # CRUD operations for price lists
│   ├── usePriceListImporter.ts          # CSV import logic with validation
│   ├── usePricingReports.ts             # Generate pricing reports (revenue, margin, negative-margin alerts)
│   └── useDatabase.ts                   # SQLite database access (reused)
│
├── use-cases/
│   ├── pricing/
│   │   ├── ResolvePriceForProduct.ts    # Core price resolution use-case
│   │   ├── AssignPriceListToCustomer.ts # Assign price list to customer
│   │   ├── CreatePriceList.ts           # Create new price list
│   │   ├── UpdatePriceListItems.ts      # Bulk update price list items
│   │   ├── ImportPriceListFromCSV.ts    # Import price list from CSV
│   │   ├── ConfigureQuantityTiers.ts    # Set up quantity breaks
│   │   ├── SetCustomerSpecificPrice.ts  # Create customer-specific price agreement
│   │   └── GeneratePricingReport.ts     # Generate pricing analysis reports
│
├── stores/
│   ├── pricingStore.ts                  # Pinia store for price lists, active customer pricing
│   └── cartStore.ts                     # (existing) Extended with price resolution integration
│
├── db/
│   ├── schema/
│   │   ├── pricing.sql                  # Price lists, price_list_items, quantity_tiers, customer_prices tables
│   │   └── migrations/
│   │       └── 013_add_pricing_tables.sql
│   └── repositories/
│       ├── PriceListRepository.ts       # Price list CRUD
│       ├── PriceListItemRepository.ts   # Price list items CRUD
│       ├── QuantityTierRepository.ts    # Quantity breaks CRUD
│       └── CustomerPriceRepository.ts   # Customer-specific prices CRUD
│
├── views/
│   ├── pricing/
│   │   ├── PriceListsView.vue           # Price list management screen (list all price lists)
│   │   ├── PriceListDetailView.vue      # Edit price list and items
│   │   ├── PricingReportsView.vue       # Pricing reports (revenue by list, margin analysis)
│   │   └── QuantityTierManagerView.vue  # Manage quantity breaks for products
│   └── register/
│       └── RegisterView.vue             # (existing) Enhanced with price resolution display
│
├── utils/
│   ├── priceCalculations.ts            # Pure functions for price calculations
│   ├── csvParser.ts                     # CSV parsing and validation
│   └── currencyFormatter.ts            # PHP currency formatting
│
└── types/
    ├── pricing.ts                       # TypeScript interfaces (PriceList, PriceListItem, QuantityTier, CustomerPrice)
    └── priceResolution.ts               # PriceResolutionResult, PricingType enum

tests/
├── unit/
│   ├── composables/
│   │   ├── usePriceResolution.spec.ts   # Test price precedence logic
│   │   └── usePriceListImporter.spec.ts # Test CSV import validation
│   ├── use-cases/
│   │   ├── ResolvePriceForProduct.spec.ts
│   │   └── ImportPriceListFromCSV.spec.ts
│   └── utils/
│       └── priceCalculations.spec.ts    # Test pure price functions
│
└── e2e/
    ├── price-list-management.spec.ts    # Create, edit, assign price lists
    ├── quantity-breaks.spec.ts          # Configure and apply quantity tiers
    ├── customer-pricing.spec.ts         # Customer-specific pricing workflow
    └── pricing-reports.spec.ts          # Generate and export reports
```

**Structure Decision**: Vue 3 SPA with layered architecture (UI → Composables → Use-Cases → Repositories → Database). Follows existing project structure with shadcn-vue components. Pricing is a bounded context within the Catalog module. Reusable DataTable component used for all list views (price lists, reports). Offline-first with 100% SQLite storage.

## Complexity Tracking

> No constitution violations. This section is not applicable.

---

## Phase 0: Research

**Output**: `research.md`

### Research Tasks

1. **Price Resolution Patterns**
   - Research multi-tier pricing algorithms (precedence-based resolution)
   - Investigate Vue 3 composable patterns for complex business logic
   - Study best practices for price caching and reactivity

2. **CSV Import Best Practices**
   - Research CSV parsing libraries (PapaParse vs native File API)
   - Study validation strategies for bulk imports
   - Investigate progress indication for large file imports

3. **SQLite Optimization for Pricing Queries**
   - Research indexes for price_list_items lookups (product_id + price_list_id)
   - Study query patterns for quantity tier matching (BETWEEN queries)
   - Investigate query plan optimization for complex joins

4. **shadcn-vue DataTable Component**
   - Study Tanstack Table Vue integration (used by shadcn-vue)
   - Research column definition patterns (sortable, filterable)
   - Investigate pagination and server-side vs client-side rendering

5. **Pricing Report Generation**
   - Research SQL aggregation patterns for revenue/margin reports
   - Study CSV export formatting (UTF-8 BOM, Excel compatibility)
   - Investigate chart libraries for future visual reports (Chart.js, ApexCharts)

**Research Deliverables**:
- Decision on CSV parser (likely PapaParse for robustness)
- Composable design pattern for price resolution (reactive computed properties)
- Database index strategy (compound indexes on price_list_items, customer_prices)
- DataTable implementation approach (reusable component with slot customization)

---

## Phase 1: Design & Contracts

**Prerequisites**: `research.md` complete

### Data Model (`data-model.md`)

**Entities** (from spec Key Entities section):

1. **price_lists**
   ```sql
   CREATE TABLE price_lists (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     name TEXT NOT NULL,
     description TEXT,
     effective_date_start TEXT,  -- ISO8601 date
     effective_date_end TEXT,    -- ISO8601 date
     is_active INTEGER NOT NULL DEFAULT 1,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     UNIQUE(store_id, name)
   );
   CREATE INDEX idx_price_lists_store_active ON price_lists(store_id, is_active);
   ```

2. **price_list_items**
   ```sql
   CREATE TABLE price_list_items (
     id TEXT PRIMARY KEY,
     price_list_id TEXT NOT NULL REFERENCES price_lists(id),
     product_id TEXT NOT NULL REFERENCES products(id),
     price INTEGER NOT NULL,  -- centavos
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     UNIQUE(price_list_id, product_id)
   );
   CREATE INDEX idx_price_list_items_lookup ON price_list_items(price_list_id, product_id);
   CREATE INDEX idx_price_list_items_product ON price_list_items(product_id);
   ```

3. **quantity_price_tiers**
   ```sql
   CREATE TABLE quantity_price_tiers (
     id TEXT PRIMARY KEY,
     product_id TEXT NOT NULL REFERENCES products(id),
     price_list_id TEXT REFERENCES price_lists(id),  -- NULL = applies to base retail
     min_quantity INTEGER NOT NULL,
     max_quantity INTEGER,  -- NULL = unlimited
     price INTEGER NOT NULL,  -- centavos
     created_at TEXT NOT NULL,
     CHECK (min_quantity > 0),
     CHECK (max_quantity IS NULL OR max_quantity >= min_quantity)
   );
   CREATE INDEX idx_quantity_tiers_product ON quantity_price_tiers(product_id, price_list_id);
   ```

4. **customer_specific_prices**
   ```sql
   CREATE TABLE customer_specific_prices (
     id TEXT PRIMARY KEY,
     customer_id TEXT NOT NULL REFERENCES customers(id),
     product_id TEXT NOT NULL REFERENCES products(id),
     price INTEGER NOT NULL,  -- centavos
     valid_from TEXT,   -- ISO8601 date
     valid_until TEXT,  -- ISO8601 date
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     created_by_user_id TEXT NOT NULL REFERENCES users(id),
     UNIQUE(customer_id, product_id, valid_from)
   );
   CREATE INDEX idx_customer_prices_lookup ON customer_specific_prices(customer_id, product_id);
   ```

5. **customers** (extend existing table)
   ```sql
   ALTER TABLE customers ADD COLUMN default_price_list_id TEXT REFERENCES price_lists(id);
   CREATE INDEX idx_customers_price_list ON customers(default_price_list_id);
   ```

6. **sale_lines** (extend existing table)
   ```sql
   ALTER TABLE sale_lines ADD COLUMN price_list_id TEXT REFERENCES price_lists(id);
   ALTER TABLE sale_lines ADD COLUMN pricing_type TEXT;  -- RETAIL, PRICE_LIST, QUANTITY_BREAK, CUSTOMER_SPECIFIC
   ALTER TABLE sale_lines ADD COLUMN quantity_tier_id TEXT REFERENCES quantity_price_tiers(id);
   ```

**Validation Rules** (from FR requirements):
- Price lists: name required, dates optional, effective_date_end >= effective_date_start
- Price list items: price must be >= 0, product_id must exist
- Quantity tiers: min_quantity > 0, max_quantity >= min_quantity (no overlaps)
- Customer prices: valid_until >= valid_from

**State Transitions**:
- Price lists: active → inactive (soft delete), cannot be deleted if customers assigned
- Price resolution: checks customer-specific → quantity tier → price list → base (precedence order)

### API Contracts (`contracts/`)

**Composables Interface** (`composables.ts`):

```typescript
// composables/usePriceResolution.ts
interface PriceResolutionOptions {
  productId: string
  customerId?: string
  quantity?: number
  priceListId?: string  // Override customer's default price list
}

interface PriceResolutionResult {
  finalPrice: number
  pricingType: 'RETAIL' | 'PRICE_LIST' | 'QUANTITY_BREAK' | 'CUSTOMER_SPECIFIC'
  priceListId?: string
  priceListName?: string
  quantityTierId?: string
  basePrice: number
  breakdown: {
    base: number
    priceListPrice?: number
    quantityPrice?: number
    customerPrice?: number
  }
}

export function usePriceResolution() {
  const resolvePrice: (options: PriceResolutionOptions) => Promise<PriceResolutionResult>
  const resolvePriceSync: (options: PriceResolutionOptions) => PriceResolutionResult  // For reactive computed
  return { resolvePrice, resolvePriceSync }
}

// composables/usePriceListManager.ts
export function usePriceListManager() {
  const priceLists: Ref<PriceList[]>
  const activePriceList: Ref<PriceList | null>

  const fetchPriceLists: () => Promise<void>
  const createPriceList: (data: CreatePriceListInput) => Promise<PriceList>
  const updatePriceList: (id: string, data: UpdatePriceListInput) => Promise<PriceList>
  const deactivatePriceList: (id: string) => Promise<void>
  const assignPriceListToCustomer: (customerId: string, priceListId: string) => Promise<void>

  return { priceLists, activePriceList, fetchPriceLists, createPriceList, updatePriceList, deactivatePriceList, assignPriceListToCustomer }
}

// composables/usePriceListImporter.ts
interface ImportValidationResult {
  valid: boolean
  errors: Array<{ row: number; field: string; message: string }>
  warnings: Array<{ row: number; field: string; message: string }>
  validCount: number
  totalCount: number
}

export function usePriceListImporter() {
  const importProgress: Ref<number>  // 0-100
  const isImporting: Ref<boolean>

  const validateCSV: (file: File) => Promise<ImportValidationResult>
  const importPriceList: (priceListId: string, file: File) => Promise<{ imported: number; skipped: number }>

  return { importProgress, isImporting, validateCSV, importPriceList }
}
```

**Use-Case Signatures** (`use-cases.ts`):

```typescript
// use-cases/pricing/ResolvePriceForProduct.ts
interface ResolvePriceForProductInput {
  productId: string
  customerId?: string
  quantity: number
  priceListId?: string
  effectiveDate?: Date
}

export class ResolvePriceForProduct {
  async execute(input: ResolvePriceForProductInput): Promise<PriceResolutionResult>
}

// use-cases/pricing/ImportPriceListFromCSV.ts
interface ImportPriceListFromCSVInput {
  priceListId: string
  csvData: Array<{ sku: string; price: number }>
  replaceExisting: boolean
}

export class ImportPriceListFromCSV {
  async execute(input: ImportPriceListFromCSVInput): Promise<{ imported: number; skipped: number; errors: string[] }>
}

// use-cases/pricing/GeneratePricingReport.ts
interface GeneratePricingReportInput {
  reportType: 'REVENUE_BY_PRICE_LIST' | 'CUSTOMER_PRICING' | 'NEGATIVE_MARGIN'
  dateFrom: Date
  dateTo: Date
  filters?: { priceListId?: string; customerId?: string }
}

export class GeneratePricingReport {
  async execute(input: GeneratePricingReportInput): Promise<PricingReportResult>
}
```

### Quickstart Guide (`quickstart.md`)

**Developer Setup**:

1. Database migration: Run `013_add_pricing_tables.sql`
2. Install dependencies (if new): None (uses existing Vue, Vite, SQLite stack)
3. Run tests: `npm run test:unit -- --grep "pricing"`
4. Start dev server: `npm run dev`
5. Navigate to `/pricing/price-lists` to access price list management

**Testing**:
- Unit tests: `npm run test:unit -- src/use-cases/pricing`
- E2E tests: `npm run test:e2e -- tests/e2e/price-list-management.spec.ts`

**Key Workflows**:
1. Create price list → Add items (manual or CSV) → Assign to customer
2. Configure quantity breaks → Test with different quantities in register
3. Set customer-specific price → Verify precedence in checkout
4. Generate pricing report → Export to CSV

---

## Phase 2: Tasks (Not Created by /plan)

Phase 2 tasks will be generated by the `/tasks` command based on user stories in `spec.md`. This phase is **NOT** part of the `/plan` command output.

Expected task categories:
- P1: Basic price list assignment to customers
- P2: Quantity-based pricing with auto-tier detection
- P3: Customer-specific pricing agreements
- P4: Price list management UI with CSV import
- P5: Pricing reports and analysis
- Testing: Unit tests, E2E tests for each priority

---

## Implementation Notes

### Reusable Components

**DataTable Component** (`src/components/ui/data-table/`):
- Base component used for: Price Lists table, Price List Items table, Pricing Reports
- Features: Sorting, filtering, pagination, row selection, bulk actions
- Customization via slots: custom columns, action buttons, filters
- Based on Tanstack Table (Vue) + shadcn-vue styling

**Form Components**:
- Reuse existing shadcn-vue forms: Input, Select, DatePicker, Dialog
- Validation with Zod schemas (consistent with project patterns)
- Error handling with Alert components

### Price Resolution Algorithm

**Precedence Order** (per FR-019):
1. Check customer-specific price (customer_specific_prices WHERE customer_id AND product_id AND date BETWEEN valid_from AND valid_until)
2. If none, check quantity tier (quantity_price_tiers WHERE product_id AND price_list_id AND quantity BETWEEN min_quantity AND max_quantity)
3. If none, check price list (price_list_items WHERE price_list_id AND product_id)
4. If none, use base retail price (products.price)

**Caching Strategy**:
- Cache price resolution results in Pinia store for active cart session
- Invalidate cache on price list updates, customer changes, or quantity changes
- Use Vue computed properties for reactive price display

### CSV Import Workflow

1. **Upload**: User selects CSV file (columns: sku, price)
2. **Validation**: Parse CSV, validate SKUs exist, check price format, detect duplicates
3. **Preview**: Show validation results (errors, warnings, success count)
4. **Import**: Bulk insert price_list_items (use SQL transaction for atomicity)
5. **Confirmation**: Display import summary (imported: X, skipped: Y)

**Error Handling**:
- Invalid SKU: Show error, skip row, continue import
- Invalid price: Show error, skip row
- Duplicate SKU in CSV: Show warning, use last occurrence
- Below-cost pricing: Show warning, allow with confirmation

### Performance Optimizations

- **Indexes**: Compound indexes on (price_list_id, product_id), (customer_id, product_id), (product_id, price_list_id)
- **Query Optimization**: Use prepared statements for price resolution (frequently called)
- **Batch Operations**: CSV import uses batch INSERT (500 rows per transaction)
- **Lazy Loading**: Price list items loaded on-demand when editing price list details

---

## Deployment Checklist

- [ ] Database migration 013 applied to production database
- [ ] Price resolution logic tested with edge cases (no price list, expired customer price, overlapping quantity tiers)
- [ ] CSV import tested with large files (500+ products)
- [ ] Pricing reports tested with 30+ days of sales data
- [ ] Permission checks verified (only managers can create price lists)
- [ ] Audit logging verified (custom pricing logged to audit_ledger)
- [ ] BIR compliance verified (price list pricing reflected in invoices)
- [ ] Offline functionality verified (all pricing operations work without network)

---

## References

- **Spec**: [spec.md](./spec.md) - Feature requirements and user stories
- **Constitution**: `.specify/memory/constitution.md` - Core principles
- **Architecture**: `.docs/02-architecture.md` - Layered design, bounded contexts
- **Data Model**: `.docs/03-data-model.md` - Catalog module (products, price_lists, price_list_items)
- **BIR Compliance**: `.docs/06-bir-compliance-ph.md` - Invoice pricing requirements
- **Testing Standards**: `.docs/12-testing-and-quality.md` - Testing requirements