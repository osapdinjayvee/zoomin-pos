# Implementation Plan: Product Catalog

**Branch**: `003-product-catalog` | **Date**: 2026-01-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-product-catalog/spec.md`

## Summary

This feature implements the foundational product catalog system for ZoomIn POS, enabling administrators to create, manage, and organize products with SKUs, barcodes, pricing, costs, categories, brands, and tax classifications. The catalog supports fast barcode scanning at checkout, hierarchical category organization, multiple barcodes per product, and tax-compliant pricing. The system is designed for offline-first operation with local SQLite storage and must support 10,000+ products with sub-200ms search performance.

**Technical Approach**: Layered architecture with Vue 3 components (UI), Pinia composables (state), use-case services (application logic), domain models (business rules), and SQLite repositories (persistence). Product search uses full-text search with fuzzy matching. Barcode scanning leverages indexed lookups for sub-100ms performance. All product data is snapshotted in sale lines to preserve historical accuracy per BIR compliance requirements.

## Technical Context

**Language/Version**: TypeScript 5.x, Vue 3.5+ (Composition API)
**Primary Dependencies**: Pinia (state), Vue Router, shadcn-vue (UI), Vite (build), Vitest (unit tests), Playwright (e2e)
**Storage**: SQLite (better-sqlite3 for Electron desktop, Capacitor SQLite for mobile - Phase 1 focuses on SPA with repository interfaces)
**Testing**: Vitest for unit tests, Playwright for e2e tests
**Target Platform**: Vue 3 SPA (current), Electron desktop + Capacitor mobile (future)
**Project Type**: Single-page application (web) with future multi-platform deployment
**Performance Goals**:
- Product search: <200ms for 10,000 products
- Barcode lookup: <100ms
- Product creation: <1 minute user flow
- 30+ items/minute checkout speed

**Constraints**:
- Offline-first: All product operations must work without internet
- BIR compliance: Product data must be snapshotted in sales for immutability
- No hard deletes: Products with sales history must be deactivated, not deleted
- SKU uniqueness: Enforced at database level per store
- Barcode uniqueness: Global uniqueness across all products

**Scale/Scope**:
- Support 10,000+ products per store
- Unlimited category depth (practical limit: 5 levels)
- Multiple barcodes per product (typical: 1-5)
- Fast cashier operations (keyboard + barcode scanner optimized)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle I: Offline-First
**Status**: PASS
Product catalog stores all data in local SQLite. No internet required for product CRUD, search, or barcode lookup. Products are available for sales transactions offline.

### Principle II: Data Integrity & Auditability
**Status**: PASS
Products snapshot price, name, and tax rate at sale time (stored in sale_lines). Historical sales remain accurate after product updates. Product changes will trigger audit ledger events. No hard deletion of products with transaction history.

### Principle III: Compliance-Oriented (BIR)
**Status**: PASS
Tax classes enable correct VAT/Non-VAT invoice generation. Product data (name, price, tax) is immutably stored in invoice snapshots per BIR requirements. Tax calculation uses product's tax_class_rate for accurate tax amounts.

### Principle IV: Test-Driven Development
**Status**: PASS
Implementation requires unit tests (product CRUD, search, barcode lookup) and e2e tests (product creation flow, barcode scanning, category filtering) before feature completion. Definition of Done includes test coverage.

### Principle V: Extensibility & Modularity
**Status**: PASS
Product catalog is a bounded context (Catalog module). Repository pattern used for database abstraction. Use-case layer isolates business logic. Product barcode scanning uses plugin-style adapter pattern for future hardware integrations.

**Overall Gate**: PASS - All principles satisfied. Proceed with implementation.

## Project Structure

### Documentation (this feature)

```text
specs/003-product-catalog/
├── spec.md              # Feature specification (complete)
├── plan.md              # This file (implementation plan)
├── data-model.md        # Detailed schema design (TBD)
├── contracts/           # API contracts and interfaces (TBD)
│   ├── repositories.ts  # Repository interfaces
│   ├── use-cases.ts     # Use-case interfaces
│   └── composables.ts   # Composable interfaces
└── tasks.md             # Task breakdown (created by /tasks command)
```

### Source Code (repository root)

This is a Vue 3 SPA following layered architecture:

```text
src/
├── components/
│   ├── ui/                          # shadcn-vue base components
│   └── products/                    # Product-specific components
│       ├── ProductForm.vue          # Create/edit product form
│       ├── ProductList.vue          # Product list with search/filters
│       ├── ProductCard.vue          # Product display card
│       ├── BarcodeInput.vue         # Barcode input with scanner support
│       ├── CategoryPicker.vue       # Hierarchical category selector
│       ├── TaxClassPicker.vue       # Tax class dropdown
│       └── ProductDataTable.vue     # Reusable DataTable for products
│
├── composables/
│   ├── products/
│   │   ├── useProductManager.ts     # Product CRUD composable
│   │   ├── useProductSearch.ts      # Product search composable
│   │   ├── useBarcodeScanner.ts     # Barcode scanning composable
│   │   ├── useCategoryManager.ts    # Category CRUD composable
│   │   └── useTaxClassManager.ts    # Tax class CRUD composable
│   └── shared/
│       └── useDataTable.ts          # Reusable DataTable composable
│
├── domain/
│   ├── products/
│   │   ├── entities/
│   │   │   ├── Product.ts           # Product entity
│   │   │   ├── ProductBarcode.ts    # Barcode entity
│   │   │   ├── Category.ts          # Category entity
│   │   │   ├── Brand.ts             # Brand entity
│   │   │   └── TaxClass.ts          # TaxClass entity
│   │   ├── value-objects/
│   │   │   ├── SKU.ts               # SKU value object
│   │   │   ├── Price.ts             # Price value object
│   │   │   └── Margin.ts            # Margin calculation
│   │   └── services/
│   │       ├── ProductValidator.ts  # Product validation rules
│   │       └── PriceCalculator.ts   # Price/margin calculations
│   └── shared/
│       └── ValueObject.ts           # Base value object
│
├── use-cases/
│   └── products/
│       ├── CreateProduct.ts         # Create product use-case
│       ├── UpdateProduct.ts         # Update product use-case
│       ├── DeactivateProduct.ts     # Deactivate product use-case
│       ├── SearchProducts.ts        # Search products use-case
│       ├── GetProductByBarcode.ts   # Barcode lookup use-case
│       ├── ImportProducts.ts        # CSV import use-case (Phase 2)
│       ├── CreateCategory.ts        # Create category use-case
│       ├── CreateBrand.ts           # Create brand use-case
│       └── CreateTaxClass.ts        # Create tax class use-case
│
├── infrastructure/
│   └── repositories/
│       ├── ProductRepository.ts     # Product repository interface
│       ├── CategoryRepository.ts    # Category repository interface
│       ├── BrandRepository.ts       # Brand repository interface
│       ├── TaxClassRepository.ts    # TaxClass repository interface
│       └── sqlite/                  # SQLite implementations (Phase 1B)
│           ├── SqliteProductRepository.ts
│           ├── SqliteCategoryRepository.ts
│           ├── SqliteBrandRepository.ts
│           └── SqliteTaxClassRepository.ts
│
├── stores/
│   └── products/
│       ├── productStore.ts          # Product Pinia store
│       ├── categoryStore.ts         # Category Pinia store
│       ├── brandStore.ts            # Brand Pinia store
│       └── taxClassStore.ts         # TaxClass Pinia store
│
├── views/
│   └── products/
│       ├── ProductsView.vue         # Product list/search page
│       ├── ProductCreateView.vue    # Create product page
│       ├── ProductEditView.vue      # Edit product page
│       ├── CategoriesView.vue       # Category management page
│       ├── BrandsView.vue           # Brand management page
│       └── TaxClassesView.vue       # Tax class management page
│
└── lib/
    └── utils/
        ├── fuzzy-search.ts          # Fuzzy string matching
        ├── barcode-parser.ts        # Barcode format detection
        └── csv-parser.ts            # CSV import parser (Phase 2)

