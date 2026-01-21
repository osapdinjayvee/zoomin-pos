# Implementation Plan: Customer Profiles & Loyalty

**Branch**: `011-customer-loyalty` | **Date**: 2026-01-21 | **Spec**: [spec.md](./spec.md)

## Summary

Implement customer profile management with loyalty points earning/redemption and store credit system. Enables customer enrollment at checkout, automatic points earning (1% of sales), points redemption for discounts, store credit as payment method, and purchase history tracking. System supports tiered loyalty levels (Bronze/Silver/Gold) with configurable earn rates, customer search by mobile/name, and comprehensive audit logging for all customer transactions.

## Technical Context

**Language/Version**: TypeScript 5.x, Vue 3 (Composition API)
**Primary Dependencies**: Vue 3, Pinia (state management), shadcn-vue (UI components), Vite, better-sqlite3 (Node.js SQLite driver)
**Storage**: SQLite (local database, offline-first)
**Testing**: Vitest (unit tests), Playwright (E2E tests)
**Target Platform**: Desktop (Electron) - primary, Mobile (Capacitor) - future
**Project Type**: Web application (Vue SPA with future Electron/Capacitor wrappers)
**Performance Goals**: Customer lookup < 300ms for 50K customers, points calculation < 100ms, purchase history < 2s for 100 transactions
**Constraints**: Offline-capable (100% SQLite), BIR-compliant loyalty snapshots, atomic balance updates, append-only audit for store credit
**Scale/Scope**: Support 50,000+ customers, 100+ transactions per customer, 1M+ loyalty transactions

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle Compliance

✅ **I. Offline-First**: All customer/loyalty operations work 100% offline using local SQLite
✅ **II. Data Integrity & Auditability**: Loyalty points and store credit tracked with append-only transactions, balance reconciliation, audit ledger for credit issuance
✅ **III. Compliance-Oriented**: Customer data privacy considerations, audit trail for all financial transactions (store credit)
✅ **IV. Test-Driven Development**: Each user story (P1-P5) has test scenarios; tests written before implementation
✅ **V. Extensibility & Modularity**: Customer module is bounded context, loyalty/credit as plugins, can extend with external CRM integrations

### Gates

✅ **Security**: Customer data protected, store credit issuance requires manager approval and audit logging
✅ **Performance**: Customer lookup optimized with indexes on mobile, name; points calculation uses cached balances
✅ **Technology**: Vue 3 + shadcn-vue components, SQLite for storage, reactive Pinia stores
✅ **Compliance**: Customer profile changes logged to audit ledger, store credit transactions immutable
✅ **Documentation**: References `.docs/02-architecture.md` (Customers module), `.docs/03-data-model.md` (sales.customer_id)

**GATE STATUS**: ✅ PASS - No violations. All constitution principles satisfied.

## Project Structure

### Documentation (this feature)

