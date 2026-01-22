# Tasks: Product Catalog Management

**Input**: Design documents from `/specs/003-product-catalog/`
**Prerequisites**: plan.md (required), spec.md (required for user stories)

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4, US5)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Create database migration file `src/db/schema/migrations/003_add_product_catalog.sql`
- [X] T002 [P] Configure TypeScript paths for product module imports in `tsconfig.json`
- [X] T003 [P] Add catalog-related dependencies to `package.json` if needed

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T004 Create products table schema in `src/db/schema/products.sql` with all core fields
- [X] T005 Create categories table schema in `src/db/schema/products.sql` with hierarchical structure
- [X] T006 Create product_barcodes table schema in `src/db/schema/products.sql` (one-to-many)
- [X] T007 Create product_variants table schema in `src/db/schema/products.sql` for size/color variations
- [X] T008 Create tax_classes table schema in `src/db/schema/products.sql` for tax rate mapping
- [X] T009 Add database indexes on barcode, SKU, category_id, is_active
- [X] T010 [P] Create Product domain entity in `src/domain/catalog/entities/Product.ts`
- [X] T011 [P] Create Category domain entity in `src/domain/catalog/entities/Category.ts`
- [X] T012 [P] Create ProductBarcode domain entity in `src/domain/catalog/entities/ProductBarcode.ts`
- [X] T013 [P] Create ProductVariant domain entity in `src/domain/catalog/entities/ProductVariant.ts`
- [X] T014 [P] Create TaxClass domain entity in `src/domain/catalog/entities/TaxClass.ts`
- [X] T015 Create ProductRepository interface in `src/infrastructure/repositories/ProductRepository.ts`
- [X] T016 Create CategoryRepository interface in `src/infrastructure/repositories/CategoryRepository.ts`
- [X] T017 Create BarcodeRepository interface in `src/infrastructure/repositories/BarcodeRepository.ts`
- [X] T018 Implement SQLite product repository in `src/infrastructure/repositories/sqlite/SqliteProductRepository.ts`
- [X] T019 Implement SQLite category repository in `src/infrastructure/repositories/sqlite/SqliteCategoryRepository.ts`
- [X] T020 Implement SQLite barcode repository in `src/infrastructure/repositories/sqlite/SqliteBarcodeRepository.ts`
- [X] T021 Create product TypeScript interfaces in `src/types/product.ts`
- [X] T022 Create category TypeScript interfaces in `src/types/category.ts`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Create and Edit Products with Core Fields (Priority: P1) 🎯 MVP

**Goal**: Create products with name, SKU, price, category, tax class - enable basic catalog

**Independent Test**: Create product "Coca-Cola 500ml", set price ₱45, assign category "Beverages", save, verify in product list

### Implementation for User Story 1

- [X] T023 [P] [US1] Create CreateProduct use-case in `src/use-cases/catalog/CreateProduct.ts`
- [X] T024 [P] [US1] Create UpdateProduct use-case in `src/use-cases/catalog/UpdateProduct.ts`
- [X] T025 [P] [US1] Create ValidateProductData use-case in `src/use-cases/catalog/ValidateProductData.ts`
- [X] T026 [US1] Create useProductForm composable in `src/composables/useProductForm.ts`
- [X] T027 [US1] Create ProductFormCard component in `src/components/catalog/ProductFormCard.vue`
- [X] T028 [US1] Create ProductBasicFields component in `src/components/catalog/ProductBasicFields.vue`
- [X] T029 [US1] Create CategorySelector component in `src/components/catalog/CategorySelector.vue`
- [X] T030 [US1] Create TaxClassSelector component in `src/components/catalog/TaxClassSelector.vue`
- [X] T031 [US1] Create ProductListTable component in `src/components/catalog/ProductListTable.vue`
- [X] T032 [US1] Create ProductsView page in `src/views/catalog/ProductsView.vue`
- [X] T033 [US1] Create ProductEditView page in `src/views/catalog/ProductEditView.vue`
- [X] T034 [US1] Add SKU auto-generation logic (optional, based on category prefix)
- [X] T035 [US1] Add unique constraint validation for SKU
- [X] T036 [US1] Add price validation (price > 0)
- [X] T037 [US1] Add audit logging for product creation (PRODUCT_CREATED event)
- [X] T038 [US1] Add audit logging for product updates (PRODUCT_UPDATED event)
- [X] T039 [US1] Add product activation/deactivation toggle (is_active flag)

**Checkpoint**: At this point, User Story 1 should be fully functional - basic product CRUD operational

---

## Phase 4: User Story 2 - Manage Multiple Barcodes per Product (Priority: P2)

**Goal**: Support multiple barcodes for same product (vendor codes, box/unit barcodes)

**Independent Test**: Add product, assign 3 barcodes (box, unit, vendor), scan any barcode at register, verify same product appears

### Implementation for User Story 2