tests/
├── unit/
│   ├── domain/
│   │   └── products/
│   │       ├── Product.spec.ts      # Product entity tests
│   │       ├── SKU.spec.ts          # SKU validation tests
│   │       └── Margin.spec.ts       # Margin calculation tests
│   ├── use-cases/
│   │   └── products/
│   │       ├── CreateProduct.spec.ts
│   │       ├── UpdateProduct.spec.ts
│   │       ├── SearchProducts.spec.ts
│   │       └── GetProductByBarcode.spec.ts
│   └── composables/
│       └── products/
│           ├── useProductManager.spec.ts
│           └── useProductSearch.spec.ts
│
└── e2e/
    └── products/
        ├── product-crud.spec.ts     # Create/edit/deactivate flows
        ├── barcode-scanning.spec.ts # Barcode scanning workflow
        ├── product-search.spec.ts   # Search and filtering
        └── category-mgmt.spec.ts    # Category management

```

**Structure Decision**: Vue 3 SPA with layered architecture following Clean Architecture principles. UI Layer (views/components) → Use-Case Layer (use-cases/) → Domain Layer (domain/) ← Infrastructure Layer (repositories/). This structure supports future Electron/Capacitor deployment by keeping business logic framework-agnostic. Pinia stores coordinate UI state; composables provide reactive access to use-cases.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

N/A - No constitution violations. All principles satisfied.

---

## Phase 0: Research & Technical Decisions

### Database Schema Design

#### Products Table

```sql
CREATE TABLE products (
  id TEXT PRIMARY KEY,                       -- UUID
  store_id TEXT NOT NULL REFERENCES stores(id),
  sku TEXT NOT NULL,                         -- Store-unique identifier
  name TEXT NOT NULL,
  description TEXT,                          -- Optional long description
  category_id TEXT REFERENCES categories(id),
  brand_id TEXT REFERENCES brands(id),
  tax_class_id TEXT NOT NULL REFERENCES tax_classes(id),  -- Required for tax calc
  unit TEXT NOT NULL DEFAULT 'pc',           -- Unit of measure: pc, kg, liter, etc.
  price INTEGER NOT NULL,                    -- Current selling price in centavos (₱100.50 = 10050)
  cost INTEGER NOT NULL DEFAULT 0,           -- Purchase cost in centavos (₱100.50 = 10050)
  is_active INTEGER NOT NULL DEFAULT 1,      -- 0=inactive, 1=active
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                  -- ISO8601 timestamp
  UNIQUE(store_id, sku)                      -- SKU unique per store
);

CREATE INDEX idx_products_store_id ON products(store_id);
CREATE INDEX idx_products_category_id ON products(category_id);
CREATE INDEX idx_products_brand_id ON products(brand_id);
CREATE INDEX idx_products_is_active ON products(is_active);
CREATE INDEX idx_products_name ON products(name);  -- For search performance
```

**Rationale**:
- `id` uses UUID for distributed compatibility (future sync)
- `sku` enforced unique per `store_id` via composite unique constraint
- `tax_class_id` required (NOT NULL) - every product must have tax classification for BIR compliance
- `is_active` uses INTEGER (0/1) for SQLite boolean compatibility
- `price` and `cost` use INTEGER (centavos) for fixed-precision arithmetic - eliminates floating-point rounding errors in financial calculations
- Indexes on `store_id`, `category_id`, `brand_id`, `is_active`, `name` for fast filtering and search
- No `deleted_at` field - products cannot be hard deleted if they have sales history (enforced at application level)

#### Product Barcodes Table

```sql
CREATE TABLE product_barcodes (
  id TEXT PRIMARY KEY,                       -- UUID
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  barcode TEXT NOT NULL,                     -- Barcode string (EAN, UPC, Code128, etc.)
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  UNIQUE(barcode)                            -- Global barcode uniqueness
);

CREATE INDEX idx_product_barcodes_product_id ON product_barcodes(product_id);
CREATE INDEX idx_product_barcodes_barcode ON product_barcodes(barcode);  -- Critical for fast lookup
```

**Rationale**:
- One-to-many relationship: one product can have multiple barcodes
- `UNIQUE(barcode)` ensures global uniqueness - one barcode can only point to one product
- `ON DELETE CASCADE` automatically removes barcodes when product is deleted
- Index on `barcode` is critical for sub-100ms barcode lookup during checkout
- Barcode format validation (EAN-13, UPC, etc.) is optional - system treats all as strings

#### Categories Table

```sql
CREATE TABLE categories (
  id TEXT PRIMARY KEY,                       -- UUID
  store_id TEXT NOT NULL REFERENCES stores(id),
  name TEXT NOT NULL,
  parent_id TEXT REFERENCES categories(id),  -- Self-referencing for hierarchy
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                  -- ISO8601 timestamp
  UNIQUE(store_id, name, parent_id)          -- Prevent duplicate names at same level
);

CREATE INDEX idx_categories_store_id ON categories(store_id);
CREATE INDEX idx_categories_parent_id ON categories(parent_id);
```

**Rationale**:
- Self-referencing `parent_id` enables unlimited hierarchy depth (e.g., Electronics > Computers > Laptops)
- `parent_id` nullable for root categories
- Composite unique constraint `(store_id, name, parent_id)` prevents duplicate category names at the same level
- No depth limit enforced at DB level; UI should handle deep hierarchies gracefully

#### Brands Table

```sql
CREATE TABLE brands (
  id TEXT PRIMARY KEY,                       -- UUID
  store_id TEXT NOT NULL REFERENCES stores(id),
  name TEXT NOT NULL,
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                  -- ISO8601 timestamp
  UNIQUE(store_id, name)                     -- Brand name unique per store
);

CREATE INDEX idx_brands_store_id ON brands(store_id);
```

**Rationale**:
- Simple entity: just name and store scoping
- `UNIQUE(store_id, name)` prevents duplicate brand names per store
- Optional relationship: products can have NULL `brand_id`

#### Tax Classes Table

```sql
CREATE TABLE tax_classes (
  id TEXT PRIMARY KEY,                       -- UUID
  store_id TEXT NOT NULL REFERENCES stores(id),
  code TEXT NOT NULL,                        -- VAT, VAT_EXEMPT, ZERO_RATED, NON_VAT
  rate REAL NOT NULL,                        -- Tax rate as decimal: 0.12 for 12% VAT
  display_name TEXT NOT NULL,                -- Human-readable: "VAT 12%", "VAT Exempt"
  created_at TEXT NOT NULL,                  -- ISO8601 timestamp
  updated_at TEXT NOT NULL,                  -- ISO8601 timestamp
  UNIQUE(store_id, code)                     -- Code unique per store
);