```text
specs/011-customer-loyalty/
├── plan.md              # This file
├── research.md          # Phase 0: Technical research (loyalty patterns, reactive balance updates, SQLite transactions)
├── data-model.md        # Phase 1: Database schema (customers, loyalty_transactions, store_credit_transactions)
├── quickstart.md        # Phase 1: Developer setup guide
├── contracts/           # Phase 1: API contracts (composables interface, use-case signatures)
│   ├── composables.ts   # Vue composable interfaces (useCustomerManager, useLoyaltyPoints, useStoreCredit)
│   └── use-cases.ts     # Use-case signatures (CreateCustomer, LinkCustomerToSale, CalculateLoyaltyPoints, RedeemLoyaltyPoints)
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
│   │   ├── form/                        # Form components (Input, Select, DatePicker, etc.)
│   │   ├── button/
│   │   ├── card/
│   │   ├── badge/
│   │   ├── alert/
│   │   └── tabs/
│   ├── customers/                       # Feature-specific components
│   │   ├── CustomerTable.vue            # Customer list table (uses DataTable)
│   │   ├── CustomerForm.vue             # Create/edit customer profile form
│   │   ├── CustomerQuickAddDialog.vue   # Quick add customer during checkout
│   │   ├── CustomerSearchDialog.vue     # Search customer by mobile/name
│   │   ├── CustomerDetailCard.vue       # Customer profile summary card
│   │   ├── LoyaltyPointsDisplay.vue     # Shows points balance and tier
│   │   ├── LoyaltyRedemptionDialog.vue  # Redeem points for discount
│   │   ├── StoreCreditDisplay.vue       # Shows store credit balance
│   │   ├── StoreCreditIssueDialog.vue   # Issue store credit (returns, manager)
│   │   ├── PurchaseHistoryTable.vue     # Customer purchase history (uses DataTable)
│   │   └── LoyaltyTransactionLog.vue    # Loyalty transaction history
│   └── shared/
│       ├── CurrencyDisplay.vue          # Format PHP currency
│       ├── DateRangePicker.vue          # Date range selector
│       └── ExportButton.vue             # CSV export button
│
├── composables/
│   ├── useCustomerManager.ts            # CRUD operations for customers
│   ├── useCustomerSearch.ts             # Search by mobile/name with debounce
│   ├── useLoyaltyPoints.ts              # Points earning, redemption, balance tracking
│   ├── useStoreCredit.ts                # Store credit issuance, usage, balance
│   ├── usePurchaseHistory.ts            # Customer purchase history queries
│   ├── useLoyaltyTiers.ts               # Tier management and upgrade logic
│   └── useDatabase.ts                   # SQLite database access (reused)
│
├── use-cases/
│   ├── customers/
│   │   ├── CreateCustomer.ts            # Create customer profile with validation
│   │   ├── UpdateCustomer.ts            # Update customer profile
│   │   ├── DeactivateCustomer.ts        # Deactivate customer (soft delete)
│   │   ├── LinkCustomerToSale.ts        # Link customer to current sale
│   │   ├── SearchCustomers.ts           # Search by mobile/name
│   │   ├── CalculateLoyaltyPoints.ts    # Calculate points for sale (tier-aware)
│   │   ├── EarnLoyaltyPoints.ts         # Record points earning transaction
│   │   ├── RedeemLoyaltyPoints.ts       # Redeem points for discount
│   │   ├── RefundLoyaltyPoints.ts       # Restore points on sale return
│   │   ├── IssueStoreCredit.ts          # Issue store credit with audit
│   │   ├── UseStoreCredit.ts            # Apply store credit as payment
│   │   ├── GetPurchaseHistory.ts        # Retrieve customer purchase history
│   │   └── GenerateCustomerReport.ts    # Customer loyalty summary report
│
├── stores/
│   ├── customerStore.ts                 # Pinia store for customer data, active customer
│   ├── loyaltyStore.ts                  # Pinia store for loyalty config, tier rules
│   └── cartStore.ts                     # (existing) Extended with customer linking, points calculation
│
├── db/
│   ├── schema/
│   │   ├── customers.sql                # Customers, loyalty_transactions, store_credit_transactions tables
│   │   └── migrations/
│   │       └── 011_add_customer_loyalty_tables.sql
│   └── repositories/
│       ├── CustomerRepository.ts        # Customer CRUD
│       ├── LoyaltyTransactionRepository.ts  # Loyalty transaction CRUD
│       └── StoreCreditTransactionRepository.ts  # Store credit transaction CRUD
│
├── views/
│   ├── customers/
│   │   ├── CustomersView.vue            # Customer list screen (search, create, manage)
│   │   ├── CustomerDetailView.vue       # Customer profile detail (tabs: info, history, loyalty, credit)
│   │   └── CustomerReportsView.vue      # Loyalty reports (top customers, points liability)
│   └── register/
│       └── RegisterView.vue             # (existing) Enhanced with customer linking, points display
│
├── utils/
│   ├── loyaltyCalculations.ts          # Pure functions for points calculations
│   ├── balanceReconciliation.ts        # Balance reconciliation helpers
│   └── phoneNumberFormatter.ts         # Philippine mobile number formatting
│
└── types/
    ├── customer.ts                      # TypeScript interfaces (Customer, CustomerCreateInput, CustomerUpdateInput)
    ├── loyalty.ts                       # LoyaltyTransaction, LoyaltyTier, LoyaltyConfig
    └── storeCredit.ts                   # StoreCreditTransaction, StoreCreditPayment

tests/
├── unit/
│   ├── composables/
│   │   ├── useCustomerManager.spec.ts   # Test customer CRUD operations
│   │   ├── useLoyaltyPoints.spec.ts     # Test points calculation, tier logic
│   │   └── useStoreCredit.spec.ts       # Test credit issuance, usage
│   ├── use-cases/
│   │   ├── CreateCustomer.spec.ts       # Test customer creation validation
│   │   ├── CalculateLoyaltyPoints.spec.ts  # Test points calculation (tiered rates)
│   │   ├── RedeemLoyaltyPoints.spec.ts  # Test redemption validation
│   │   └── IssueStoreCredit.spec.ts     # Test credit issuance with audit
│   └── utils/
│       └── loyaltyCalculations.spec.ts  # Test pure loyalty functions
│
└── e2e/
    ├── customer-enrollment.spec.ts      # Create customer at checkout
    ├── loyalty-earning.spec.ts          # Points earning on sales
    ├── loyalty-redemption.spec.ts       # Points redemption workflow
    ├── store-credit-flow.spec.ts        # Issue and use store credit
    └── purchase-history.spec.ts         # View customer purchase history
```