- [X] T040 [P] [US2] Create AddProductBarcode use-case in `src/use-cases/catalog/AddProductBarcode.ts`
- [X] T041 [P] [US2] Create RemoveProductBarcode use-case in `src/use-cases/catalog/RemoveProductBarcode.ts`
- [X] T042 [P] [US2] Create FindProductByBarcode use-case in `src/use-cases/catalog/FindProductByBarcode.ts`
- [X] T043 [US2] Create useProductBarcodes composable in `src/composables/useProductBarcodes.ts`
- [X] T044 [US2] Create BarcodesManagementCard component in `src/components/catalog/BarcodesManagementCard.vue`
- [X] T045 [US2] Create BarcodeListItem component in `src/components/catalog/BarcodeListItem.vue`
- [X] T046 [US2] Create AddBarcodeDialog component in `src/components/catalog/AddBarcodeDialog.vue`
- [X] T047 [US2] Create RemoveBarcodeDialog component in `src/components/catalog/RemoveBarcodeDialog.vue`
- [X] T048 [US2] Add barcode uniqueness validation (same barcode cannot exist for 2 products)
- [X] T049 [US2] Add primary barcode designation (one barcode marked as primary for display)
- [X] T050 [US2] Add barcode type field (EAN13, UPC, CODE128, QR, INTERNAL)
- [X] T051 [US2] Add barcode format validation (EAN13 checksum, length validation)
- [ ] T052 [US2] Integrate barcode lookup into sales register scan workflow (requires sales module)
- [ ] T053 [US2] Add barcode import from CSV functionality (polish feature)
- [X] T054 [US2] Add audit logging for barcode addition/removal

**Checkpoint**: At this point, User Stories 1 AND 2 work - multiple barcodes supported

---

## Phase 5: User Story 3 - Organize Products with Categories and Subcategories (Priority: P3)

**Goal**: Create hierarchical category tree, assign products, filter by category

**Independent Test**: Create category "Beverages", subcategory "Soft Drinks", assign 5 products, filter product list by "Soft Drinks", verify only assigned products shown

### Implementation for User Story 3

- [X] T055 [P] [US3] Create CreateCategory use-case in `src/use-cases/catalog/CreateCategory.ts`
- [X] T056 [P] [US3] Create UpdateCategory use-case in `src/use-cases/catalog/UpdateCategory.ts`
- [X] T057 [P] [US3] Create DeleteCategory use-case in `src/use-cases/catalog/DeleteCategory.ts`
- [X] T058 [P] [US3] Create GetCategoryTree use-case in `src/use-cases/catalog/GetCategoryTree.ts`
- [X] T059 [US3] Create useCategoryTree composable in `src/composables/useCategoryTree.ts`
- [X] T060 [US3] Create CategoryTreeView component in `src/components/catalog/CategoryTreeView.vue`
- [X] T061 [US3] Create CategoryFormDialog component in `src/components/catalog/CategoryFormDialog.vue`
- [X] T062 [US3] Create CategoryTreeNode component in `src/components/catalog/CategoryTreeNode.vue`
- [X] T063 [US3] Create CategoriesView page in `src/views/catalog/CategoriesView.vue`
- [X] T064 [US3] Implement hierarchical category loading (parent-child relationships)
- [X] T065 [US3] Add category path display (breadcrumbs: Electronics > Accessories > Cables)
- [ ] T066 [US3] Add category drag-and-drop reordering
- [X] T067 [US3] Add category deletion validation (prevent delete if products assigned)
- [ ] T068 [US3] Add cascading category assignment (assign to parent assigns to all children)
- [X] T069 [US3] Integrate category filtering into ProductsView
- [X] T070 [US3] Add audit logging for category operations

**Checkpoint**: All 3 user stories now work - categories organized hierarchically

---

## Phase 6: User Story 4 - Support Product Variants (Size, Color, Packaging) (Priority: P4)

**Goal**: Create product variants with unique SKUs, prices, barcodes but shared base data

**Independent Test**: Create "T-Shirt" with variants (Small/Red, Medium/Blue, Large/Black), each with different price and barcode, verify all searchable as "T-Shirt"

### Implementation for User Story 4

- [X] T071 [P] [US4] Create CreateProductVariant use-case in `src/use-cases/catalog/CreateProductVariant.ts`
- [X] T072 [P] [US4] Create UpdateProductVariant use-case in `src/use-cases/catalog/UpdateProductVariant.ts`
- [X] T073 [P] [US4] Create DeleteProductVariant use-case in `src/use-cases/catalog/DeleteProductVariant.ts`
- [X] T074 [US4] Create useProductVariants composable in `src/composables/useProductVariants.ts`
- [X] T075 [US4] Create VariantsManagementCard component in `src/components/catalog/VariantsManagementCard.vue`
- [X] T076 [US4] Create VariantFormDialog component in `src/components/catalog/VariantFormDialog.vue`
- [X] T077 [US4] Create VariantListTable component in `src/components/catalog/VariantListTable.vue`
- [ ] T078 [US4] Create VariantAttributeSelector component in `src/components/catalog/VariantAttributeSelector.vue`
- [X] T079 [US4] Add variant attribute definition (size values: S, M, L, XL)
- [X] T080 [US4] Add variant combination validation (no duplicate size+color combos)
- [X] T081 [US4] Add variant SKU generation (base SKU + variant suffix)
- [X] T082 [US4] Add variant price override (default to base price, allow override)
- [X] T083 [US4] Add variant barcode assignment (one barcode per variant)
- [ ] T084 [US4] Integrate variants into sales register (show variant name: "T-Shirt - S/Red")
- [ ] T085 [US4] Add variant bulk creation (generate all size+color combinations)
- [X] T086 [US4] Add audit logging for variant operations