CREATE INDEX idx_tax_classes_store_id ON tax_classes(store_id);
```

**Rationale**:
- `code` is machine-readable identifier (e.g., "VAT", "VAT_EXEMPT")
- `rate` is decimal (0.12 = 12%) for precise tax calculations
- `display_name` is human-readable for UI display
- Multiple tax classes can coexist (e.g., "VAT 12%", "VAT 15%" when rate changes)
- Products reference `tax_class_id` (required) for automatic tax calculation

### TypeScript Domain Models

#### Product Entity

```typescript
// src/domain/products/entities/Product.ts

import { SKU } from '../value-objects/SKU'
import { Price } from '../value-objects/Price'
import { Margin } from '../value-objects/Margin'

export interface ProductProps {
  id: string
  storeId: string
  sku: SKU
  name: string
  description?: string
  categoryId?: string
  brandId?: string
  taxClassId: string
  unit: string
  price: Price
  cost: Price
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export class Product {
  private constructor(private props: ProductProps) {}

  static create(props: Omit<ProductProps, 'id' | 'createdAt' | 'updatedAt'>): Product {
    return new Product({
      ...props,
      id: crypto.randomUUID(),
      createdAt: new Date(),
      updatedAt: new Date(),
    })
  }

  static fromPersistence(props: ProductProps): Product {
    return new Product(props)
  }

  get id(): string {
    return this.props.id
  }

  get storeId(): string {
    return this.props.storeId
  }

  get sku(): SKU {
    return this.props.sku
  }

  get name(): string {
    return this.props.name
  }

  get description(): string | undefined {
    return this.props.description
  }

  get categoryId(): string | undefined {
    return this.props.categoryId
  }

  get brandId(): string | undefined {
    return this.props.brandId
  }

  get taxClassId(): string {
    return this.props.taxClassId
  }

  get unit(): string {
    return this.props.unit
  }

  get price(): Price {
    return this.props.price
  }

  get cost(): Price {
    return this.props.cost
  }

  get isActive(): boolean {
    return this.props.isActive
  }

  get createdAt(): Date {
    return this.props.createdAt
  }

  get updatedAt(): Date {
    return this.props.updatedAt
  }

  // Computed properties
  get margin(): Margin {
    return Margin.calculate(this.props.price, this.props.cost)
  }

  // Business methods
  updatePrice(newPrice: Price): void {
    this.props.price = newPrice
    this.props.updatedAt = new Date()
  }

  updateCost(newCost: Price): void {
    this.props.cost = newCost
    this.props.updatedAt = new Date()
  }

  updateDetails(updates: {
    name?: string
    description?: string
    categoryId?: string
    brandId?: string
    taxClassId?: string
    unit?: string
  }): void {
    if (updates.name !== undefined) this.props.name = updates.name
    if (updates.description !== undefined) this.props.description = updates.description
    if (updates.categoryId !== undefined) this.props.categoryId = updates.categoryId
    if (updates.brandId !== undefined) this.props.brandId = updates.brandId
    if (updates.taxClassId !== undefined) this.props.taxClassId = updates.taxClassId
    if (updates.unit !== undefined) this.props.unit = updates.unit
    this.props.updatedAt = new Date()
  }

  activate(): void {
    this.props.isActive = true
    this.props.updatedAt = new Date()
  }

  deactivate(): void {
    this.props.isActive = false
    this.props.updatedAt = new Date()
  }

  // Serialization
  toPersistence(): Record<string, any> {
    return {
      id: this.props.id,
      store_id: this.props.storeId,
      sku: this.props.sku.value,
      name: this.props.name,
      description: this.props.description ?? null,
      category_id: this.props.categoryId ?? null,
      brand_id: this.props.brandId ?? null,
      tax_class_id: this.props.taxClassId,
      unit: this.props.unit,
      price: this.props.price.amount,
      cost: this.props.cost.amount,
      is_active: this.props.isActive ? 1 : 0,
      created_at: this.props.createdAt.toISOString(),
      updated_at: this.props.updatedAt.toISOString(),
    }
  }
}
```

#### SKU Value Object

```typescript
// src/domain/products/value-objects/SKU.ts

export class SKU {
  private constructor(private readonly _value: string) {}

  static create(value: string): SKU {
    const trimmed = value.trim()

    if (!trimmed) {
      throw new Error('SKU cannot be empty')
    }

    if (trimmed.length > 50) {
      throw new Error('SKU cannot exceed 50 characters')
    }

    // Allow alphanumeric, hyphens, underscores
    if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
      throw new Error('SKU can only contain letters, numbers, hyphens, and underscores')
    }

    return new SKU(trimmed.toUpperCase())
  }

  get value(): string {
    return this._value
  }

  equals(other: SKU): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }
}
```

#### Price Value Object

```typescript
// src/domain/products/value-objects/Price.ts

export class Price {
  private constructor(private readonly _amount: number) {}

  static create(amount: number): Price {
    if (amount < 0) {
      throw new Error('Price cannot be negative')
    }

    if (!Number.isFinite(amount)) {
      throw new Error('Price must be a finite number')
    }

    // Round to 2 decimal places for currency
    const rounded = Math.round(amount * 100) / 100

    return new Price(rounded)
  }

  static zero(): Price {
    return new Price(0)
  }

  get amount(): number {
    return this._amount
  }

  add(other: Price): Price {
    return Price.create(this._amount + other._amount)
  }

  subtract(other: Price): Price {
    return Price.create(this._amount - other._amount)
  }

  multiply(factor: number): Price {
    return Price.create(this._amount * factor)
  }

  equals(other: Price): boolean {
    return this._amount === other._amount
  }

  isGreaterThan(other: Price): boolean {
    return this._amount > other._amount
  }

  format(currency: string = 'PHP'): string {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: currency,
    }).format(this._amount)
  }

  toString(): string {
    return this._amount.toFixed(2)
  }
}
```

#### Margin Value Object

```typescript
// src/domain/products/value-objects/Margin.ts

import { Price } from './Price'

export class Margin {
  private constructor(
    private readonly _percentage: number,
    private readonly _profit: Price
  ) {}

  static calculate(price: Price, cost: Price): Margin {
    if (price.amount === 0) {
      return new Margin(0, Price.zero())
    }

    const profit = price.subtract(cost)
    const percentage = (profit.amount / price.amount) * 100

    return new Margin(percentage, profit)
  }

  get percentage(): number {
    return this._percentage
  }

  get profit(): Price {
    return this._profit
  }

  format(): string {
    return `${this._percentage.toFixed(2)}%`
  }

  toString(): string {
    return this.format()
  }
}
```

#### Product Barcode Entity

```typescript
// src/domain/products/entities/ProductBarcode.ts