**Structure Decision**: Vue 3 SPA with layered architecture (UI → Composables → Use-Cases → Repositories → Database). Follows existing project structure with shadcn-vue components. Customers is a bounded context (module) with sub-domains: profiles, loyalty, store credit. Reusable DataTable component used for customer list and purchase history. Offline-first with 100% SQLite storage and atomic balance updates.

## Complexity Tracking

> No constitution violations. This section is not applicable.

---

## Phase 0: Research

**Output**: `research.md`

### Research Tasks

1. **Customer Search Patterns**
   - Research full-text search in SQLite (FTS5 extension vs LIKE queries)
   - Study Vue composable patterns for debounced search input
   - Investigate autocomplete UI patterns with shadcn-vue
   - Research Philippine mobile number validation/formatting (09XX format)

2. **Loyalty Points Balance Management**
   - Research atomic balance update patterns (computed from transactions vs denormalized balance)
   - Study SQL transaction patterns for points earning/redemption
   - Investigate balance reconciliation strategies (sum of transactions vs stored balance)
   - Research reactive balance updates in Vue (computed properties, watchers)

3. **Store Credit as Payment Method**
   - Research multi-tender payment patterns (store credit + cash/card)
   - Study payment method extension patterns in existing payment system
   - Investigate audit trail requirements for financial credit issuance
   - Research manager approval workflows for store credit

4. **Tiered Loyalty Systems**
   - Research tier upgrade logic (points-based vs spend-based thresholds)
   - Study configuration patterns for tier rates (database-driven vs code-driven)
   - Investigate tier display UI (badges, progress bars)
   - Research retroactive tier changes (apply to past transactions vs future only)

5. **Purchase History Performance**
   - Research pagination patterns for large transaction histories
   - Study SQL query optimization for customer-sale joins
   - Investigate lazy loading vs eager loading for line items
   - Research date range filtering and indexing strategies

**Research Deliverables**:
- Decision on search strategy (likely LIKE with indexes for MVP, FTS5 for future)
- Balance management pattern (denormalized balance + reconciliation function)
- Payment method integration approach (extend existing sale_payments table)
- Tier configuration (database table with earn/redeem rates per tier)
- Purchase history query optimization (indexes on customer_id, created_at)

---

## Phase 1: Design & Contracts

**Prerequisites**: `research.md` complete

### Data Model (`data-model.md`)

**Entities** (from spec Key Entities section):

1. **customers**
   ```sql
   CREATE TABLE customers (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),

     -- Profile fields
     name TEXT NOT NULL,
     mobile TEXT,                        -- Philippine mobile format (09XXXXXXXXX)
     email TEXT,
     address TEXT,
     birthdate TEXT,                     -- ISO8601 date
     tin TEXT,                           -- For business customers

     -- Loyalty fields
     loyalty_tier TEXT NOT NULL DEFAULT 'BRONZE',  -- BRONZE, SILVER, GOLD
     points_balance INTEGER NOT NULL DEFAULT 0,
     total_points_earned INTEGER NOT NULL DEFAULT 0,
     total_points_redeemed INTEGER NOT NULL DEFAULT 0,

     -- Store credit fields
     credit_balance INTEGER NOT NULL DEFAULT 0,  -- centavos

     -- Metadata
     is_active INTEGER NOT NULL DEFAULT 1,
     notes TEXT,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,

     UNIQUE(store_id, mobile)  -- Mobile number unique per store
   );
   CREATE INDEX idx_customers_store ON customers(store_id);
   CREATE INDEX idx_customers_mobile ON customers(mobile) WHERE mobile IS NOT NULL;
   CREATE INDEX idx_customers_name ON customers(name);
   CREATE INDEX idx_customers_tier ON customers(loyalty_tier);
   ```

2. **loyalty_transactions**
   ```sql
   CREATE TABLE loyalty_transactions (
     id TEXT PRIMARY KEY,
     customer_id TEXT NOT NULL REFERENCES customers(id),

     type TEXT NOT NULL,                 -- EARN, REDEEM, DEDUCT, REFUND, ADJUST
     points INTEGER NOT NULL,            -- Signed integer (positive for EARN/REFUND, negative for REDEEM/DEDUCT)

     -- Reference fields
     reference_type TEXT,                -- SALE, RETURN, ADJUSTMENT
     reference_sale_id TEXT REFERENCES sales(id),

     -- Contextual data
     sale_total INTEGER,  -- centavos
     loyalty_tier TEXT,                  -- Tier at time of transaction
     earn_rate REAL,                     -- Rate used for earning (e.g., 0.01 for 1%)

     notes TEXT,
     created_by_user_id TEXT REFERENCES users(id),
     created_at TEXT NOT NULL
   );
   CREATE INDEX idx_loyalty_transactions_customer ON loyalty_transactions(customer_id, created_at DESC);
   CREATE INDEX idx_loyalty_transactions_sale ON loyalty_transactions(reference_sale_id);
   CREATE INDEX idx_loyalty_transactions_type ON loyalty_transactions(type);
   ```