**Checkpoint**: All 4 user stories complete - variant support operational

---

## Phase 7: User Story 5 - Deactivate Products Without Deletion (Priority: P5)

**Goal**: Soft-delete products by setting is_active=0, prevent sale while preserving history

**Independent Test**: Deactivate product "Old Product", attempt to scan at register, verify error "Product inactive", view invoice history, verify old sales still show product

### Implementation for User Story 5

- [X] T087 [P] [US5] Create DeactivateProduct use-case in `src/use-cases/catalog/DeactivateProduct.ts`
- [X] T088 [P] [US5] Create ReactivateProduct use-case in `src/use-cases/catalog/ReactivateProduct.ts`
- [X] T089 [US5] Create useProductActivation composable in `src/composables/useProductActivation.ts`
- [X] T090 [US5] Add is_active filter toggle to ProductListTable
- [X] T091 [US5] Create ProductStatusBadge component in `src/components/catalog/ProductStatusBadge.vue`
- [X] T092 [US5] Create DeactivateProductDialog component in `src/components/catalog/DeactivateProductDialog.vue`
- [ ] T093 [US5] Add inactive product warning at sales register scan
- [X] T094 [US5] Add deactivation reason capture (discontinued, out of stock, recall)
- [X] T095 [US5] Add deactivation timestamp tracking (deactivated_at)
- [X] T096 [US5] Add audit logging for activation/deactivation (PRODUCT_DEACTIVATED event)
- [X] T097 [US5] Add bulk deactivation functionality (select multiple, deactivate all)
- [X] T098 [US5] Add inactive product display in product history views (grayed out)

**Checkpoint**: All 5 user stories complete - full product lifecycle management

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T099 [P] Create ProductSearchDialog component in `src/components/catalog/ProductSearchDialog.vue`
- [ ] T100 [P] Create ProductQuickAddDialog component in `src/components/catalog/ProductQuickAddDialog.vue`
- [ ] T101 Create ImportProductsFromCSV use-case in `src/use-cases/catalog/ImportProductsFromCSV.ts`
- [ ] T102 Create ExportProductsToCSV use-case in `src/use-cases/catalog/ExportProductsToCSV.ts`
- [ ] T103 Create useProductImport composable in `src/composables/useProductImport.ts`
- [ ] T104 Add product search with fuzzy matching (name, SKU, barcode)
- [ ] T105 Add product image upload support (optional, file storage)
- [ ] T106 Add product notes/description field (long text)
- [ ] T107 Create ProductImageUpload component in `src/components/catalog/ProductImageUpload.vue`
- [ ] T108 Create ProductExportDialog component in `src/components/catalog/ProductExportDialog.vue`
- [ ] T109 Create ProductImportDialog component in `src/components/catalog/ProductImportDialog.vue`
- [ ] T110 Add CSV import validation (required fields, format checking)
- [ ] T111 Add CSV export with all product data
- [ ] T112 Add product duplication functionality (copy product with new SKU)
- [ ] T113 Add low stock indicator integration (if inventory module enabled)
- [ ] T114 Add product barcode label printing
- [ ] T115 Code cleanup and refactoring for catalog module
- [ ] T116 Add permission checks (admin-only product management)
- [ ] T117 Optimize product search performance for large catalogs (1000+ products)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-7)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3 → P4 → P5)
- **Polish (Phase 8)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - Adds barcodes to US1 products
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - Organizes US1 products with categories
- **User Story 4 (P4)**: Can start after Foundational (Phase 2) - Creates variants of US1 products
- **User Story 5 (P5)**: Can start after Foundational (Phase 2) - Manages lifecycle of US1 products

### Within Each User Story

- Domain entities and repositories before use-cases
- Use-cases before composables
- Composables before UI components
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows)
- Domain entities within a story marked [P] can run in parallel
- Use-cases within a story marked [P] can run in parallel
- UI components within a story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Add User Story 4 → Test independently → Deploy/Demo
6. Add User Story 5 → Test independently → Deploy/Demo
7. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1
   - Developer B: User Story 2
   - Developer C: User Story 3
   - Developer D: User Story 4 + 5 (lower priority)
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Product catalog is offline-first (all operations work without network)
- SKU must be unique per store
- Barcodes must be unique globally (one product per barcode)
- Variants share base product data but have unique SKU, price, barcode
- Deactivated products remain in database for historical invoice integrity