export interface ProductBarcodeProps {
  id: string
  productId: string
  barcode: string
  createdAt: Date
}

export class ProductBarcode {
  private constructor(private props: ProductBarcodeProps) {}

  static create(productId: string, barcode: string): ProductBarcode {
    const trimmed = barcode.trim()

    if (!trimmed) {
      throw new Error('Barcode cannot be empty')
    }

    return new ProductBarcode({
      id: crypto.randomUUID(),
      productId,
      barcode: trimmed,
      createdAt: new Date(),
    })
  }

  static fromPersistence(props: ProductBarcodeProps): ProductBarcode {
    return new ProductBarcode(props)
  }

  get id(): string {
    return this.props.id
  }

  get productId(): string {
    return this.props.productId
  }

  get barcode(): string {
    return this.props.barcode
  }

  get createdAt(): Date {
    return this.props.createdAt
  }

  toPersistence(): Record<string, any> {
    return {
      id: this.props.id,
      product_id: this.props.productId,
      barcode: this.props.barcode,
      created_at: this.props.createdAt.toISOString(),
    }
  }
}
```

#### Category Entity

```typescript
// src/domain/products/entities/Category.ts

export interface CategoryProps {
  id: string
  storeId: string
  name: string
  parentId?: string
  createdAt: Date
  updatedAt: Date
}

export class Category {
  private constructor(private props: CategoryProps) {}

  static create(props: Omit<CategoryProps, 'id' | 'createdAt' | 'updatedAt'>): Category {
    const trimmed = props.name.trim()

    if (!trimmed) {
      throw new Error('Category name cannot be empty')
    }

    return new Category({
      ...props,
      name: trimmed,
      id: crypto.randomUUID(),
      createdAt: new Date(),
      updatedAt: new Date(),
    })
  }

  static fromPersistence(props: CategoryProps): Category {
    return new Category(props)
  }

  get id(): string {
    return this.props.id
  }

  get storeId(): string {
    return this.props.storeId
  }

  get name(): string {
    return this.props.name
  }

  get parentId(): string | undefined {
    return this.props.parentId
  }

  get createdAt(): Date {
    return this.props.createdAt
  }

  get updatedAt(): Date {
    return this.props.updatedAt
  }

  updateName(newName: string): void {
    const trimmed = newName.trim()
    if (!trimmed) {
      throw new Error('Category name cannot be empty')
    }
    this.props.name = trimmed
    this.props.updatedAt = new Date()
  }

  toPersistence(): Record<string, any> {
    return {
      id: this.props.id,
      store_id: this.props.storeId,
      name: this.props.name,
      parent_id: this.props.parentId ?? null,
      created_at: this.props.createdAt.toISOString(),
      updated_at: this.props.updatedAt.toISOString(),
    }
  }
}
```

#### Brand Entity

```typescript
// src/domain/products/entities/Brand.ts

export interface BrandProps {
  id: string
  storeId: string
  name: string
  createdAt: Date
  updatedAt: Date
}

export class Brand {
  private constructor(private props: BrandProps) {}

  static create(props: Omit<BrandProps, 'id' | 'createdAt' | 'updatedAt'>): Brand {
    const trimmed = props.name.trim()

    if (!trimmed) {
      throw new Error('Brand name cannot be empty')
    }

    return new Brand({
      ...props,
      name: trimmed,
      id: crypto.randomUUID(),
      createdAt: new Date(),
      updatedAt: new Date(),
    })
  }

  static fromPersistence(props: BrandProps): Brand {
    return new Brand(props)
  }

  get id(): string {
    return this.props.id
  }

  get storeId(): string {
    return this.props.storeId
  }

  get name(): string {
    return this.props.name
  }

  get createdAt(): Date {
    return this.props.createdAt
  }

  get updatedAt(): Date {
    return this.props.updatedAt
  }

  updateName(newName: string): void {
    const trimmed = newName.trim()
    if (!trimmed) {
      throw new Error('Brand name cannot be empty')
    }
    this.props.name = trimmed
    this.props.updatedAt = new Date()
  }

  toPersistence(): Record<string, any> {
    return {
      id: this.props.id,
      store_id: this.props.storeId,
      name: this.props.name,
      created_at: this.props.createdAt.toISOString(),
      updated_at: this.props.updatedAt.toISOString(),
    }
  }
}
```

#### Tax Class Entity

```typescript
// src/domain/products/entities/TaxClass.ts

export interface TaxClassProps {
  id: string
  storeId: string
  code: string
  rate: number
  displayName: string
  createdAt: Date
  updatedAt: Date
}

export class TaxClass {
  private constructor(private props: TaxClassProps) {}

  static create(props: Omit<TaxClassProps, 'id' | 'createdAt' | 'updatedAt'>): TaxClass {
    if (!props.code.trim()) {
      throw new Error('Tax class code cannot be empty')
    }

    if (!props.displayName.trim()) {
      throw new Error('Tax class display name cannot be empty')
    }

    if (props.rate < 0 || props.rate > 1) {
      throw new Error('Tax rate must be between 0 and 1 (0% to 100%)')
    }

    return new TaxClass({
      ...props,
      code: props.code.trim().toUpperCase(),
      displayName: props.displayName.trim(),
      id: crypto.randomUUID(),
      createdAt: new Date(),
      updatedAt: new Date(),
    })
  }

  static fromPersistence(props: TaxClassProps): TaxClass {
    return new TaxClass(props)
  }

  get id(): string {
    return this.props.id
  }

  get storeId(): string {
    return this.props.storeId
  }

  get code(): string {
    return this.props.code
  }

  get rate(): number {
    return this.props.rate
  }

  get displayName(): string {
    return this.props.displayName
  }

  get createdAt(): Date {
    return this.props.createdAt
  }

  get updatedAt(): Date {
    return this.props.updatedAt
  }

  calculateTaxAmount(price: number): number {
    // Tax-inclusive calculation: tax_amount = (price / (1 + rate)) * rate
    return (price / (1 + this.props.rate)) * this.props.rate
  }

  updateRate(newRate: number): void {
    if (newRate < 0 || newRate > 1) {
      throw new Error('Tax rate must be between 0 and 1 (0% to 100%)')
    }
    this.props.rate = newRate
    this.props.updatedAt = new Date()
  }

  toPersistence(): Record<string, any> {
    return {
      id: this.props.id,
      store_id: this.props.storeId,
      code: this.props.code,
      rate: this.props.rate,
      display_name: this.props.displayName,
      created_at: this.props.createdAt.toISOString(),
      updated_at: this.props.updatedAt.toISOString(),
    }
  }
}
```

### Repository Interfaces

```typescript
// src/infrastructure/repositories/ProductRepository.ts

import { Product } from '@/domain/products/entities/Product'
import { ProductBarcode } from '@/domain/products/entities/ProductBarcode'

export interface ProductSearchCriteria {
  storeId: string
  query?: string           // Search name, SKU, or description
  categoryId?: string
  brandId?: string
  isActive?: boolean
  limit?: number
  offset?: number
}

export interface ProductSearchResult {
  products: Product[]
  total: number
}