3. **store_credit_transactions**
   ```sql
   CREATE TABLE store_credit_transactions (
     id TEXT PRIMARY KEY,
     customer_id TEXT NOT NULL REFERENCES customers(id),

     type TEXT NOT NULL,                 -- ISSUE, USE, REFUND, ADJUST
     amount INTEGER NOT NULL,  -- centavos

     -- Reference fields
     reference_type TEXT,                -- RETURN, PAYMENT, ADJUSTMENT
     reference_sale_id TEXT REFERENCES sales(id),

     reason TEXT,                        -- e.g., "Refund for Invoice #SI-2026-00123"

     created_by_user_id TEXT NOT NULL REFERENCES users(id),
     approved_by_user_id TEXT REFERENCES users(id),  -- For issuance approval
     created_at TEXT NOT NULL
   );
   CREATE INDEX idx_store_credit_transactions_customer ON store_credit_transactions(customer_id, created_at DESC);
   CREATE INDEX idx_store_credit_transactions_sale ON store_credit_transactions(reference_sale_id);
   CREATE INDEX idx_store_credit_transactions_type ON store_credit_transactions(type);
   ```

4. **loyalty_tiers** (optional configuration table)
   ```sql
   CREATE TABLE loyalty_tiers (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),

     tier_code TEXT NOT NULL,            -- BRONZE, SILVER, GOLD
     tier_name TEXT NOT NULL,
     tier_order INTEGER NOT NULL,        -- 1, 2, 3 for sorting

     earn_rate REAL NOT NULL,            -- Percentage as decimal (0.01 = 1%)
     redemption_rate REAL NOT NULL,      -- Points to currency (1.0 = 1 point = ₱1)

     -- Upgrade thresholds (optional, for future auto-upgrade)
     min_points_threshold INTEGER,       -- Min points to reach this tier
     min_spend_threshold INTEGER,  -- centavos

     is_active INTEGER NOT NULL DEFAULT 1,
     created_at TEXT NOT NULL,

     UNIQUE(store_id, tier_code)
   );
   CREATE INDEX idx_loyalty_tiers_store ON loyalty_tiers(store_id, tier_order);
   ```

5. **sales** (extend existing table)
   ```sql
   ALTER TABLE sales ADD COLUMN customer_id TEXT REFERENCES customers(id);
   ALTER TABLE sales ADD COLUMN loyalty_points_earned INTEGER DEFAULT 0;
   ALTER TABLE sales ADD COLUMN loyalty_points_redeemed INTEGER DEFAULT 0;
   CREATE INDEX idx_sales_customer ON sales(customer_id);
   ```

6. **sale_payments** (extend existing table)
   ```sql
   -- No schema change needed; payment_method='STORE_CREDIT' uses existing structure
   -- Store credit payments reference store_credit_transactions.id in 'reference' field
   ```

7. **sale_discounts** (extend existing table or add loyalty discount tracking)
   ```sql
   ALTER TABLE sale_discounts ADD COLUMN discount_type TEXT;  -- LOYALTY_REDEMPTION, MANUAL, PROMO, etc.
   ALTER TABLE sale_discounts ADD COLUMN loyalty_transaction_id TEXT REFERENCES loyalty_transactions(id);
   ```

**Validation Rules** (from FR requirements):
- Customers: name required, mobile unique (if provided), mobile format validation (09XXXXXXXXX)
- Loyalty transactions: points != 0, type must match points sign (EARN/REFUND positive, REDEEM/DEDUCT negative)
- Store credit transactions: amount != 0, type must match amount sign (ISSUE/REFUND positive, USE negative)
- Balance constraints: points_balance >= 0 (prevent negative after reconciliation), credit_balance >= 0

**State Transitions**:
- Customer: active → inactive (soft delete, preserves history)
- Loyalty transactions: immutable append-only (no updates/deletes)
- Store credit transactions: immutable append-only (no updates/deletes)
- Points balance: computed from SUM(loyalty_transactions.points) or denormalized + reconciled

### API Contracts (`contracts/`)

