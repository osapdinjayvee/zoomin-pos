# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ZoomIn POS is an **offline-first** Point of Sale application for the Philippines market, built with Vue 3, TypeScript, and SQLite. The system is designed for multi-platform deployment (Electron desktop and Capacitor mobile) with strict compliance to Philippine BIR (Bureau of Internal Revenue) requirements.

## Development Commands

### Core Development
```bash
npm run dev              # Start development server with hot-reload
npm run build            # Type-check and build for production
npm run preview          # Preview production build
```

### Code Quality
```bash
npm run lint             # Run ESLint with auto-fix
npm run format           # Format code with Prettier
npm run type-check       # Run TypeScript type checking
```

### Testing
```bash
npm run test:unit        # Run unit tests with Vitest
npm run test:unit -- --watch  # Run unit tests in watch mode

# E2E tests with Playwright
npx playwright install   # First-time setup: install browsers
npm run test:e2e         # Run all end-to-end tests
npm run test:e2e -- --project=chromium  # Run on specific browser
npm run test:e2e -- tests/example.spec.ts  # Run specific test file
npm run test:e2e -- --debug  # Run tests in debug mode
```

## Architecture Overview

### Layered Design Principles

The codebase follows a strict layered architecture with dependency rules:

1. **UI Layer** (Vue components + Pinia stores)
   - No direct database calls
   - Calls use-case layer only

2. **Use-Case Layer** (application services)
   - Named actions like `PerformSale`, `OpenShift`, `ReceiveStock`
   - Orchestrates domain logic and repositories
   - Examples: `src/use-cases/`

3. **Domain Layer**
   - Entities, value objects
   - Business rules: pricing, tax, validation
   - Pure TypeScript, no framework dependencies

4. **Infrastructure Layer**
   - SQLite repository implementations
   - Hardware adapters (printers, scanners, cash drawers)
   - External integrations

**Dependency Rule**: UI → Use-Cases → Domain ← Infrastructure (implements interfaces)

### Modular Structure (Bounded Contexts)

The system is organized into modules (bounded contexts):
- **Catalog**: Products, variants, price lists
- **Inventory**: Stock movements, counts, transfers
- **Sales**: Carts, tenders, invoices, returns
- **Customers**: Profiles, loyalty, store credit
- **Cash Management**: Shifts, cash drawer events
- **Fiscal (PH BIR)**: Invoice rules, series, journals, audit immutability
- **Security**: Users, roles, permissions
- **Reporting**: Local reports and exports
- **Sync** (phase 2): Change tracking, replication

### Offline-First Strategy

- **Local SQLite is the source of truth** - all writes go to local DB first
- All core flows (sales, inventory, compliance) **must function offline**
- Use SQL transactions for all financial operations
- Audit ledger entries are created for all major actions
- Hash chains for tamper detection (see `.docs/08-security-and-audit.md`)

### Planned Platform Targets

- **Desktop (Electron + Vue)**: Primary cashier station with USB/HID device support
- **Mobile (Capacitor + Vue)**: Roving sales, stock counts, handheld receiving
- **Shared Core Packages**: Domain models, use-cases, validation, tax engine, fiscal module

Current implementation is Vue 3 SPA; Electron/Capacitor wrappers will be added later.

## Technology Stack

- **Framework**: Vue 3 (Composition API)
- **Build Tool**: Vite
- **Language**: TypeScript
- **State Management**: Pinia
- **Router**: Vue Router
- **Styling**: Tailwind CSS 4.x with shadcn-vue components
- **UI Components**: shadcn-vue (New York style) + lucide-vue-next icons
- **Testing**: Vitest (unit) + Playwright (e2e)
- **Database** (planned): SQLite with better-sqlite3 (desktop) / Capacitor SQLite (mobile)

## Path Aliases

The project uses `@` alias for cleaner imports:
```typescript
import { cn } from '@/lib/utils'
import MyComponent from '@/components/MyComponent.vue'
```

Configured in:
- `vite.config.ts`: `alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }`
- `tsconfig.json`: `paths: { "@/*": ["./src/*"] }`
- `components.json`: shadcn-vue component paths

## shadcn-vue Configuration

UI components use shadcn-vue with:
- **Style**: new-york
- **Base color**: neutral
- **CSS variables**: enabled
- **Icon library**: lucide
- **Component path**: `@/components/ui`
- **Utils**: `@/lib/utils` (exports `cn()` function for conditional classes)

## Critical Compliance Requirements

### BIR Compliance (NON-NEGOTIABLE)