export interface ProductRepository {
  // Product CRUD
  create(product: Product): Promise<void>
  update(product: Product): Promise<void>
  findById(id: string): Promise<Product | null>
  findBySku(storeId: string, sku: string): Promise<Product | null>
  search(criteria: ProductSearchCriteria): Promise<ProductSearchResult>
  hasSalesHistory(productId: string): Promise<boolean>

  // Barcode operations
  addBarcode(barcode: ProductBarcode): Promise<void>
  removeBarcode(barcodeId: string): Promise<void>
  findByBarcode(barcode: string): Promise<Product | null>
  getProductBarcodes(productId: string): Promise<ProductBarcode[]>
}
```

```typescript
// src/infrastructure/repositories/CategoryRepository.ts

import { Category } from '@/domain/products/entities/Category'

export interface CategoryRepository {
  create(category: Category): Promise<void>
  update(category: Category): Promise<void>
  findById(id: string): Promise<Category | null>
  findByStoreId(storeId: string): Promise<Category[]>
  findByParentId(parentId: string | null): Promise<Category[]>
  getHierarchy(storeId: string): Promise<Category[]>
}
```

```typescript
// src/infrastructure/repositories/BrandRepository.ts

import { Brand } from '@/domain/products/entities/Brand'

export interface BrandRepository {
  create(brand: Brand): Promise<void>
  update(brand: Brand): Promise<void>
  findById(id: string): Promise<Brand | null>
  findByStoreId(storeId: string): Promise<Brand[]>
}
```

```typescript
// src/infrastructure/repositories/TaxClassRepository.ts

import { TaxClass } from '@/domain/products/entities/TaxClass'

export interface TaxClassRepository {
  create(taxClass: TaxClass): Promise<void>
  update(taxClass: TaxClass): Promise<void>
  findById(id: string): Promise<TaxClass | null>
  findByCode(storeId: string, code: string): Promise<TaxClass | null>
  findByStoreId(storeId: string): Promise<TaxClass[]>
}
```

### Use-Cases

#### CreateProduct

```typescript
// src/use-cases/products/CreateProduct.ts

import { Product } from '@/domain/products/entities/Product'
import { ProductBarcode } from '@/domain/products/entities/ProductBarcode'
import { SKU } from '@/domain/products/value-objects/SKU'
import { Price } from '@/domain/products/value-objects/Price'
import { ProductRepository } from '@/infrastructure/repositories/ProductRepository'

export interface CreateProductRequest {
  storeId: string
  sku: string
  name: string
  description?: string
  categoryId?: string
  brandId?: string
  taxClassId: string
  unit: string
  price: number
  cost: number
  barcodes?: string[]  // Optional initial barcodes
}

export interface CreateProductResponse {
  product: Product
  barcodes: ProductBarcode[]
}

export class CreateProduct {
  constructor(private productRepository: ProductRepository) {}

  async execute(request: CreateProductRequest): Promise<CreateProductResponse> {
    // Validate SKU uniqueness
    const existingProduct = await this.productRepository.findBySku(
      request.storeId,
      request.sku
    )

    if (existingProduct) {
      throw new Error(`SKU already exists: ${request.sku}`)
    }

    // Create product entity
    const product = Product.create({
      storeId: request.storeId,
      sku: SKU.create(request.sku),
      name: request.name.trim(),
      description: request.description?.trim(),
      categoryId: request.categoryId,
      brandId: request.brandId,
      taxClassId: request.taxClassId,
      unit: request.unit,
      price: Price.create(request.price),
      cost: Price.create(request.cost),
      isActive: true,
    })

    // Save product
    await this.productRepository.create(product)

    // Create barcodes if provided
    const barcodes: ProductBarcode[] = []
    if (request.barcodes && request.barcodes.length > 0) {
      for (const barcodeValue of request.barcodes) {
        // Check barcode uniqueness
        const existingByBarcode = await this.productRepository.findByBarcode(barcodeValue)
        if (existingByBarcode) {
          throw new Error(`Barcode already exists: ${barcodeValue}`)
        }

        const barcode = ProductBarcode.create(product.id, barcodeValue)
        await this.productRepository.addBarcode(barcode)
        barcodes.push(barcode)
      }
    }

    return { product, barcodes }
  }
}
```

#### UpdateProduct

```typescript
// src/use-cases/products/UpdateProduct.ts

import { Price } from '@/domain/products/value-objects/Price'
import { ProductRepository } from '@/infrastructure/repositories/ProductRepository'

export interface UpdateProductRequest {
  productId: string
  name?: string
  description?: string
  categoryId?: string
  brandId?: string
  taxClassId?: string
  unit?: string
  price?: number
  cost?: number
}

export class UpdateProduct {
  constructor(private productRepository: ProductRepository) {}

  async execute(request: UpdateProductRequest): Promise<void> {
    const product = await this.productRepository.findById(request.productId)

    if (!product) {
      throw new Error(`Product not found: ${request.productId}`)
    }

    // Update details (name, description, category, brand, tax class, unit)
    product.updateDetails({
      name: request.name,
      description: request.description,
      categoryId: request.categoryId,
      brandId: request.brandId,
      taxClassId: request.taxClassId,
      unit: request.unit,
    })

    // Update price if provided
    if (request.price !== undefined) {
      product.updatePrice(Price.create(request.price))
    }

    // Update cost if provided
    if (request.cost !== undefined) {
      product.updateCost(Price.create(request.cost))
    }

    await this.productRepository.update(product)
  }
}
```

#### DeactivateProduct

```typescript
// src/use-cases/products/DeactivateProduct.ts

import { ProductRepository } from '@/infrastructure/repositories/ProductRepository'

export interface DeactivateProductRequest {
  productId: string
}

export class DeactivateProduct {
  constructor(private productRepository: ProductRepository) {}

  async execute(request: DeactivateProductRequest): Promise<void> {
    const product = await this.productRepository.findById(request.productId)

    if (!product) {
      throw new Error(`Product not found: ${request.productId}`)
    }

    product.deactivate()
    await this.productRepository.update(product)
  }
}
```

#### SearchProducts

```typescript
// src/use-cases/products/SearchProducts.ts

import { Product } from '@/domain/products/entities/Product'
import {
  ProductRepository,
  ProductSearchCriteria,
  ProductSearchResult
} from '@/infrastructure/repositories/ProductRepository'

export interface SearchProductsRequest {
  storeId: string
  query?: string
  categoryId?: string
  brandId?: string
  isActive?: boolean
  limit?: number
  offset?: number
}

export class SearchProducts {
  constructor(private productRepository: ProductRepository) {}

  async execute(request: SearchProductsRequest): Promise<ProductSearchResult> {
    const criteria: ProductSearchCriteria = {
      storeId: request.storeId,
      query: request.query?.trim(),
      categoryId: request.categoryId,
      brandId: request.brandId,
      isActive: request.isActive,
      limit: request.limit ?? 50,
      offset: request.offset ?? 0,
    }

    return await this.productRepository.search(criteria)
  }
}
```

#### GetProductByBarcode

```typescript
// src/use-cases/products/GetProductByBarcode.ts

import { Product } from '@/domain/products/entities/Product'
import { ProductRepository } from '@/infrastructure/repositories/ProductRepository'