**Composables Interface** (`composables.ts`):

```typescript
// composables/useCustomerManager.ts
interface Customer {
  id: string
  storeId: string
  name: string
  mobile?: string
  email?: string
  address?: string
  birthdate?: string
  tin?: string
  loyaltyTier: 'BRONZE' | 'SILVER' | 'GOLD'
  pointsBalance: number
  totalPointsEarned: number
  totalPointsRedeemed: number
  creditBalance: number
  isActive: boolean
  notes?: string
  createdAt: string
  updatedAt: string
}

interface CustomerCreateInput {
  name: string
  mobile?: string
  email?: string
  address?: string
  birthdate?: string
  tin?: string
  notes?: string
}

interface CustomerUpdateInput {
  name?: string
  mobile?: string
  email?: string
  address?: string
  birthdate?: string
  tin?: string
  loyaltyTier?: 'BRONZE' | 'SILVER' | 'GOLD'
  notes?: string
}

export function useCustomerManager() {
  const customers: Ref<Customer[]>
  const activeCustomer: Ref<Customer | null>
  const isLoading: Ref<boolean>

  const fetchCustomers: (filters?: { search?: string; tier?: string; isActive?: boolean }) => Promise<void>
  const fetchCustomerById: (id: string) => Promise<Customer>
  const createCustomer: (data: CustomerCreateInput) => Promise<Customer>
  const updateCustomer: (id: string, data: CustomerUpdateInput) => Promise<Customer>
  const deactivateCustomer: (id: string) => Promise<void>
  const searchCustomers: (query: string) => Promise<Customer[]>
  const setActiveCustomer: (customer: Customer | null) => void

  return {
    customers,
    activeCustomer,
    isLoading,
    fetchCustomers,
    fetchCustomerById,
    createCustomer,
    updateCustomer,
    deactivateCustomer,
    searchCustomers,
    setActiveCustomer
  }
}

// composables/useLoyaltyPoints.ts
interface LoyaltyTransaction {
  id: string
  customerId: string
  type: 'EARN' | 'REDEEM' | 'DEDUCT' | 'REFUND' | 'ADJUST'
  points: number
  referenceType?: 'SALE' | 'RETURN' | 'ADJUSTMENT'
  referenceSaleId?: string
  saleTotal?: number
  loyaltyTier?: string
  earnRate?: number
  notes?: string
  createdByUserId?: string
  createdAt: string
}

interface LoyaltyConfig {
  bronzeEarnRate: number
  silverEarnRate: number
  goldEarnRate: number
  redemptionRate: number
  minRedemptionPoints: number
}

interface PointsCalculationResult {
  pointsEarned: number
  earnRate: number
  tier: string
  saleTotal: number
}

export function useLoyaltyPoints() {
  const loyaltyConfig: Ref<LoyaltyConfig>
  const isLoading: Ref<boolean>

  const calculatePointsForSale: (customerId: string, saleTotal: number) => Promise<PointsCalculationResult>
  const earnPoints: (customerId: string, saleId: string, points: number, saleTotal: number) => Promise<void>
  const redeemPoints: (customerId: string, saleId: string, points: number) => Promise<number>  // Returns discount amount
  const refundPoints: (customerId: string, originalSaleId: string) => Promise<void>
  const getCustomerTransactions: (customerId: string, limit?: number) => Promise<LoyaltyTransaction[]>
  const reconcileBalance: (customerId: string) => Promise<{ calculated: number; stored: number; variance: number }>

  return {
    loyaltyConfig,
    isLoading,
    calculatePointsForSale,
    earnPoints,
    redeemPoints,
    refundPoints,
    getCustomerTransactions,
    reconcileBalance
  }
}

// composables/useStoreCredit.ts
interface StoreCreditTransaction {
  id: string
  customerId: string
  type: 'ISSUE' | 'USE' | 'REFUND' | 'ADJUST'
  amount: number
  referenceType?: 'RETURN' | 'PAYMENT' | 'ADJUSTMENT'
  referenceSaleId?: string
  reason?: string
  createdByUserId: string
  approvedByUserId?: string
  createdAt: string
}

export function useStoreCredit() {
  const isLoading: Ref<boolean>

  const issueCredit: (customerId: string, amount: number, reason: string, approvedByUserId?: string) => Promise<void>
  const useCredit: (customerId: string, saleId: string, amount: number) => Promise<number>  // Returns amount used
  const refundCredit: (customerId: string, originalSaleId: string, amount: number) => Promise<void>
  const getCustomerTransactions: (customerId: string, limit?: number) => Promise<StoreCreditTransaction[]>
  const reconcileBalance: (customerId: string) => Promise<{ calculated: number; stored: number; variance: number }>

  return {
    isLoading,
    issueCredit,
    useCredit,
    refundCredit,
    getCustomerTransactions,
    reconcileBalance
  }
}

// composables/usePurchaseHistory.ts
interface PurchaseHistoryItem {
  saleId: string
  invoiceNumber?: string
  saleType: 'SALE' | 'RETURN'
  saleTotal: number
  paymentMethod: string
  pointsEarned: number
  pointsRedeemed: number
  creditUsed: number
  cashierName: string
  createdAt: string
}

export function usePurchaseHistory() {
  const purchaseHistory: Ref<PurchaseHistoryItem[]>
  const isLoading: Ref<boolean>

  const fetchPurchaseHistory: (customerId: string, filters?: { dateFrom?: Date; dateTo?: Date; saleType?: string }) => Promise<void>
  const exportToCSV: (customerId: string) => Promise<void>

  return {
    purchaseHistory,
    isLoading,
    fetchPurchaseHistory,
    exportToCSV
  }
}
```

