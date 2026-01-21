# Implementation Plan: Discount Management

**Branch**: `012-discount-management` | **Date**: 2026-01-21 | **Spec**: [spec.md](./spec.md)

## Summary

Implement comprehensive discount management system supporting line-item discounts (percentage/fixed), cart-level discounts, BIR-compliant senior/PWD discounts (20% with VAT exemption), promotional rules (Buy X Get Y, Min Spend), and supervisor approval workflow for large discounts. System must handle discount stacking rules (line → cart precedence), prevent over-discounting (>100%), and maintain audit trail for all manual discounts. All operations 100% offline using SQLite with immediate UI feedback.

## Technical Context

**Language/Version**: TypeScript 5.x, Vue 3 (Composition API)
**Primary Dependencies**: Vue 3, Pinia (state management), shadcn-vue (UI components), Vite, better-sqlite3 (Node.js SQLite driver)
**Storage**: SQLite (local database, offline-first)
**Testing**: Vitest (unit tests), Playwright (E2E tests)
**Target Platform**: Desktop (Electron) - primary, Mobile (Capacitor) - future
**Project Type**: Web application (Vue SPA with future Electron/Capacitor wrappers)
**Performance Goals**: Discount apply < 200ms, supervisor approval < 10s, reports < 2s for 30-day range
**Constraints**: Offline-capable (100% SQLite), BIR-compliant senior/PWD VAT exemption, append-only audit for all discounts
**Scale/Scope**: Support 1000+ daily transactions with mixed discount types, 50+ promotional rules, 100+ supervisor approvals per month

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle Compliance

✅ **I. Offline-First**: All discount operations work 100% offline using local SQLite; no network dependency
✅ **II. Data Integrity & Auditability**: All manual discounts logged to audit_ledger with user_id, supervisor_id, reason; discount amounts immutably stored in sale_discounts table
✅ **III. Compliance-Oriented**: Senior/PWD discounts tracked separately for BIR VAT exemption reporting; invoice receipts show senior ID per BIR requirements
✅ **IV. Test-Driven Development**: Each user story (P1-P5) has acceptance scenarios; unit tests and E2E tests written before implementation
✅ **V. Extensibility & Modularity**: Discount logic encapsulated in use-cases; promotional rules configurable and extensible to new discount types

### Gates