export interface GetProductByBarcodeRequest {
  barcode: string
}

export class GetProductByBarcode {
  constructor(private productRepository: ProductRepository) {}

  async execute(request: GetProductByBarcodeRequest): Promise<Product | null> {
    const trimmed = request.barcode.trim()

    if (!trimmed) {
      throw new Error('Barcode cannot be empty')
    }

    return await this.productRepository.findByBarcode(trimmed)
  }
}
```

### Composables

#### useProductManager

```typescript
// src/composables/products/useProductManager.ts

import { ref, computed } from 'vue'
import { Product } from '@/domain/products/entities/Product'
import { CreateProduct, CreateProductRequest } from '@/use-cases/products/CreateProduct'
import { UpdateProduct, UpdateProductRequest } from '@/use-cases/products/UpdateProduct'
import { DeactivateProduct } from '@/use-cases/products/DeactivateProduct'
import { productRepository } from '@/infrastructure/repositories/sqlite/SqliteProductRepository'

export function useProductManager() {
  const loading = ref(false)
  const error = ref<string | null>(null)
  const currentProduct = ref<Product | null>(null)

  const createProductUseCase = new CreateProduct(productRepository)
  const updateProductUseCase = new UpdateProduct(productRepository)
  const deactivateProductUseCase = new DeactivateProduct(productRepository)

  const createProduct = async (request: CreateProductRequest) => {
    loading.value = true
    error.value = null

    try {
      const result = await createProductUseCase.execute(request)
      currentProduct.value = result.product
      return result
    } catch (e: any) {
      error.value = e.message
      throw e
    } finally {
      loading.value = false
    }
  }

  const updateProduct = async (request: UpdateProductRequest) => {
    loading.value = true
    error.value = null

    try {
      await updateProductUseCase.execute(request)

      // Refresh current product
      if (currentProduct.value?.id === request.productId) {
        currentProduct.value = await productRepository.findById(request.productId)
      }
    } catch (e: any) {
      error.value = e.message
      throw e
    } finally {
      loading.value = false
    }
  }

  const deactivateProduct = async (productId: string) => {
    loading.value = true
    error.value = null

    try {
      await deactivateProductUseCase.execute({ productId })

      if (currentProduct.value?.id === productId) {
        currentProduct.value = await productRepository.findById(productId)
      }
    } catch (e: any) {
      error.value = e.message
      throw e
    } finally {
      loading.value = false
    }
  }

  const loadProduct = async (productId: string) => {
    loading.value = true
    error.value = null

    try {
      currentProduct.value = await productRepository.findById(productId)
    } catch (e: any) {
      error.value = e.message
      throw e
    } finally {
      loading.value = false
    }
  }

  return {
    loading: computed(() => loading.value),
    error: computed(() => error.value),
    currentProduct: computed(() => currentProduct.value),
    createProduct,
    updateProduct,
    deactivateProduct,
    loadProduct,
  }
}
```

#### useProductSearch

```typescript
// src/composables/products/useProductSearch.ts

import { ref, computed } from 'vue'
import { Product } from '@/domain/products/entities/Product'
import { SearchProducts, SearchProductsRequest } from '@/use-cases/products/SearchProducts'
import { productRepository } from '@/infrastructure/repositories/sqlite/SqliteProductRepository'

export function useProductSearch() {
  const loading = ref(false)
  const error = ref<string | null>(null)
  const products = ref<Product[]>([])
  const total = ref(0)

  const searchUseCase = new SearchProducts(productRepository)

  const search = async (request: SearchProductsRequest) => {
    loading.value = true
    error.value = null

    try {
      const result = await searchUseCase.execute(request)
      products.value = result.products
      total.value = result.total
    } catch (e: any) {
      error.value = e.message
      throw e
    } finally {
      loading.value = false
    }
  }

  const reset = () => {
    products.value = []
    total.value = 0
    error.value = null
  }

  return {
    loading: computed(() => loading.value),
    error: computed(() => error.value),
    products: computed(() => products.value),
    total: computed(() => total.value),
    search,
    reset,
  }
}
```

#### useBarcodeScanner

```typescript
// src/composables/products/useBarcodeScanner.ts

import { ref, computed, onMounted, onUnmounted } from 'vue'
import { Product } from '@/domain/products/entities/Product'
import { GetProductByBarcode } from '@/use-cases/products/GetProductByBarcode'
import { productRepository } from '@/infrastructure/repositories/sqlite/SqliteProductRepository'

export interface BarcodeScannerOptions {
  onScan?: (product: Product | null) => void
  onError?: (error: string) => void
  minLength?: number  // Minimum barcode length (default: 3)
  timeout?: number    // Time to wait for full barcode input (ms, default: 100)
}

export function useBarcodeScanner(options: BarcodeScannerOptions = {}) {
  const scanning = ref(false)
  const lastScannedProduct = ref<Product | null>(null)
  const error = ref<string | null>(null)

  const getProductUseCase = new GetProductByBarcode(productRepository)

  let barcodeBuffer = ''
  let barcodeTimeout: number | null = null

  const scanBarcode = async (barcode: string) => {
    scanning.value = true
    error.value = null

    try {
      const product = await getProductUseCase.execute({ barcode })
      lastScannedProduct.value = product

      if (!product) {
        error.value = `Barcode not found: ${barcode}`
        options.onError?.(error.value)
      } else {
        options.onScan?.(product)
      }

      return product
    } catch (e: any) {
      error.value = e.message
      options.onError?.(error.value)
      throw e
    } finally {
      scanning.value = false
    }
  }

  const handleKeyPress = (event: KeyboardEvent) => {
    // Ignore if focused on input/textarea (prevent interference with manual input)
    const target = event.target as HTMLElement
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
      return
    }

    // Enter key completes barcode scan
    if (event.key === 'Enter' && barcodeBuffer.length > 0) {
      if (barcodeTimeout) {
        clearTimeout(barcodeTimeout)
      }

      const barcode = barcodeBuffer
      barcodeBuffer = ''

      if (barcode.length >= (options.minLength ?? 3)) {
        scanBarcode(barcode)
      }

      return
    }

    // Alphanumeric keys add to buffer
    if (/^[a-zA-Z0-9]$/.test(event.key)) {
      barcodeBuffer += event.key

      // Reset timeout
      if (barcodeTimeout) {
        clearTimeout(barcodeTimeout)
      }

      // Auto-submit after timeout
      barcodeTimeout = window.setTimeout(() => {
        if (barcodeBuffer.length >= (options.minLength ?? 3)) {
          const barcode = barcodeBuffer
          barcodeBuffer = ''
          scanBarcode(barcode)
        } else {
          barcodeBuffer = ''
        }
      }, options.timeout ?? 100)
    }
  }

  onMounted(() => {
    document.addEventListener('keypress', handleKeyPress)
  })

  onUnmounted(() => {
    document.removeEventListener('keypress', handleKeyPress)
    if (barcodeTimeout) {
      clearTimeout(barcodeTimeout)
    }
  })

  return {
    scanning: computed(() => scanning.value),
    error: computed(() => error.value),
    lastScannedProduct: computed(() => lastScannedProduct.value),
    scanBarcode,
  }
}
```

### Product Search Algorithm

**Strategy**: Multi-stage search with ranking

1. **Exact Match Stage** (Highest Priority)
   - Exact SKU match
   - Exact barcode match
   - Exact name match (case-insensitive)

2. **Prefix Match Stage** (High Priority)
   - Name starts with query
   - SKU starts with query
   - Description starts with query

3. **Contains Match Stage** (Medium Priority)
   - Name contains query
   - SKU contains query
   - Description contains query

4. **Fuzzy Match Stage** (Low Priority - Optional Phase 2)
   - Levenshtein distance for typo tolerance
   - Token-based matching (individual words)

**SQL Implementation** (simplified):

```sql
-- Stage 1: Exact matches
SELECT * FROM products
WHERE store_id = ?
  AND is_active = 1
  AND (
    LOWER(sku) = LOWER(?)
    OR LOWER(name) = LOWER(?)
    OR id IN (SELECT product_id FROM product_barcodes WHERE barcode = ?)
  )