This system **must comply with Philippine BIR requirements**. Key rules:

1. **Invoicing Requirements**
   - VAT-registered: Issue VAT Invoice for every sale
   - Non-VAT: Issue Non-VAT Invoice for sales ≥₱500 (or if buyer requests)
   - Store ATP (Authority to Print), PTU (Permit to Use), MIN (Machine Identification Number)
   - All required fields must be present and immutable after issuance

2. **Fiscal Data Integrity**
   - Financial records are **append-only** and **tamper-evident**
   - Use hash chains for audit trail (see `.docs/08-security-and-audit.md`)
   - Never mutate historical fiscal records; use correction/adjustment entries
   - All invoice data must be stored as immutable snapshots

3. **Required Exports**
   - eSales Journal export capability
   - Z-reading (end-of-day summaries)
   - Audit logs with actor tracking

4. **Prohibited Features**
   - No "Training Mode" in production builds
   - No sales suppression mechanisms
   - No unauthorized tampering with posted transactions

See `.docs/06-bir-compliance-ph.md` for complete engineering specifications.

### Data Model Principles

- Everything scoped to `store_id` (branch-level isolation)
- Use SQL transactions for financial operations
- Create audit ledger entries for: sales, refunds, voids, shifts, cash events, inventory adjustments
- Snapshot computed values (subtotal, tax_total, etc.) for immutability
- Never rely on derived queries for fiscal values

Detailed schema: `.docs/03-data-model.md`

## Development Workflow

### Definition of Done (DoD)

All features must satisfy:
- [ ] UI implementation complete
- [ ] Domain logic implemented
- [ ] Persistence layer functional
- [ ] Audit logging in place
- [ ] Tests written and passing
- [ ] Offline functionality verified
- [ ] Permissions/RBAC implemented
- [ ] Export/backup capability (where applicable)

### Testing Requirements

- **Test-Driven Development is mandatory**
- Features must be covered by tests **before** implementation
- Unit tests: `src/__tests__/` (Vitest)
- E2E tests: `e2e/` (Playwright)

See `.docs/12-testing-and-quality.md` for quality standards.

### Code Review

- All changes require code review
- All PRs must verify compliance with core principles (see Constitution below)
- Compliance features require deployment approval

## Core Principles (from Constitution)

These principles are **NON-NEGOTIABLE** and supersede all other practices:

1. **Offline-First**: Store must operate for days without internet
2. **Data Integrity & Auditability**: Append-only financial records with hash chains
3. **Compliance-Oriented**: BIR requirements are mandatory
4. **Test-Driven Development**: Tests before implementation
5. **Extensibility & Modularity**: Integrations as plugins, bounded contexts

Full constitution: `.specify/memory/constitution.md`

## Important Documentation

Comprehensive documentation is in `.docs/`:
- `00-product-vision.md` - Product vision and goals
- `01-requirements.md` - Functional and non-functional requirements
- `02-architecture.md` - **Architecture patterns and layering (critical)**
- `03-data-model.md` - **Complete SQLite schema (critical)**
- `04-ui-ux.md` - UI/UX guidelines
- `05-workflows.md` - User workflows
- `06-bir-compliance-ph.md` - **BIR compliance spec (critical)**
- `07-sync-and-api.md` - Sync strategy (phase 2)
- `08-security-and-audit.md` - Security and hash chain implementation
- `09-printing-and-peripherals.md` - Hardware integration
- `11-dev-setup.md` - Monorepo and build setup
- `12-testing-and-quality.md` - Testing standards
- `15-ai-implementation-playbook.md` - AI-assisted development guide

## Key Constraints

- **Node.js version**: ^20.19.0 || >=22.12.0
- **Security**: Role-based access control, encryption of sensitive data
- **Performance**: Fast cashier UX, optimized for keyboard and barcode scanning
- **Database**: SQLite for local storage
- **Future platforms**: Electron (desktop) and Capacitor (mobile)

## Plugin Architecture

Integrations (payments, printers, e-commerce, accounting) must be implemented as **plugins behind interfaces**:

```typescript
// Example interface pattern
export interface ReceiptPrinter {
  print(payload: PrintPayload): Promise<void>
}

export interface PaymentProvider {
  authorize(request: PaymentRequest): Promise<PaymentResult>
}
```

Do not bake integrations into core; use dependency injection.

## Migration Strategy

- Schema version stored in `meta` table
- Apply migration scripts in order
- Use additive changes only
- Never destructively modify fiscal tables
- Migrate old data forward with archival columns if needed