**Use-Case Signatures** (`use-cases.ts`):

```typescript
// use-cases/customers/CreateCustomer.ts
interface CreateCustomerInput {
  storeId: string
  name: string
  mobile?: string
  email?: string
  address?: string
  birthdate?: string
  tin?: string
  notes?: string
}

interface CreateCustomerOutput {
  customer: Customer
  isDuplicate: boolean
  duplicateId?: string
}

export class CreateCustomer {
  async execute(input: CreateCustomerInput): Promise<CreateCustomerOutput>
}

// use-cases/customers/LinkCustomerToSale.ts
interface LinkCustomerToSaleInput {
  saleId: string
  customerId: string
}

export class LinkCustomerToSale {
  async execute(input: LinkCustomerToSaleInput): Promise<void>
}

// use-cases/customers/CalculateLoyaltyPoints.ts
interface CalculateLoyaltyPointsInput {
  customerId: string
  saleTotal: number
  includeTax: boolean  // Whether to include tax in calculation
}

interface CalculateLoyaltyPointsOutput {
  pointsEarned: number
  earnRate: number
  tier: string
  baseAmount: number
}

export class CalculateLoyaltyPoints {
  async execute(input: CalculateLoyaltyPointsInput): Promise<CalculateLoyaltyPointsOutput>
}

// use-cases/customers/RedeemLoyaltyPoints.ts
interface RedeemLoyaltyPointsInput {
  customerId: string
  saleId: string
  pointsToRedeem: number
}

interface RedeemLoyaltyPointsOutput {
  discountAmount: number
  redemptionRate: number
  newBalance: number
  transactionId: string
}

export class RedeemLoyaltyPoints {
  async execute(input: RedeemLoyaltyPointsInput): Promise<RedeemLoyaltyPointsOutput>
}

// use-cases/customers/IssueStoreCredit.ts
interface IssueStoreCreditInput {
  customerId: string
  amount: number
  reason: string
  issuedByUserId: string
  approvedByUserId?: string
  referenceSaleId?: string
}

interface IssueStoreCreditOutput {
  transactionId: string
  newBalance: number
}

export class IssueStoreCredit {
  async execute(input: IssueStoreCreditInput): Promise<IssueStoreCreditOutput>
}

// use-cases/customers/UseStoreCredit.ts
interface UseStoreCreditInput {
  customerId: string
  saleId: string
  requestedAmount: number
}

interface UseStoreCreditOutput {
  amountUsed: number
  newBalance: number
  transactionId: string
}

export class UseStoreCredit {
  async execute(input: UseStoreCreditInput): Promise<UseStoreCreditOutput>
}

// use-cases/customers/SearchCustomers.ts
interface SearchCustomersInput {
  storeId: string
  query: string
  limit?: number
}

export class SearchCustomers {
  async execute(input: SearchCustomersInput): Promise<Customer[]>
}
```

### Quickstart Guide (`quickstart.md`)

**Developer Setup**:

1. Database migration: Run `011_add_customer_loyalty_tables.sql`
2. Install dependencies (if new): None (uses existing Vue, Vite, SQLite stack)
3. Seed loyalty tier configuration (optional): Insert default BRONZE/SILVER/GOLD tiers
4. Run tests: `npm run test:unit -- --grep "customer"`
5. Start dev server: `npm run dev`
6. Navigate to `/customers` to access customer management

**Testing**:
- Unit tests: `npm run test:unit -- src/use-cases/customers`
- E2E tests: `npm run test:e2e -- tests/e2e/customer-enrollment.spec.ts`