UNION

-- Stage 2: Prefix matches
SELECT * FROM products
WHERE store_id = ?
  AND is_active = 1
  AND (
    LOWER(name) LIKE LOWER(?) || '%'
    OR LOWER(sku) LIKE LOWER(?) || '%'
  )

UNION

-- Stage 3: Contains matches
SELECT * FROM products
WHERE store_id = ?
  AND is_active = 1
  AND (
    LOWER(name) LIKE '%' || LOWER(?) || '%'
    OR LOWER(sku) LIKE '%' || LOWER(?) || '%'
    OR LOWER(description) LIKE '%' || LOWER(?) || '%'
  )

ORDER BY
  -- Exact match first
  CASE
    WHEN LOWER(sku) = LOWER(?) THEN 1
    WHEN LOWER(name) = LOWER(?) THEN 2
    WHEN id IN (SELECT product_id FROM product_barcodes WHERE barcode = ?) THEN 3
    WHEN LOWER(name) LIKE LOWER(?) || '%' THEN 4
    WHEN LOWER(sku) LIKE LOWER(?) || '%' THEN 5
    ELSE 6
  END,
  name ASC

LIMIT ? OFFSET ?
```

**Performance Considerations**:
- Indexes on `name`, `sku`, and `barcode` (product_barcodes table) for fast lookups
- LIMIT/OFFSET pagination to prevent large result sets
- Consider full-text search (FTS5) for Phase 2 if search performance degrades with large catalogs

### Barcode Scanning Integration

**Hardware Support**:
- USB barcode scanners (keyboard wedge mode) - emit keypress events
- Bluetooth scanners (mobile) - same keyboard wedge behavior
- Camera-based scanning (future) - requires separate library

**Barcode Detection Strategy**:
1. Listen for rapid keypress sequences (10-50ms between characters)
2. Buffer characters until Enter key or timeout
3. Validate minimum length (3+ characters)
4. Query `product_barcodes` table for match
5. Return product or error

**Performance Target**: <100ms from barcode scan to product identified

**Example barcode formats supported** (as strings):
- EAN-13: 13 digits (e.g., "8888888888888")
- UPC-A: 12 digits (e.g., "123456789012")
- Code128: alphanumeric (e.g., "COKE500")
- QR codes: any string (e.g., "PROD-12345")

No format validation enforced - system treats all as strings.

### CSV Import Validation (Phase 2)

**CSV Format**:
```csv
sku,name,description,category,brand,tax_class,unit,price,cost,barcode1,barcode2,barcode3
SHIRT-001,Plain T-Shirt,Cotton t-shirt,Apparel,Generic,VAT,pc,299,150,8888888888888,SHIRT001,
```

**Validation Rules**:
1. Required fields: sku, name, tax_class, unit, price, cost
2. SKU uniqueness validation (check existing products)
3. Barcode uniqueness validation (check existing barcodes)
4. Tax class existence validation (must exist in database)
5. Category/brand lookup by name (create if not exists option)
6. Price/cost numeric validation (>= 0)
7. Duplicate SKU within CSV validation

**Import Strategy**:
- Dry-run mode: validate all rows, report errors, no database changes
- Import mode: transaction-based, rollback on any error
- Progress reporting: show row count, success/error status

**Error Handling**:
- Row-level error reporting with line numbers
- Continue validation after first error (report all errors)
- Transaction rollback on import failure

---

## Phase 1: Core Implementation

### UI Components

#### ProductForm.vue

```vue
<!-- src/components/products/ProductForm.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useProductManager } from '@/composables/products/useProductManager'
import { useCategoryManager } from '@/composables/products/useCategoryManager'
import { useTaxClassManager } from '@/composables/products/useTaxClassManager'
import type { Product } from '@/domain/products/entities/Product'

interface Props {
  product?: Product
  storeId: string
}

interface Emits {
  (e: 'submit', data: any): void
  (e: 'cancel'): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

// Form state
const form = ref({
  sku: props.product?.sku.value ?? '',
  name: props.product?.name ?? '',
  description: props.product?.description ?? '',
  categoryId: props.product?.categoryId ?? '',
  brandId: props.product?.brandId ?? '',
  taxClassId: props.product?.taxClassId ?? '',
  unit: props.product?.unit ?? 'pc',
  price: props.product?.price.amount ?? 0,
  cost: props.product?.cost.amount ?? 0,
  barcodes: [] as string[],
})

// Load categories and tax classes
const { categories } = useCategoryManager()
const { taxClasses } = useTaxClassManager()

const isEditMode = computed(() => !!props.product)

const handleSubmit = () => {
  emit('submit', {
    ...form.value,
    storeId: props.storeId,
    productId: props.product?.id,
  })
}

const handleCancel = () => {
  emit('cancel')
}
</script>

<template>
  <form @submit.prevent="handleSubmit" class="space-y-6">
    <!-- SKU -->
    <div class="space-y-2">
      <Label for="sku">SKU *</Label>
      <Input
        id="sku"
        v-model="form.sku"
        placeholder="e.g., SHIRT-001"
        :disabled="isEditMode"
        required
      />
      <p class="text-sm text-muted-foreground">
        Unique product identifier (cannot be changed after creation)
      </p>
    </div>

    <!-- Name -->
    <div class="space-y-2">
      <Label for="name">Product Name *</Label>
      <Input
        id="name"
        v-model="form.name"
        placeholder="e.g., Plain T-Shirt"
        required
      />
    </div>

    <!-- Description -->
    <div class="space-y-2">
      <Label for="description">Description</Label>
      <Textarea
        id="description"
        v-model="form.description"
        placeholder="Product description..."
        rows="3"
      />
    </div>

    <!-- Category -->
    <div class="space-y-2">
      <Label for="category">Category</Label>
      <Select v-model="form.categoryId">
        <SelectTrigger>
          <SelectValue placeholder="Select category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem
            v-for="category in categories"
            :key="category.id"
            :value="category.id"
          >
            {{ category.name }}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>

    <!-- Tax Class -->
    <div class="space-y-2">
      <Label for="taxClass">Tax Class *</Label>
      <Select v-model="form.taxClassId">
        <SelectTrigger>
          <SelectValue placeholder="Select tax class" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem
            v-for="taxClass in taxClasses"
            :key="taxClass.id"
            :value="taxClass.id"
          >
            {{ taxClass.displayName }}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>