✅ **Security**: Supervisor approval for large discounts requires PIN authentication (reuses Feature #6 auth); discount thresholds configurable per store
✅ **Performance**: Discount application optimized with indexes on sale_id, line_id; price recalculation uses cached cart state; approval prompts with 60s timeout
✅ **Technology**: Vue 3 + shadcn-vue Dialog/Form/Alert components; SQLite for storage; Pinia for reactive state
✅ **Compliance**: Senior/PWD discounts marked as VAT-exempt in sale_discounts table; segregated for BIR reporting per `.docs/06-bir-compliance-ph.md`
✅ **Documentation**: References `.docs/05-workflows.md` (discount workflows), `.docs/03-data-model.md` (sale_discounts schema), `.docs/01-requirements.md`

**GATE STATUS**: ✅ PASS - No violations. All constitution principles satisfied.

## Project Structure

### Documentation (this feature)

```text
specs/012-discount-management/
├── plan.md              # This file
├── research.md          # Phase 0: Technical research (discount algorithms, approval patterns, BIR VAT exemption)
├── data-model.md        # Phase 1: Database schema (sale_discounts, promotional_rules, discount_configuration)
├── quickstart.md        # Phase 1: Developer setup guide
├── contracts/           # Phase 1: API contracts (composables interface, use-case signatures)
│   ├── composables.ts   # Vue composable interfaces (useDiscountManager, useDiscountApproval)
│   └── use-cases.ts     # Use-case signatures (ApplyLineDiscount, ApplyCartDiscount, ValidatePromoRule)
└── tasks.md             # Phase 2: Implementation tasks (created by /tasks command)
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── ui/                              # shadcn-vue base components (reused)
│   │   ├── dialog/                      # Dialog component for discount forms
│   │   │   ├── Dialog.vue
│   │   │   ├── DialogContent.vue
│   │   │   ├── DialogHeader.vue
│   │   │   ├── DialogTitle.vue
│   │   │   └── DialogFooter.vue
│   │   ├── form/                        # Form components (Input, Select, Label)
│   │   │   ├── Input.vue
│   │   │   ├── Label.vue
│   │   │   ├── FormField.vue
│   │   │   └── FormMessage.vue
│   │   ├── button/
│   │   │   └── Button.vue
│   │   ├── badge/
│   │   │   └── Badge.vue
│   │   ├── alert/
│   │   │   ├── Alert.vue
│   │   │   ├── AlertDescription.vue
│   │   │   └── AlertTitle.vue
│   │   ├── radio-group/
│   │   │   ├── RadioGroup.vue
│   │   │   └── RadioGroupItem.vue
│   │   └── separator/
│   │       └── Separator.vue
│   ├── discount/                        # Feature-specific components
│   │   ├── DiscountDialog.vue           # Main discount entry dialog (line or cart)
│   │   ├── DiscountTypeSelector.vue     # Radio group: percentage vs fixed amount
│   │   ├── DiscountAmountInput.vue      # Input with validation (0-100% or ₱0-line total)
│   │   ├── DiscountReasonInput.vue      # Optional reason textarea
│   │   ├── SeniorDiscountDialog.vue     # Senior citizen discount form with ID entry
│   │   ├── PwdDiscountDialog.vue        # PWD discount form with ID entry
│   │   ├── SupervisorApprovalDialog.vue # PIN entry + reason for large discounts
│   │   ├── DiscountBadge.vue            # Display applied discount badge (%-₱ + type)
│   │   ├── DiscountBreakdown.vue        # Shows discount calculation steps
│   │   ├── PromoRuleCard.vue            # Display active promo rules (admin view)
│   │   ├── PromoRuleForm.vue            # Create/edit promo rule (Buy X Get Y, Min Spend)
│   │   └── DiscountSummaryPanel.vue     # Cart summary with itemized discounts
│   ├── register/                        # Sales register components (extend existing)
│   │   ├── CartLineItem.vue             # (extend) Show line discount badge
│   │   └── CartTotalsPanel.vue          # (extend) Show cart discount line
│   └── shared/
│       ├── CurrencyDisplay.vue          # Format PHP currency
│       └── PercentageDisplay.vue        # Format percentage (10%)
│
├── composables/
│   ├── useDiscountManager.ts            # Core discount logic (apply, validate, remove)
│   ├── useDiscountApproval.ts           # Supervisor approval workflow (PIN prompt, timeout)
│   ├── usePromoRuleEngine.ts            # Auto-detect qualifying promos (Buy X Get Y, Min Spend)
│   ├── useDiscountValidation.ts         # Validation rules (>100%, stacking conflicts)
│   ├── useDiscountCalculations.ts       # Pure calculation functions (reactive computed)
│   └── useDatabase.ts                   # SQLite database access (reused)
│
├── use-cases/
│   ├── discount/
│   │   ├── ApplyLineDiscount.ts         # Apply line-item discount (percentage or fixed)
│   │   ├── ApplyCartDiscount.ts         # Apply cart-level discount
│   │   ├── ApplySeniorDiscount.ts       # Apply senior citizen discount with ID verification
│   │   ├── ApplyPwdDiscount.ts          # Apply PWD discount with ID verification
│   │   ├── RemoveDiscount.ts            # Remove discount from line or cart
│   │   ├── ValidateDiscountAmount.ts    # Validate discount amount (prevent >100%)
│   │   ├── RequestSupervisorApproval.ts # Initiate supervisor approval workflow
│   │   ├── ApproveLargeDiscount.ts      # Supervisor approves discount with PIN
│   │   ├── ValidatePromoRule.ts         # Check if cart qualifies for promo
│   │   ├── ApplyPromoDiscount.ts        # Auto-apply promotional discount
│   │   ├── CreatePromoRule.ts           # Create new promotional rule (admin)
│   │   ├── DeactivatePromoRule.ts       # Deactivate promo rule (admin)
│   │   └── GenerateDiscountReport.ts    # Generate discount summary report
│
├── stores/
│   ├── discountStore.ts                 # Pinia store for active discounts, promo rules
│   ├── cartStore.ts                     # (extend) Integrate discount recalculations
│   └── approvalStore.ts                 # Supervisor approval state (pending requests)
│
├── db/
│   ├── schema/
│   │   ├── discount.sql                 # sale_discounts, promotional_rules, discount_configuration tables
│   │   └── migrations/
│   │       └── 012_add_discount_tables.sql
│   └── repositories/
│       ├── SaleDiscountRepository.ts    # CRUD for sale_discounts
│       ├── PromoRuleRepository.ts       # CRUD for promotional_rules
│       └── DiscountConfigRepository.ts  # CRUD for discount_configuration
│
├── views/
│   ├── register/
│   │   └── RegisterView.vue             # (extend) Add discount shortcut keys (F6, F7, F8)
│   └── admin/
│       ├── PromoRulesView.vue           # Manage promotional rules
│       └── DiscountReportsView.vue      # Discount summary reports (by type, cashier, reason)
│
├── utils/
│   ├── discountCalculations.ts         # Pure functions for discount math
│   ├── discountValidation.ts           # Validation rules (type checking, range checks)
│   └── discountFormatters.ts           # Format discount display strings
│
└── types/
    ├── discount.ts                      # TypeScript interfaces (Discount, PromoRule, DiscountConfig)
    ├── discountTypes.ts                 # Enums (DiscountType, PromoType, ApprovalStatus)
    └── approval.ts                      # Approval-related types (ApprovalRequest, ApprovalResult)

tests/
├── unit/
│   ├── composables/
│   │   ├── useDiscountManager.spec.ts   # Test discount application logic
│   │   ├── useDiscountApproval.spec.ts  # Test approval workflow
│   │   └── usePromoRuleEngine.spec.ts   # Test promo detection logic
│   ├── use-cases/
│   │   ├── ApplyLineDiscount.spec.ts    # Test line discount use-case
│   │   ├── ApplyCartDiscount.spec.ts    # Test cart discount use-case
│   │   ├── ApplySeniorDiscount.spec.ts  # Test senior discount use-case
│   │   ├── ValidatePromoRule.spec.ts    # Test promo validation
│   │   └── ApproveLargeDiscount.spec.ts # Test supervisor approval
│   └── utils/
│       ├── discountCalculations.spec.ts # Test pure calculation functions
│       └── discountValidation.spec.ts   # Test validation rules
│
└── e2e/
    ├── line-discount.spec.ts            # E2E: Apply line discount (10% and ₱50)
    ├── cart-discount.spec.ts            # E2E: Apply cart discount
    ├── senior-discount.spec.ts          # E2E: Senior discount with ID entry
    ├── supervisor-approval.spec.ts      # E2E: Large discount approval flow
    ├── promo-rules.spec.ts              # E2E: Auto-apply promo discounts
    └── discount-stacking.spec.ts        # E2E: Test stacking rules (line + cart)
```

**Structure Decision**: Vue 3 SPA with layered architecture (UI → Composables → Use-Cases → Repositories → Database). Discount management is a cross-cutting feature integrated into Sales module. Reusable shadcn-vue Dialog, Input, Alert components for all discount forms. Separate composables for discount logic (manager) and approval workflow for clear separation of concerns. Offline-first with 100% SQLite storage and reactive Pinia state.

## Complexity Tracking

> No constitution violations. This section is not applicable.

---

## Phase 0: Research

**Output**: `research.md`

### Research Tasks

1. **Discount Calculation Patterns**
   - Research multi-discount precedence algorithms (line → cart → total)
   - Study tax recalculation patterns when discounts apply (discount-first vs tax-first)
   - Investigate Vue 3 reactivity patterns for cascading price updates

2. **Supervisor Approval Workflows**
   - Research PIN entry patterns in web apps (input masking, security)
   - Study timeout mechanisms for approval requests (AbortController, setTimeout)
   - Investigate audit logging best practices for dual-user actions

3. **BIR VAT Exemption for Senior/PWD Discounts**
   - Research Philippine tax law for senior/PWD discount treatment (RA 9994, RA 10754)
   - Study VAT exemption calculation (20% discount on VAT-exempt base)
   - Investigate reporting requirements for BIR segregation (eSales Journal format)

4. **Promotional Rule Engine Design**
   - Research rule engine patterns (condition → action, precedence, date ranges)
   - Study "Buy X Get Y" algorithms (identify qualifying items, apply to lowest-priced)
   - Investigate min-spend promo detection (cart total thresholds)

5. **Discount Stacking Rules**
   - Research retail POS stacking patterns (allow vs block, precedence order)
   - Study conflict detection (senior + promo, multiple cart discounts)
   - Investigate best-discount selection algorithms (maximize customer savings)

6. **shadcn-vue Dialog Best Practices**
   - Study Dialog component API (open/close state, focus trap, ESC handling)
   - Research form validation inside dialogs (Zod + vee-validate)
   - Investigate nested dialogs (discount dialog → approval dialog)

**Research Deliverables**:
- Decision on discount calculation order: Line discounts apply first, then cart discount on subtotal after line discounts
- Decision on tax recalculation: Apply discount to pre-tax amount, recalculate tax on discounted subtotal
- Decision on supervisor approval: Use PIN entry dialog with 60s AbortController timeout, log both cashier and supervisor IDs
- Decision on senior/PWD VAT exemption: Mark discount as VAT-exempt, store senior_id in sale_discounts, segregate in BIR reports
- Decision on promo rules: Simple condition-action pattern with date ranges; defer complex multi-condition rules to future

---

## Phase 1: Design & Contracts

**Prerequisites**: `research.md` complete

### Data Model (`data-model.md`)

**Entities** (from spec Key Entities section):

1. **sale_discounts**
   ```sql
   CREATE TABLE sale_discounts (
     id TEXT PRIMARY KEY,
     sale_id TEXT NOT NULL REFERENCES sales(id),
     line_id TEXT REFERENCES sale_lines(id),  -- NULL = cart-level discount
     discount_type TEXT NOT NULL CHECK(discount_type IN ('LINE_ITEM', 'CART', 'SENIOR_CITIZEN', 'PWD', 'PROMO', 'LOYALTY')),
     value_type TEXT NOT NULL CHECK(value_type IN ('PERCENTAGE', 'FIXED_AMOUNT')),
     discount_percentage REAL,  -- e.g., 10.00 for 10%
     discount_amount INTEGER NOT NULL,  -- centavos
     original_amount INTEGER NOT NULL,  -- centavos
     final_amount INTEGER NOT NULL,  -- centavos
     reason TEXT,  -- optional reason for manual discounts
     senior_id TEXT,  -- senior/PWD ID number for compliance
     promo_rule_id TEXT REFERENCES promotional_rules(id),
     is_vat_exempt INTEGER NOT NULL DEFAULT 0,  -- 1 for senior/PWD discounts
     cashier_user_id TEXT NOT NULL REFERENCES users(id),
     approved_by_user_id TEXT REFERENCES users(id),  -- supervisor approval
     approval_reason TEXT,  -- reason for supervisor approval
     created_at TEXT NOT NULL,  -- ISO8601 timestamp
     FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE
   );
   CREATE INDEX idx_sale_discounts_sale ON sale_discounts(sale_id);
   CREATE INDEX idx_sale_discounts_line ON sale_discounts(line_id);
   CREATE INDEX idx_sale_discounts_type ON sale_discounts(discount_type);
   CREATE INDEX idx_sale_discounts_vat_exempt ON sale_discounts(is_vat_exempt);
   CREATE INDEX idx_sale_discounts_promo ON sale_discounts(promo_rule_id);
   ```

2. **promotional_rules**
   ```sql
   CREATE TABLE promotional_rules (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     name TEXT NOT NULL,  -- e.g., "Buy 2 Get 1 Free on Product X"
     description TEXT,
     promo_type TEXT NOT NULL CHECK(promo_type IN ('BUY_X_GET_Y', 'MIN_SPEND', 'PRODUCT_COMBO', 'PERCENTAGE_OFF', 'FIXED_AMOUNT_OFF')),

     -- Conditions
     required_product_ids TEXT,  -- JSON array ["product_id1", "product_id2"]
     min_quantity INTEGER,  -- for BUY_X_GET_Y
     min_spend_amount INTEGER,  -- centavos

     -- Discount action
     discount_type TEXT NOT NULL CHECK(discount_type IN ('PERCENTAGE', 'FIXED_AMOUNT', 'FREE_PRODUCT')),
     discount_percentage REAL,
     discount_amount INTEGER,  -- centavos
     free_product_id TEXT REFERENCES products(id),
     apply_to TEXT CHECK(apply_to IN ('QUALIFYING_ITEMS', 'CART', 'SPECIFIC_PRODUCT')),  -- where discount applies

     -- Validity
     start_date TEXT NOT NULL,  -- ISO8601 date
     end_date TEXT,  -- ISO8601 date, NULL = no end date
     is_active INTEGER NOT NULL DEFAULT 1,
     priority INTEGER NOT NULL DEFAULT 0,  -- higher priority = applied first

     -- Restrictions
     allow_stacking INTEGER NOT NULL DEFAULT 0,  -- can combine with other promos
     max_uses_per_transaction INTEGER,  -- NULL = unlimited

     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     created_by_user_id TEXT NOT NULL REFERENCES users(id)
   );
   CREATE INDEX idx_promo_rules_store ON promotional_rules(store_id);
   CREATE INDEX idx_promo_rules_active ON promotional_rules(is_active);
   CREATE INDEX idx_promo_rules_dates ON promotional_rules(start_date, end_date);
   CREATE INDEX idx_promo_rules_priority ON promotional_rules(priority DESC);
   ```

3. **discount_configuration**
   ```sql
   CREATE TABLE discount_configuration (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),

     -- Approval thresholds
     line_discount_approval_threshold_pct REAL NOT NULL DEFAULT 20.0,  -- percentage
     cart_discount_approval_threshold_amount INTEGER NOT NULL DEFAULT 50000,  -- centavos
     senior_pwd_requires_approval INTEGER NOT NULL DEFAULT 0,  -- 0 = no approval needed

     -- Stacking rules
     allow_line_and_cart_stacking INTEGER NOT NULL DEFAULT 1,  -- can combine line + cart
     allow_senior_and_promo_stacking INTEGER NOT NULL DEFAULT 0,  -- senior takes precedence
     allow_multiple_promos INTEGER NOT NULL DEFAULT 0,  -- only best promo applies

     -- Validation rules
     require_reason_for_manual_discount INTEGER NOT NULL DEFAULT 0,
     prevent_over_discount INTEGER NOT NULL DEFAULT 1,  -- block >100% discount

     -- BIR compliance
     senior_discount_percentage REAL NOT NULL DEFAULT 20.0,  -- legally mandated
     pwd_discount_percentage REAL NOT NULL DEFAULT 20.0,  -- legally mandated

     updated_at TEXT NOT NULL,
     updated_by_user_id TEXT NOT NULL REFERENCES users(id),
     UNIQUE(store_id)
   );
   ```

4. **sale_lines** (extend existing table)
   ```sql
   ALTER TABLE sale_lines ADD COLUMN has_discount INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE sale_lines ADD COLUMN discount_amount INTEGER NOT NULL DEFAULT 0;  -- centavos
   ALTER TABLE sale_lines ADD COLUMN original_unit_price INTEGER;  -- centavos
   CREATE INDEX idx_sale_lines_has_discount ON sale_lines(has_discount);
   ```

5. **sales** (extend existing table)
   ```sql
   ALTER TABLE sales ADD COLUMN total_discount_amount INTEGER NOT NULL DEFAULT 0;  -- centavos
   ALTER TABLE sales ADD COLUMN has_senior_pwd_discount INTEGER NOT NULL DEFAULT 0;  -- for BIR reporting
   CREATE INDEX idx_sales_senior_pwd ON sales(has_senior_pwd_discount);
   ```

6. **audit_ledger** (extend existing table - no schema change needed)
   ```text
   Manual discounts will log to existing audit_ledger with:
   - event_type: 'DISCOUNT_APPLIED'
   - entity_type: 'SALE_DISCOUNT'
   - entity_id: discount_id
   - metadata JSON: { discount_type, amount, percentage, reason, approved_by }
   ```

**Validation Rules** (from FR requirements):
- Line discount: percentage 0-100%, fixed amount 0-line total; cannot exceed 100% of line price
- Cart discount: percentage 0-100%, fixed amount 0-cart subtotal; cannot exceed cart subtotal after line discounts
- Senior/PWD discount: exactly 20% (mandated by law), requires senior_id/pwd_id entry
- Promo rules: start_date required, end_date >= start_date, min_quantity > 0, min_spend_amount > 0
- Discount stacking: prevent senior + PWD on same transaction; allow line + cart if configured

**State Transitions**:
- Discount applied → pending approval (if exceeds threshold) → approved → finalized in sale
- Discount applied → removed (before sale finalization)
- Promo rule active → inactive (deactivated by admin)
- Sale finalized → discounts immutable (no edits, only void entire sale)

### API Contracts (`contracts/`)

**Composables Interface** (`composables.ts`):

```typescript
// composables/useDiscountManager.ts
interface ApplyDiscountOptions {
  type: 'LINE_ITEM' | 'CART' | 'SENIOR_CITIZEN' | 'PWD'
  lineId?: string  // required for LINE_ITEM
  valueType: 'PERCENTAGE' | 'FIXED_AMOUNT'
  percentage?: number  // 0-100
  amount?: number  // PHP amount
  reason?: string
  seniorId?: string  // required for SENIOR_CITIZEN/PWD
}

interface AppliedDiscount {
  id: string
  type: 'LINE_ITEM' | 'CART' | 'SENIOR_CITIZEN' | 'PWD' | 'PROMO' | 'LOYALTY'
  valueType: 'PERCENTAGE' | 'FIXED_AMOUNT'
  discountPercentage?: number
  discountAmount: number
  originalAmount: number
  finalAmount: number
  reason?: string
  seniorId?: string
  promoRuleId?: string
  needsApproval: boolean
  approved: boolean
  approvedByUserId?: string
}

export function useDiscountManager() {
  const appliedDiscounts: Ref<AppliedDiscount[]>
  const totalDiscountAmount: ComputedRef<number>
  const hasUnapprovedDiscounts: ComputedRef<boolean>

  const applyDiscount: (saleId: string, options: ApplyDiscountOptions) => Promise<AppliedDiscount>
  const removeDiscount: (discountId: string) => Promise<void>
  const validateDiscount: (options: ApplyDiscountOptions) => { valid: boolean; error?: string }
  const recalculateTotals: (saleId: string) => Promise<void>

  return { appliedDiscounts, totalDiscountAmount, hasUnapprovedDiscounts, applyDiscount, removeDiscount, validateDiscount, recalculateTotals }
}

// composables/useDiscountApproval.ts
interface ApprovalRequest {
  discountId: string
  discountType: string
  discountAmount: number
  originalAmount: number
  requestedByUserId: string
  requestedAt: Date
}

interface ApprovalResult {
  approved: boolean
  supervisorUserId?: string
  reason?: string
  error?: string
}

export function useDiscountApproval() {
  const pendingRequest: Ref<ApprovalRequest | null>
  const isAwaitingApproval: Ref<boolean>

  const requestApproval: (request: ApprovalRequest) => Promise<ApprovalResult>
  const approveDiscount: (supervisorPin: string, reason: string) => Promise<ApprovalResult>
  const cancelApproval: () => void

  return { pendingRequest, isAwaitingApproval, requestApproval, approveDiscount, cancelApproval }
}

// composables/usePromoRuleEngine.ts
interface PromoMatch {
  promoRuleId: string
  promoName: string
  discountAmount: number
  qualifyingLineIds: string[]
  appliesTo: 'QUALIFYING_ITEMS' | 'CART' | 'SPECIFIC_PRODUCT'
}

export function usePromoRuleEngine() {
  const activePromos: Ref<PromoRule[]>

  const checkPromoEligibility: (saleId: string) => Promise<PromoMatch[]>
  const applyBestPromo: (saleId: string) => Promise<AppliedDiscount | null>
  const fetchActivePromos: (storeId: string) => Promise<void>

  return { activePromos, checkPromoEligibility, applyBestPromo, fetchActivePromos }
}

// composables/useDiscountValidation.ts
interface ValidationResult {
  valid: boolean
  errors: string[]
  warnings: string[]
}

export function useDiscountValidation() {
  const validateLineDiscount: (lineTotal: number, discountOptions: ApplyDiscountOptions) => ValidationResult
  const validateCartDiscount: (cartSubtotal: number, discountOptions: ApplyDiscountOptions) => ValidationResult
  const validateDiscountStacking: (existingDiscounts: AppliedDiscount[], newDiscount: ApplyDiscountOptions) => ValidationResult
  const checkApprovalRequired: (discountAmount: number, originalAmount: number, discountType: string) => boolean

  return { validateLineDiscount, validateCartDiscount, validateDiscountStacking, checkApprovalRequired }
}
```

**Use-Case Signatures** (`use-cases.ts`):

```typescript
// use-cases/discount/ApplyLineDiscount.ts
interface ApplyLineDiscountInput {
  saleId: string
  lineId: string
  valueType: 'PERCENTAGE' | 'FIXED_AMOUNT'
  percentage?: number
  amount?: number
  reason?: string
  cashierUserId: string
}

interface ApplyLineDiscountOutput {
  discount: SaleDiscount
  updatedLine: SaleLine
  needsApproval: boolean
}

export class ApplyLineDiscount {
  async execute(input: ApplyLineDiscountInput): Promise<ApplyLineDiscountOutput>
}

// use-cases/discount/ApplyCartDiscount.ts
interface ApplyCartDiscountInput {
  saleId: string
  valueType: 'PERCENTAGE' | 'FIXED_AMOUNT'
  percentage?: number
  amount?: number
  reason?: string
  cashierUserId: string
}

interface ApplyCartDiscountOutput {
  discount: SaleDiscount
  updatedSale: Sale
  needsApproval: boolean
}

export class ApplyCartDiscount {
  async execute(input: ApplyCartDiscountInput): Promise<ApplyCartDiscountOutput>
}

// use-cases/discount/ApplySeniorDiscount.ts
interface ApplySeniorDiscountInput {
  saleId: string
  seniorId: string  // senior citizen ID number
  discountType: 'SENIOR_CITIZEN' | 'PWD'
  cashierUserId: string
}

interface ApplySeniorDiscountOutput {
  discount: SaleDiscount
  updatedSale: Sale
  vatExemptAmount: number  // amount exempt from VAT for BIR reporting
}

export class ApplySeniorDiscount {
  async execute(input: ApplySeniorDiscountInput): Promise<ApplySeniorDiscountOutput>
}

// use-cases/discount/ValidatePromoRule.ts
interface ValidatePromoRuleInput {
  promoRuleId: string
  saleId: string
  effectiveDate: Date
}

interface ValidatePromoRuleOutput {
  valid: boolean
  qualifies: boolean
  reason?: string  // why promo doesn't apply
  qualifyingLineIds: string[]
  potentialDiscountAmount: number
}

export class ValidatePromoRule {
  async execute(input: ValidatePromoRuleInput): Promise<ValidatePromoRuleOutput>
}

// use-cases/discount/ApproveLargeDiscount.ts
interface ApproveLargeDiscountInput {
  discountId: string
  supervisorPin: string
  approvalReason: string
  supervisorUserId: string  // resolved from PIN
}

interface ApproveLargeDiscountOutput {
  approved: boolean
  discount: SaleDiscount
  auditLogId: string
}

export class ApproveLargeDiscount {
  async execute(input: ApproveLargeDiscountInput): Promise<ApproveLargeDiscountOutput>
}

// use-cases/discount/GenerateDiscountReport.ts
interface GenerateDiscountReportInput {
  reportType: 'SUMMARY_BY_TYPE' | 'SUMMARY_BY_CASHIER' | 'SENIOR_PWD_REPORT' | 'LARGE_DISCOUNTS'
  dateFrom: Date
  dateTo: Date
  storeId: string
  filters?: {
    discountType?: string
    cashierUserId?: string
    minAmount?: number
  }
}

interface DiscountReportRow {
  date: string
  saleId: string
  discountType: string
  discountAmount: number
  originalAmount: number
  percentage: number
  cashierName: string
  supervisorName?: string
  reason?: string
  seniorId?: string
}

interface GenerateDiscountReportOutput {
  reportType: string
  dateRange: { from: Date; to: Date }
  totalDiscounts: number
  totalDiscountAmount: number
  rows: DiscountReportRow[]
  summary: {
    byType?: Record<string, number>
    byCashier?: Record<string, number>
    seniorPwdTotal?: number
    largeDiscountsCount?: number
  }
}

export class GenerateDiscountReport {
  async execute(input: GenerateDiscountReportInput): Promise<GenerateDiscountReportOutput>
}
```

### Quickstart Guide (`quickstart.md`)

**Developer Setup**:

1. Database migration: Run `012_add_discount_tables.sql`
   ```bash
   # Apply migration (assuming DB setup script exists)
   npm run db:migrate
   ```

2. Install dependencies (if new): None (uses existing Vue, Vite, SQLite, shadcn-vue stack)

3. Run tests:
   ```bash
   npm run test:unit -- --grep "discount"
   npm run test:e2e -- tests/e2e/line-discount.spec.ts
   ```

4. Start dev server:
   ```bash
   npm run dev
   ```

5. Navigate to `/register` and test discount shortcuts:
   - F6: Apply line discount
   - F7: Apply cart discount
   - F8: Apply senior/PWD discount

**Testing**:
- Unit tests: `npm run test:unit -- src/use-cases/discount`
- E2E tests: `npm run test:e2e -- tests/e2e/discount`
- Manual testing: Create test sale → Apply discount → Verify totals recalculate → Check receipt output

**Key Workflows**:
1. **Line Discount**: Select line item → Press F6 → Enter 10% or ₱50 → Confirm → Verify line total updates
2. **Cart Discount**: Build cart → Press F7 → Enter ₱200 → Confirm → Verify cart total updates
3. **Senior Discount**: Build cart → Press F8 → Select "Senior Citizen" → Enter ID SC-1234567 → Confirm → Verify 20% discount + VAT exempt flag
4. **Supervisor Approval**: Apply 60% line discount → System prompts for supervisor → Enter supervisor PIN + reason → Confirm → Verify discount applied with dual user audit log
5. **Promo Rule**: Configure "Buy 2 Get 1 Free" promo → Scan 3 items → System auto-applies 100% discount to 3rd item → Verify receipt shows promo name

---

## Phase 2: Tasks (Not Created by /plan)

Phase 2 tasks will be generated by the `/tasks` command based on user stories in `spec.md`. This phase is **NOT** part of the `/plan` command output.

Expected task categories:
- P1: Line-item percentage discount (10%, 20%, 50% with supervisor approval)
- P2: Cart-level discount (percentage and fixed amount)
- P3: Senior citizen / PWD discount (20%, ID entry, VAT exemption)
- P4: Promotional discount rules (Buy X Get Y, Min Spend)
- P5: Supervisor approval for large discounts (PIN entry, timeout, audit log)
- Testing: Unit tests for each use-case, E2E tests for workflows, discount stacking tests

---

## Implementation Notes

### Reusable Components

**DiscountDialog** (`src/components/discount/DiscountDialog.vue`):
- Unified dialog for line and cart discounts
- Radio group: Percentage vs Fixed Amount
- Input validation: 0-100% or ₱0-max amount
- Optional reason textarea (if configured)
- Preview calculation: "Original: ₱500 → Discount: ₱50 (10%) → Final: ₱450"
- Confirms discount on submit, triggers supervisor approval if needed

**SupervisorApprovalDialog** (`src/components/discount/SupervisorApprovalDialog.vue`):
- Displays pending discount details (amount, percentage, reason)
- PIN input field (masked) with autofocus
- Reason textarea (required)
- 60-second countdown timer with auto-cancel
- Validates PIN via authentication composable
- On success: marks discount as approved, logs to audit_ledger
- On failure/timeout: cancels discount request

**SeniorDiscountDialog** (`src/components/discount/SeniorDiscountDialog.vue`):
- Radio group: Senior Citizen vs PWD
- ID number input (required, text field)
- Displays legal discount amount (20% of cart subtotal)
- Shows VAT exemption notice
- Confirms discount with ID verification

**DiscountBadge** (`src/components/discount/DiscountBadge.vue`):
- Small badge component showing discount (e.g., "10% OFF" or "-₱50")
- Color-coded by type: LINE_ITEM (blue), CART (green), SENIOR (orange), PROMO (purple)
- Displays on cart line items and cart summary

### Discount Calculation Algorithm

**Precedence Order** (per FR-007):
1. Apply all line-item discounts first (calculate new line totals)
2. Recalculate cart subtotal after line discounts
3. Apply cart-level discount to subtotal
4. Recalculate tax on final discounted subtotal
5. Senior/PWD discount applies as cart-level discount (replaces other cart discounts if configured)

**Stacking Rules** (per FR requirements and config):
- Line + Cart: Allowed (line discounts apply first, cart discount on subtotal after line discounts)
- Senior + PWD: Blocked (only one per transaction)
- Senior + Promo: Configurable (default: senior takes precedence, customer gets higher savings)
- Multiple Promos: Blocked (only best promo applies unless allow_stacking=1)

**Validation Rules**:
```typescript
// Prevent over-discounting
if (discountAmount > originalAmount) {
  throw new Error('Discount cannot exceed original amount')
}

// Check approval threshold
if (discountPercentage > config.line_discount_approval_threshold_pct) {
  needsApproval = true
}

// Prevent stacking conflicts
if (existingDiscounts.some(d => d.type === 'SENIOR_CITIZEN') && newDiscount.type === 'PWD') {
  throw new Error('Cannot apply PWD discount when senior discount already applied')
}
```

### Supervisor Approval Workflow

**Approval Flow** (code example):

```typescript
// composables/useDiscountApproval.ts
export function useDiscountApproval() {
  const pendingRequest = ref<ApprovalRequest | null>(null)
  const isAwaitingApproval = ref(false)
  const approvalTimeout = ref<number | null>(null)

  const requestApproval = async (request: ApprovalRequest): Promise<ApprovalResult> => {
    pendingRequest.value = request
    isAwaitingApproval.value = true

    // Set 60-second timeout
    return new Promise((resolve) => {
      approvalTimeout.value = window.setTimeout(() => {
        cancelApproval()
        resolve({ approved: false, error: 'Approval request timed out' })
      }, 60000)
    })
  }

  const approveDiscount = async (supervisorPin: string, reason: string): Promise<ApprovalResult> => {
    if (!pendingRequest.value) {
      return { approved: false, error: 'No pending approval request' }
    }

    try {
      // Validate supervisor PIN
      const auth = useAuthentication()
      const supervisor = await auth.validatePin(supervisorPin)

      if (!supervisor || !supervisor.canApproveLargeDiscounts) {
        return { approved: false, error: 'Invalid PIN or insufficient permissions' }
      }

      // Approve discount via use-case
      const approveUseCase = new ApproveLargeDiscount(discountRepo, auditRepo)
      const result = await approveUseCase.execute({
        discountId: pendingRequest.value.discountId,
        supervisorPin,
        approvalReason: reason,
        supervisorUserId: supervisor.id
      })

      // Clear timeout and pending request
      if (approvalTimeout.value) {
        clearTimeout(approvalTimeout.value)
      }
      pendingRequest.value = null
      isAwaitingApproval.value = false

      return {
        approved: true,
        supervisorUserId: supervisor.id,
        reason
      }
    } catch (error) {
      return { approved: false, error: error.message }
    }
  }

  const cancelApproval = () => {
    if (approvalTimeout.value) {
      clearTimeout(approvalTimeout.value)
    }
    pendingRequest.value = null
    isAwaitingApproval.value = false
  }

  return { pendingRequest, isAwaitingApproval, requestApproval, approveDiscount, cancelApproval }
}
```

**Audit Logging** (dual user tracking):

```typescript
// use-cases/discount/ApproveLargeDiscount.ts
async execute(input: ApproveLargeDiscountInput): Promise<ApproveLargeDiscountOutput> {
  // Update discount record with supervisor approval
  const discount = await this.discountRepo.findById(input.discountId)
  discount.approved_by_user_id = input.supervisorUserId
  discount.approval_reason = input.approvalReason
  await this.discountRepo.update(discount)

  // Log to audit ledger with both users
  const auditLog = await this.auditRepo.create({
    event_type: 'DISCOUNT_APPROVED',
    entity_type: 'SALE_DISCOUNT',
    entity_id: discount.id,
    user_id: input.supervisorUserId,  // supervisor who approved
    metadata: JSON.stringify({
      discount_type: discount.discount_type,
      discount_amount: discount.discount_amount,
      original_amount: discount.original_amount,
      cashier_user_id: discount.cashier_user_id,  // original requester
      approval_reason: input.approvalReason,
      approved_at: new Date().toISOString()
    })
  })

  return {
    approved: true,
    discount,
    auditLogId: auditLog.id
  }
}
```

### BIR Compliance for Senior/PWD Discounts

**VAT Exemption Calculation**:

Per Philippine law (RA 9994 - Expanded Senior Citizens Act, RA 10754 - PWD Act), senior citizens and PWD are entitled to 20% discount AND exemption from VAT on discounted amount.

```typescript
// use-cases/discount/ApplySeniorDiscount.ts
async execute(input: ApplySeniorDiscountInput): Promise<ApplySeniorDiscountOutput> {
  const sale = await this.saleRepo.findById(input.saleId)

  // Calculate 20% discount on cart subtotal (before VAT)
  const subtotal = sale.subtotal_amount
  const discountPercentage = 20.0  // legally mandated
  const discountAmount = subtotal * (discountPercentage / 100)
  const discountedSubtotal = subtotal - discountAmount

  // Calculate VAT exemption (12% of discounted amount)
  const vatRate = 0.12
  const vatExemptAmount = discountedSubtotal * vatRate

  // Create discount record marked as VAT-exempt
  const discount = await this.discountRepo.create({
    sale_id: input.saleId,
    line_id: null,  // cart-level discount
    discount_type: input.discountType,  // SENIOR_CITIZEN or PWD
    value_type: 'PERCENTAGE',
    discount_percentage: discountPercentage,
    discount_amount: discountAmount,
    original_amount: subtotal,
    final_amount: discountedSubtotal,
    senior_id: input.seniorId,  // store ID for BIR audit
    is_vat_exempt: 1,  // mark as VAT-exempt for BIR reporting
    cashier_user_id: input.cashierUserId,
    created_at: new Date().toISOString()
  })

  // Update sale record
  sale.total_discount_amount += discountAmount
  sale.has_senior_pwd_discount = 1  // flag for BIR reporting
  sale.vat_amount -= vatExemptAmount  // reduce VAT by exempt amount
  sale.total_amount = sale.subtotal_amount - discountAmount - vatExemptAmount
  await this.saleRepo.update(sale)

  // Log to audit ledger
  await this.auditRepo.create({
    event_type: 'SENIOR_DISCOUNT_APPLIED',
    entity_type: 'SALE_DISCOUNT',
    entity_id: discount.id,
    user_id: input.cashierUserId,
    metadata: JSON.stringify({
      senior_id: input.seniorId,
      discount_amount: discountAmount,
      vat_exempt_amount: vatExemptAmount
    })
  })

  return {
    discount,
    updatedSale: sale,
    vatExemptAmount
  }
}
```

**BIR Reporting Segregation**:

Senior/PWD discounts must be segregated in BIR reports (eSales Journal, Z-reading):

```sql
-- Query for senior/PWD discount summary (for BIR reporting)
SELECT
  DATE(s.created_at) as sale_date,
  COUNT(*) as senior_pwd_count,
  SUM(sd.discount_amount) as total_discount_amount,
  SUM(sd.discount_amount * 0.12) as total_vat_exempt_amount,
  SUM(s.total_amount) as total_sales_after_discount
FROM sales s
INNER JOIN sale_discounts sd ON sd.sale_id = s.id
WHERE sd.is_vat_exempt = 1
  AND sd.discount_type IN ('SENIOR_CITIZEN', 'PWD')
  AND DATE(s.created_at) BETWEEN ? AND ?
GROUP BY DATE(s.created_at)
ORDER BY sale_date;
```

**Receipt Compliance**:

Receipt must display senior/PWD discount with ID for BIR audit:

```text
------------------------------
SALE RECEIPT
------------------------------
Item 1              ₱500.00
Item 2              ₱700.00
------------------------------
Subtotal          ₱1,200.00

SENIOR CITIZEN DISCOUNT
ID: SC-1234567        -₱240.00
VAT EXEMPT           -₱115.20
------------------------------
TOTAL              ₱844.80
------------------------------
```

### Promotional Rule Engine

**Auto-Detection Logic** (example: Buy 2 Get 1 Free):

```typescript
// composables/usePromoRuleEngine.ts
async function checkPromoEligibility(saleId: string): Promise<PromoMatch[]> {
  const sale = await saleRepo.findById(saleId)
  const activePromos = await promoRepo.findActive(sale.store_id, new Date())
  const matches: PromoMatch[] = []

  for (const promo of activePromos) {
    if (promo.promo_type === 'BUY_X_GET_Y') {
      // Example: Buy 2 Get 1 Free on Product X
      const requiredProductIds = JSON.parse(promo.required_product_ids)
      const qualifyingLines = sale.lines.filter(line =>
        requiredProductIds.includes(line.product_id)
      )

      const totalQty = qualifyingLines.reduce((sum, line) => sum + line.quantity, 0)
      const minQty = promo.min_quantity || 3  // Buy 2 Get 1 = min 3 items

      if (totalQty >= minQty) {
        // Apply 100% discount to lowest-priced qualifying item
        const lowestPriceLine = qualifyingLines.sort((a, b) => a.unit_price - b.unit_price)[0]
        const discountAmount = lowestPriceLine.unit_price * lowestPriceLine.quantity

        matches.push({
          promoRuleId: promo.id,
          promoName: promo.name,
          discountAmount,
          qualifyingLineIds: qualifyingLines.map(l => l.id),
          appliesTo: 'QUALIFYING_ITEMS'
        })
      }
    } else if (promo.promo_type === 'MIN_SPEND') {
      // Example: ₱100 off when you spend ₱1000+
      if (sale.subtotal_amount >= promo.min_spend_amount) {
        matches.push({
          promoRuleId: promo.id,
          promoName: promo.name,
          discountAmount: promo.discount_amount,
          qualifyingLineIds: [],
          appliesTo: 'CART'
        })
      }
    }
  }

  // Sort by discount amount (best savings first)
  return matches.sort((a, b) => b.discountAmount - a.discountAmount)
}
```

### Performance Optimizations

- **Indexes**: Compound indexes on (sale_id, line_id), (discount_type), (is_vat_exempt), (promo_rule_id) for fast lookups
- **Reactive Calculations**: Use Vue computed properties for cart totals; recalculate on discount changes without full re-query
- **Batch Updates**: Apply multiple line discounts in single transaction; recalculate totals once at end
- **Cached Config**: Load discount_configuration once per session; invalidate on admin updates
- **Lazy Load Promos**: Only fetch active promos when cart has items (defer until checkout)

---

## Deployment Checklist

- [ ] Database migration 012 applied to production database
- [ ] Discount validation logic tested with edge cases (>100%, negative amounts, stacking conflicts)
- [ ] Supervisor approval workflow tested with PIN validation, timeout, audit logging
- [ ] Senior/PWD discount tested with VAT exemption calculation and BIR receipt compliance
- [ ] Promotional rules tested with Buy X Get Y, Min Spend scenarios
- [ ] Discount reports tested with 30+ days of data, segregated senior/PWD totals
- [ ] Permission checks verified (only managers/supervisors can approve large discounts)
- [ ] Audit logging verified (all discounts logged with cashier_user_id, approved_by_user_id)
- [ ] Receipt output verified (discounts display with amounts, percentages, senior ID)
- [ ] Offline functionality verified (all discount operations work without network)
- [ ] Keyboard shortcuts tested (F6 line discount, F7 cart discount, F8 senior discount)

---

## References

- **Spec**: [spec.md](./spec.md) - Feature requirements and user stories
- **Constitution**: `.specify/memory/constitution.md` - Core principles
- **Architecture**: `.docs/02-architecture.md` - Layered design, use-case patterns
- **Data Model**: `.docs/03-data-model.md` - Sales schema (sales, sale_lines, sale_discounts)
- **Workflows**: `.docs/05-workflows.md` - Discount workflows (line discount, cart discount, supervisor approval)
- **BIR Compliance**: `.docs/06-bir-compliance-ph.md` - Invoice requirements, VAT exemption for senior/PWD
- **Testing Standards**: `.docs/12-testing-and-quality.md` - Testing requirements (unit, E2E, TDD)