**Key Workflows**:
1. Create customer → Link to sale → Earn points → View receipt
2. Search customer by mobile → Redeem points → Apply discount → Complete sale
3. Process return → Issue store credit → Use credit on new sale
4. View customer detail → Purchase history → Loyalty transactions
5. Generate loyalty report → Export to CSV

---

## Phase 2: Tasks (Not Created by /plan)

Phase 2 tasks will be generated by the `/tasks` command based on user stories in `spec.md`. This phase is **NOT** part of the `/plan` command output.

Expected task categories:
- P1: Create customer profile at checkout
- P2: Loyalty points earning and balance tracking
- P3: Loyalty points redemption
- P4: Store credit issuance and payment
- P5: Customer purchase history
- Testing: Unit tests, E2E tests for each priority

---

## Implementation Notes

### Reusable Components

**DataTable Component** (`src/components/ui/data-table/`):
- Base component used for: Customer list, Purchase history, Loyalty transaction log
- Features: Sorting, filtering, pagination, row selection, bulk actions
- Customization via slots: custom columns, action buttons, filters
- Based on Tanstack Table (Vue) + shadcn-vue styling

**Form Components**:
- Reuse existing shadcn-vue forms: Input, Select, DatePicker, Dialog, Tabs
- Validation with Zod schemas (consistent with project patterns)
- Error handling with Alert components
- Mobile number input with Philippine format validation

### Loyalty Points Calculation