    <!-- Unit -->
    <div class="space-y-2">
      <Label for="unit">Unit *</Label>
      <Input
        id="unit"
        v-model="form.unit"
        placeholder="e.g., pc, kg, liter"
        required
      />
    </div>

    <!-- Price & Cost -->
    <div class="grid grid-cols-2 gap-4">
      <div class="space-y-2">
        <Label for="price">Price (₱) *</Label>
        <Input
          id="price"
          v-model.number="form.price"
          type="number"
          step="0.01"
          min="0"
          required
        />
      </div>
      <div class="space-y-2">
        <Label for="cost">Cost (₱) *</Label>
        <Input
          id="cost"
          v-model.number="form.cost"
          type="number"
          step="0.01"
          min="0"
          required
        />
      </div>
    </div>

    <!-- Form Actions -->
    <div class="flex gap-4">
      <Button type="submit">
        {{ isEditMode ? 'Update Product' : 'Create Product' }}
      </Button>
      <Button type="button" variant="outline" @click="handleCancel">
        Cancel
      </Button>
    </div>
  </form>
</template>
```

### Testing Strategy

#### Unit Tests

**Domain Layer**:
- Test Product entity creation, validation, and business methods
- Test SKU, Price, Margin value objects
- Test ProductBarcode, Category, Brand, TaxClass entities
- Test edge cases: negative prices, empty SKUs, invalid tax rates

**Use-Case Layer**:
- Test CreateProduct with valid/invalid inputs
- Test UpdateProduct with partial updates
- Test DeactivateProduct
- Test SearchProducts with various criteria
- Test GetProductByBarcode
- Mock repository interfaces

**Composables**:
- Test useProductManager reactivity
- Test useProductSearch
- Test useBarcodeScanner keyboard event handling

#### E2E Tests

**Product CRUD Flow**:
1. Navigate to product creation page
2. Fill out product form with all required fields
3. Submit form
4. Verify product appears in product list
5. Edit product (update price)
6. Verify changes saved
7. Deactivate product
8. Verify product no longer appears in active product list

**Barcode Scanning Flow**:
1. Create product with barcode
2. Navigate to POS/sales screen
3. Simulate barcode scanner input (rapid keypresses + Enter)
4. Verify product identified and added to cart

**Product Search Flow**:
1. Create 10 test products
2. Search by name (partial match)
3. Verify correct products returned
4. Filter by category
5. Verify filtered results
6. Search by SKU
7. Verify exact match returned first

---

## Phase 2: Tasks and Acceptance Criteria

See `tasks.md` (generated by `/tasks` command) for detailed task breakdown.

**High-Level Milestones**:

1. **Database Setup** (1-2 days)
   - Create migration scripts for all tables
   - Add indexes for performance
   - Seed default tax classes

2. **Domain Layer** (2-3 days)
   - Implement all entities (Product, ProductBarcode, Category, Brand, TaxClass)
   - Implement value objects (SKU, Price, Margin)
   - Write unit tests

3. **Use-Case Layer** (2-3 days)
   - Implement all use-cases (Create, Update, Deactivate, Search, GetByBarcode)
   - Write unit tests with mocked repositories

4. **Infrastructure Layer** (3-4 days)
   - Implement SQLite repository interfaces
   - Implement search algorithm with ranking
   - Optimize barcode lookup query
   - Write integration tests

5. **UI Components** (3-4 days)
   - Build ProductForm with shadcn-vue components
   - Build ProductList/DataTable with search and filtering
   - Build barcode input component
   - Build category/brand/tax class pickers

6. **Composables** (2-3 days)
   - Implement useProductManager
   - Implement useProductSearch
   - Implement useBarcodeScanner
   - Write unit tests

7. **Views/Pages** (2-3 days)
   - Implement ProductsView (list/search)
   - Implement ProductCreateView
   - Implement ProductEditView
   - Wire up routing

8. **E2E Testing** (2-3 days)
   - Write product CRUD e2e tests
   - Write barcode scanning e2e tests
   - Write search and filtering e2e tests

9. **Integration & Polish** (2-3 days)
   - Integrate with sales module (product lookup at checkout)
   - Add permissions (VIEW_COST for cost/margin visibility)
   - Add audit logging for product changes
   - Performance testing (10,000 products)

**Total Estimated Timeline**: 3-4 weeks

---

## Definition of Done

- [ ] All database tables created with proper indexes and constraints
- [ ] All domain entities and value objects implemented with unit tests
- [ ] All use-cases implemented with unit tests
- [ ] All repository interfaces implemented (SQLite)
- [ ] All UI components built with shadcn-vue
- [ ] All composables implemented with unit tests
- [ ] All views/pages implemented with routing
- [ ] Product CRUD flow functional offline
- [ ] Barcode scanning works with <100ms lookup
- [ ] Product search returns results <200ms for 10,000 products
- [ ] E2E tests pass for all user stories
- [ ] Cost/margin visibility restricted by VIEW_COST permission
- [ ] Product changes trigger audit ledger events
- [ ] Products cannot be hard-deleted if they have sales history
- [ ] Documentation updated (data-model.md, contracts/)
- [ ] Code review completed
- [ ] Feature merged to develop branch

---

## Risk Mitigation

**Risk**: Barcode scanning performance degradation with large catalog
**Mitigation**: Unique index on `product_barcodes.barcode`, benchmark with 10,000 products, consider FTS5 if needed

**Risk**: Search performance with 10,000+ products
**Mitigation**: Indexes on searchable fields (name, sku), pagination, staged search algorithm, consider FTS5 virtual table for Phase 2

**Risk**: SKU/barcode uniqueness conflicts
**Mitigation**: Database UNIQUE constraints, user-friendly error messages, duplicate detection before save

**Risk**: Product price changes breaking historical sales
**Mitigation**: Snapshot product data (name, price, tax) in sale_lines at transaction time, never mutate historical records

**Risk**: Deep category hierarchies causing UI/UX issues
**Mitigation**: Breadcrumb navigation, category hierarchy limit warning, recursive query optimization

---

## Future Enhancements (Phase 2+)

- Product variants (size/color matrix)
- Product images and photo management
- Composite products and bundles
- CSV import/export
- Advanced product attributes (custom fields)
- Multi-store product catalog sync
- Product change history UI
- Dynamic pricing rules
- Product lifecycle states (discontinued, seasonal)
- Full-text search (SQLite FTS5)
- Barcode label printing
- Bulk product updates
- Product cloning/duplication

---

## References

- Spec: `specs/003-product-catalog/spec.md`
- Architecture: `.docs/02-architecture.md`
- Data Model: `.docs/03-data-model.md` (Section 5.4)
- BIR Compliance: `.docs/06-bir-compliance-ph.md`
- Testing Standards: `.docs/12-testing-and-quality.md`
- Constitution: `.specify/memory/constitution.md`

---

**Last Updated**: 2026-01-21
**Author**: Claude Code (AI Assistant)
**Status**: Ready for Implementation