**Earning Logic** (per FR-006, FR-007):
1. Get customer's current loyalty tier (BRONZE/SILVER/GOLD)
2. Lookup tier's earn rate from loyalty_tiers table (default: Bronze 1%, Silver 2%, Gold 3%)
3. Calculate points: `FLOOR(saleTotal * earnRate)` - always round down
4. Base calculation on final amount paid (after discounts, including tax per assumption #7)
5. Create loyalty_transaction with type=EARN, positive points, reference to sale

**Redemption Logic** (per FR-012, FR-013):
1. Validate customer has sufficient points balance
2. Validate redemption meets minimum threshold (e.g., 100 points)
3. Get redemption rate (default 1 point = ₱1)
4. Calculate discount: `pointsToRedeem * redemptionRate`
5. Create loyalty_transaction with type=REDEEM, negative points
6. Apply cart-level discount with discount_type=LOYALTY_REDEMPTION

**Balance Management**:
- Denormalized balance stored in customers.points_balance for performance
- Updated atomically within SQL transaction when loyalty_transaction created
- Reconciliation function: `SELECT SUM(points) FROM loyalty_transactions WHERE customer_id = ?` compared to stored balance
- Variance detection triggers warning for manual review

### Store Credit Workflow

**Issuance** (per FR-018, FR-019):
1. Manager initiates credit issuance (return refund or manual adjustment)
2. System validates manager has `store_credit:issue` permission
3. Create store_credit_transaction with type=ISSUE, positive amount, reason
4. Update customers.credit_balance atomically
5. Log to audit_ledger with event_type=STORE_CREDIT_ISSUED, user_id, amount

**Usage as Payment** (per FR-021, FR-022):
1. Cashier applies store credit during checkout
2. System checks customer credit_balance >= requested amount
3. Calculate amount to use: `MIN(requested, credit_balance, sale_total)`
4. Create store_credit_transaction with type=USE, negative amount
5. Create sale_payment record with payment_method=STORE_CREDIT, reference to transaction
6. Update customers.credit_balance atomically

**Multi-Tender Example**:
- Sale total: ₱1,200
- Customer credit balance: ₱800
- Apply ₱800 store credit → Remaining ₱400
- Tender ₱400 cash → Sale complete
- sale_payments: [{ method: STORE_CREDIT, amount: 800 }, { method: CASH, amount: 400 }]

### Customer Search

**Search Strategy**:
- MVP: LIKE query with indexes on mobile, name columns
- Query: `SELECT * FROM customers WHERE mobile LIKE ? OR name LIKE ? LIMIT 20`
- Mobile exact match takes priority (indexed lookup)
- Name uses prefix matching (`name LIKE 'query%'`)
- Debounced input (300ms delay) to reduce query frequency

**Future Enhancement**:
- SQLite FTS5 full-text search for advanced name matching
- Search history/recent customers for quick access
- Customer barcode/QR code scanning

### Purchase History

**Query Optimization**:
```sql
SELECT
  s.id as sale_id,
  s.invoice_id,
  s.sale_type,
  s.total as sale_total,
  s.loyalty_points_earned,
  s.loyalty_points_redeemed,
  s.created_at,
  u.display_name as cashier_name,
  COALESCE(sc.amount, 0) as credit_used
FROM sales s
LEFT JOIN users u ON s.cashier_user_id = u.id
LEFT JOIN store_credit_transactions sc ON sc.reference_sale_id = s.id AND sc.type = 'USE'
WHERE s.customer_id = ?
ORDER BY s.created_at DESC
LIMIT ? OFFSET ?
```

**Performance**:
- Index on sales.customer_id for fast filtering
- Pagination (20 items per page) to handle large histories
- Lazy load sale line items (only fetch when detail expanded)
- Date range filter indexed on sales.created_at

### Tier Management

**Tier Configuration** (loyalty_tiers table):
```sql
INSERT INTO loyalty_tiers (id, store_id, tier_code, tier_name, tier_order, earn_rate, redemption_rate) VALUES
('tier-bronze', 'store-001', 'BRONZE', 'Bronze Member', 1, 0.01, 1.0),
('tier-silver', 'store-001', 'SILVER', 'Silver Member', 2, 0.02, 1.0),
('tier-gold', 'store-001', 'GOLD', 'Gold Member', 3, 0.03, 1.0);
```

**Tier Upgrade** (future):
- Manual: Manager updates customer.loyalty_tier via CustomerDetailView
- Automatic (out of scope for MVP): Triggered by total_points_earned or lifetime spend thresholds
- When tier changes, new earn rate applies to next transaction (no retroactive recalculation per assumption #8)

### Audit Logging

**Customer Profile Changes** (per FR-028):
```typescript
await auditLedger.log({
  eventType: 'CUSTOMER_CREATED',
  entityType: 'CUSTOMER',
  entityId: customer.id,
  actorUserId: currentUser.id,
  payload: { name: customer.name, mobile: customer.mobile, tier: customer.loyaltyTier }
})
```

**Store Credit Issuance** (per FR-029):
```typescript
await auditLedger.log({
  eventType: 'STORE_CREDIT_ISSUED',
  entityType: 'CUSTOMER',
  entityId: customer.id,
  actorUserId: issuedByUserId,
  payload: { amount, reason, approvedBy: approvedByUserId }
})
```

### Receipt Integration

**Loyalty Points on Receipt** (per FR-010):
```
Thank you Maria Santos!

Points earned: +25
Total points: 175

Bronze Member | Mobile: 0917-123-4567
```

**Store Credit on Receipt** (per FR-023):
```
PAYMENT BREAKDOWN
-----------------------------------------
Store Credit     ₱800.00
Cash             ₱400.00
-----------------------------------------
TOTAL PAID       ₱1,200.00

Remaining Credit: ₱0.00
```

### Performance Optimizations

- **Indexes**: Compound indexes on (customer_id, created_at) for transaction history queries
- **Denormalized Balances**: Store points_balance and credit_balance in customers table, update atomically
- **Reconciliation**: Background job to verify balances match sum of transactions (detect data integrity issues)
- **Pagination**: Limit customer list to 50 per page, purchase history to 20 per page
- **Caching**: Cache active customer in Pinia store during checkout session
- **Batch Operations**: Bulk customer import uses batch INSERT (100 rows per transaction)

---

## Deployment Checklist

- [ ] Database migration 011 applied to production database
- [ ] Loyalty tier configuration seeded (BRONZE/SILVER/GOLD default rates)
- [ ] Customer search tested with 50K+ customer dataset
- [ ] Points calculation tested with edge cases (zero points, tier changes, returns)
- [ ] Store credit tested with multi-tender payments (credit + cash/card)
- [ ] Balance reconciliation verified (points_balance == SUM(loyalty_transactions.points))
- [ ] Receipt printing shows correct points earned/redeemed and credit used
- [ ] Permission checks verified (only managers can issue store credit)
- [ ] Audit logging verified (customer changes, credit issuance logged)
- [ ] Offline functionality verified (all operations work without network)
- [ ] Mobile number validation tested with Philippine formats
- [ ] Purchase history loads in < 2s for customers with 100+ transactions
- [ ] Customer linking tested during checkout (before and after items scanned)

---

## References

- **Spec**: [spec.md](./spec.md) - Feature requirements and user stories
- **Constitution**: `.specify/memory/constitution.md` - Core principles
- **Architecture**: `.docs/02-architecture.md` - Layered design, Customers module (section 4.1)
- **Data Model**: `.docs/03-data-model.md` - Core entities, sales.customer_id linkage
- **Requirements**: `.docs/01-requirements.md` - Section 1.5 (Customers: profiles, loyalty, store credit)
- **Testing Standards**: `.docs/12-testing-and-quality.md` - Testing requirements
- **Audit & Security**: `.docs/08-security-and-audit.md` - Audit ledger requirements