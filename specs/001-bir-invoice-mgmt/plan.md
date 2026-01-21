# Implementation Plan: BIR Invoice & Receipt Management

**Branch**: `001-bir-invoice-mgmt` | **Date**: 2026-01-21 | **Spec**: [spec.md](./spec.md)

## Summary

Implement comprehensive BIR-compliant invoice and receipt management system for Philippines market compliance. Features include automated invoice generation (VAT Invoice, Non-VAT Invoice, Official Receipt) at point of sale, invoice series management with sequential numbering (prefix, starting number, ATP/ATG authorization), fiscal machine profile storage (PTU, ATP, MIN, accreditation metadata), BIR-compliant invoice templates with all required fields per RMC 77-2024, invoice immutability (append-only, no edits after finalization), invoice cancellation workflow with replacement invoices, reprint tracking with audit logs, and eSales Journal export format. System enforces that VAT-registered stores issue VAT Invoice for every sale, non-VAT stores issue Non-VAT Invoice for sales ≥ ₱500 or upon customer request, invoice numbers are never duplicated or reused (even if voided), and all invoice metadata is snapshotted at issuance time for immutability.

**Ownership Note**: This feature owns invoice **data generation and storage**. Feature 010 (Receipt & Invoice Output) owns invoice **rendering and printing**. This feature creates and persists invoice records; Feature 010 formats and outputs them to thermal printers/PDF.

## Technical Context

**Language/Version**: TypeScript 5.x, Vue 3 (Composition API)
**Primary Dependencies**: Vue 3, Pinia (state management), Vue Router, shadcn-vue (UI components), Vite, better-sqlite3 (Node.js SQLite driver)
**Storage**: SQLite (local database, offline-first)
**Testing**: Vitest (unit tests), Playwright (E2E tests)
**Target Platform**: Desktop (Electron) - primary, Mobile (Capacitor) - future
**Project Type**: Web application (Vue SPA with future Electron/Capacitor wrappers)
**Performance Goals**: Invoice generation < 500ms, series lookup < 50ms, eSales export < 5s for 10,000 invoices
**Constraints**: Offline-capable (100% SQLite), all operations atomic (SQL transactions), BIR-compliant field validation, immutable after issuance, audit all lifecycle events
**Scale/Scope**: Support 100+ invoice series per store, 1M+ invoices per year per store, VAT rate changes with historical accuracy

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle Compliance

✅ **I. Offline-First**: All invoice operations (generation, series management, exports) work 100% offline using local SQLite
✅ **II. Data Integrity & Auditability**: All invoice lifecycle events logged to audit_ledger with hash chain; invoices append-only and immutable after issuance
✅ **III. Compliance-Oriented**: BIR invoicing requirements (RMC 77-2024, RR 6-2022, RMO 24-2023) are mandatory and enforced at application level
✅ **IV. Test-Driven Development**: Each user story (P1-P4) has test scenarios; tests written before implementation
✅ **V. Extensibility & Modularity**: Fiscal module is a bounded context; invoice templates pluggable; eSales export format extensible

### Gates

✅ **Security**: Invoice voiding requires supervisor approval; invoice series configuration restricted to `invoices:manage_series` permission
✅ **Performance**: Invoice number allocation uses database-level atomic increment with unique constraints; series lookup indexed
✅ **Technology**: Vue 3 + Pinia for invoice state, shadcn-vue Dialog/Form components, SQLite transactions, JSON snapshots for immutability
✅ **Compliance**: All BIR-required fields validated before invoice issuance; PTU/ATP/MIN metadata enforced; VAT calculations snapshotted
✅ **Documentation**: References `.docs/06-bir-compliance-ph.md` (Sections 3-9), `.docs/03-data-model.md` (Section 3.6: Fiscal layer)

**GATE STATUS**: ✅ PASS - No violations. All constitution principles satisfied. This is a CRITICAL BIR compliance feature.

## Project Structure

### Documentation (this feature)

```text
specs/001-bir-invoice-mgmt/
├── plan.md              # This file
├── research.md          # Phase 0: BIR invoice requirements (RMC 77-2024), series numbering algorithms, VAT calculation rules
├── data-model.md        # Phase 1: Database schema (invoices, invoice_series, fiscal_machine_profiles, invoice_lines with indexes and constraints)
├── quickstart.md        # Phase 1: Developer setup guide, test invoice issuance, eSales export testing
├── contracts/           # Phase 1: API contracts
│   ├── composables.ts   # useInvoiceGenerator, useInvoiceSeries, useInvoiceHistory, useFiscalProfile
│   └── use-cases.ts     # GenerateInvoice, CancelInvoice, ReprintInvoice, ExportESalesJournal
└── tasks.md             # Phase 2: Implementation tasks (created by /tasks command)
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── ui/                              # shadcn-vue base components (reused)
│   │   ├── data-table/                  # Reusable DataTable component
│   │   ├── dialog/
│   │   ├── form/
│   │   ├── button/
│   │   ├── card/
│   │   ├── badge/
│   │   ├── alert/
│   │   └── separator/
│   ├── invoice/                         # Feature-specific components
│   │   ├── InvoiceStatusBadge.vue       # Display invoice status (ISSUED/VOIDED/REFUNDED)
│   │   ├── InvoiceTypeIndicator.vue     # Display invoice type (VAT/NON_VAT/OR)
│   │   ├── InvoiceDetailCard.vue        # Invoice header details
│   │   ├── InvoiceLineItemsTable.vue    # Invoice line items table
│   │   ├── VATBreakdownCard.vue         # VAT breakdown display
│   │   ├── InvoiceHistoryTable.vue      # Invoice history list
│   │   ├── InvoiceSearchDialog.vue      # Search invoices
│   │   ├── VoidInvoiceDialog.vue        # Void invoice form
│   │   └── ReprintInvoiceDialog.vue     # Reprint confirmation
│   ├── series/                          # Invoice series management
│   │   ├── SeriesManagementTable.vue    # Series list
│   │   ├── SeriesFormDialog.vue         # Create/edit series
│   │   ├── SeriesStatusCard.vue         # Series summary
│   │   └── SeriesWarningAlert.vue       # Alert when series near ending
│   ├── fiscal/                          # Fiscal machine profile
│   │   ├── FiscalProfileCard.vue        # Display PTU/MIN/ATP details
│   │   ├── FiscalProfileForm.vue        # Edit PTU/ATP/MIN metadata
│   │   ├── PTUCardPreview.vue           # Printable PTU card
│   │   └── FiscalFooterPreview.vue      # Invoice footer preview
│   └── shared/
│       ├── CurrencyDisplay.vue          # Format PHP currency
│       ├── StatusBadge.vue              # Status indicators
│       ├── DateDisplay.vue              # Format dates
│       └── DateRangePicker.vue          # Date range selector
│
├── composables/
│   ├── useInvoiceGenerator.ts           # Invoice generation logic
│   ├── useInvoiceSeries.ts              # Series CRUD, number allocation
│   ├── useInvoiceHistory.ts             # Invoice queries, filters
│   ├── useFiscalProfile.ts              # PTU/ATP/MIN management
│   ├── useInvoiceValidation.ts          # BIR field validation
│   ├── useESalesExport.ts               # eSales Journal export
│   └── useDatabase.ts                   # SQLite database access
│
├── use-cases/
│   ├── invoice/
│   │   ├── GenerateInvoice.ts           # Generate invoice at sale finalization
│   │   ├── CancelInvoice.ts             # Cancel invoice (mark VOIDED)
│   │   ├── ReprintInvoice.ts            # Reprint historical invoice
│   │   ├── GetInvoiceSnapshot.ts        # Retrieve immutable invoice snapshot
│   │   ├── ValidateInvoiceFields.ts     # Validate BIR-required fields
│   │   └── ExportESalesJournal.ts       # Generate eSales Journal CSV
│   ├── series/
│   │   ├── CreateInvoiceSeries.ts       # Create invoice series
│   │   ├── AllocateInvoiceNumber.ts     # Atomically allocate next number
│   │   ├── ValidateSeriesAvailability.ts # Check series availability
│   │   └── GetSeriesSummary.ts          # Series summary report
│   ├── fiscal/
│   │   ├── UpdateFiscalProfile.ts       # Update PTU/ATP/MIN metadata
│   │   ├── GeneratePTUCard.ts           # Generate printable PTU card
│   │   └── ValidatePTUMetadata.ts       # Validate PTU/ATP/MIN fields
│
├── stores/
│   ├── invoiceStore.ts                  # Pinia store for invoices
│   ├── seriesStore.ts                   # Pinia store for invoice series
│   ├── fiscalProfileStore.ts            # Pinia store for PTU/ATP/MIN
│   └── salesStore.ts                    # Extended with invoice_id
│
├── db/
│   ├── schema/
│   │   ├── invoices.sql                 # Invoices, invoice_lines, invoice_series, fiscal_machine_profiles
│   │   └── migrations/
│   │       └── 001_add_invoice_tables.sql
│   └── repositories/
│       ├── InvoiceRepository.ts         # Invoice CRUD
│       ├── InvoiceLineRepository.ts     # Invoice lines CRUD
│       ├── InvoiceSeriesRepository.ts   # Series CRUD, atomic allocation
│       ├── FiscalProfileRepository.ts   # Fiscal profile CRUD
│       └── InvoiceQueryRepository.ts    # Complex queries
│
├── router/
│   ├── index.ts                         # Vue Router
│   └── routes/
│       └── invoices.ts                  # Invoice routes
│
├── views/
│   ├── invoice/
│   │   ├── InvoiceHistoryView.vue       # Invoice history screen
│   │   ├── InvoiceDetailView.vue        # Detailed invoice view
│   │   └── SeriesManagementView.vue     # Series management
│   ├── fiscal/
│   │   └── FiscalProfileView.vue        # Fiscal profile settings
│   └── register/
│       └── RegisterView.vue             # Enhanced with invoice generation
│
├── utils/
│   ├── invoiceNumberFormatter.ts        # Format invoice number
│   ├── vatCalculator.ts                 # VAT calculations
│   ├── birFieldValidator.ts             # BIR field validation
│   ├── esalesFormatter.ts               # eSales CSV formatting
│   └── currencyFormatter.ts             # PHP currency formatting
│
└── types/
    ├── invoice.ts                       # Invoice interfaces
    ├── invoiceSeries.ts                 # Series interfaces
    ├── fiscalProfile.ts                 # Fiscal profile interfaces
    └── esales.ts                        # eSales export interfaces

tests/
├── unit/
│   ├── composables/
│   │   ├── useInvoiceGenerator.spec.ts
│   │   ├── useInvoiceSeries.spec.ts
│   │   └── useESalesExport.spec.ts
│   ├── use-cases/
│   │   ├── GenerateInvoice.spec.ts
│   │   ├── CancelInvoice.spec.ts
│   │   └── AllocateInvoiceNumber.spec.ts
│   └── utils/
│       ├── vatCalculator.spec.ts
│       └── esalesFormatter.spec.ts
│
└── e2e/
    ├── invoice-generation.spec.ts
    ├── invoice-voiding.spec.ts
    ├── invoice-reprinting.spec.ts
    ├── series-management.spec.ts
    ├── esales-export.spec.ts
    └── fiscal-profile.spec.ts
```

**Structure Decision**: Vue 3 SPA with layered architecture (UI → Composables → Use-Cases → Repositories → Database). BIR Invoice Management is a critical bounded context within the Fiscal module. Follows existing project patterns with shadcn-vue components. Offline-first with 100% SQLite storage and atomic transactions. Immutability enforced by JSON snapshots at invoice issuance time.

## Complexity Tracking

> No constitution violations. This section is not applicable.

---

## Phase 0: Research

**Output**: `research.md`

### Research Tasks

1. **BIR Invoice Requirements (RMC 77-2024 Analysis)**
   - Research RMC 77-2024 Digest and Annex A1-B6 sample invoice formats
   - Study required fields for VAT Invoice vs Non-VAT Invoice vs Official Receipt
   - Investigate buyer information requirements (TIN, name, address for B2B vs retail)
   - Research "Invoice" labeling prominence requirements

2. **Invoice Series Numbering Algorithms**
   - Research sequential numbering patterns (prefix + zero-padded number)
   - Study ATP/ATG authorization range enforcement
   - Investigate atomic number allocation strategies
   - Research gap prevention mechanisms

3. **PTU/ATP/MIN Metadata Requirements**
   - Research PTU (Permit to Use) display requirements
   - Study ATP vs ATG differences
   - Investigate MIN format and usage
   - Research supplier accreditation display

4. **VAT Calculation and Rate Changes**
   - Research current VAT rate (12%)
   - Study VAT calculation formulas
   - Investigate VAT rate snapshot requirements
   - Research mixed cart handling

5. **Invoice Immutability and Correction Workflows**
   - Research append-only invoice requirements
   - Study invoice voiding workflows
   - Investigate correction approaches

6. **eSales Journal Export Format**
   - Research BIR eSales Journal format
   - Study required columns
   - Investigate export requirements

7. **SQLite Atomic Operations**
   - Research transaction isolation levels
   - Study unique constraints
   - Investigate locking strategies

**Research Deliverables**:
- BIR invoice field checklist
- Invoice numbering algorithm specification
- PTU/ATP/MIN metadata schema
- VAT calculation formulas
- Invoice lifecycle state machine diagram
- eSales Journal CSV format specification
- SQLite transaction strategy

---

## Phase 1: Design & Contracts

**Prerequisites**: `research.md` complete

### Data Model (`data-model.md`)

**See full schema in Phase 1 output - includes:**
1. `invoices` table with BIR-compliant fields
2. `invoice_lines` table for item-level details
3. `invoice_series` table for sequential numbering
4. `fiscal_machine_profiles` table for PTU/ATP/MIN
5. Audit ledger extensions
6. All indexes and constraints

### API Contracts (`contracts/`)

**See full contracts in Phase 1 output - includes:**
- `useInvoiceGenerator` composable
- `useInvoiceSeries` composable
- `useInvoiceHistory` composable
- `useFiscalProfile` composable
- `useESalesExport` composable
- All use-case signatures

### Quickstart Guide (`quickstart.md`)

**See full guide in Phase 1 output - includes:**
- Database migration steps
- Seed data examples
- Testing workflows
- Sample invoice data
- eSales CSV format

---

## Phase 2: Tasks (Not Created by /plan)

Phase 2 tasks will be generated by the `/tasks` command. Expected task categories:
- P1: Issue compliant invoice at point of sale
- P2: Manage invoice series and sequential numbering
- P3: Store and display PTU/ATP/MIN metadata
- P4: Track invoice lifecycle and status changes
- Testing: Unit tests, E2E tests for each priority

---

## Implementation Notes

### Key Algorithms

**Invoice Number Allocation** (Atomic):
```typescript
// Lock series row, increment atomically, format number
async function allocateInvoiceNumber(seriesId: string): Promise<string> {
  return db.transaction('EXCLUSIVE', async (tx) => {
    const series = await tx.query('SELECT ... FOR UPDATE').get(seriesId)
    const nextNumber = series.current_number + 1
    await tx.query('UPDATE ... SET current_number = ?').run(nextNumber)
    return `${series.series_prefix}${nextNumber.toString().padStart(8, '0')}`
  })
}
```

**VAT Calculation** (with snapshot):
```typescript
// VAT-inclusive calculation: vatable / (1 + rate) * rate
function calculateVAT(lines: Line[], vatRate: number): VATBreakdown {
  const gross = sum(lines.map(l => l.subtotal - l.discount))
  const exempt = sum(lines.filter(l => l.tax_class === 'VAT_EXEMPT'))
  const vatable = gross - exempt
  const vat = vatable * vatRate / (1 + vatRate)
  const net = gross + vat
  return { gross, exempt, vatable, vat, net, vat_rate: vatRate }
}
```

**eSales Export** (CSV format):
```typescript
// Generate BIR-compliant CSV with all required columns
function generateESalesCSV(invoices: Invoice[]): string {
  const headers = ['InvoiceNumber', 'InvoiceDate', 'InvoiceType', ...]
  const rows = invoices.map(inv => formatESalesRow(inv))
  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
}
```

### BIR Compliance Checklist

- [ ] "Invoice" prominently displayed (VAT Invoice / Non-VAT Invoice)
- [ ] Seller TIN, name, address on all invoices
- [ ] Buyer info fields available (TIN, name, address for B2B)
- [ ] VAT breakdown shown (VATable, VAT amount, VAT-Exempt)
- [ ] PTU/MIN/ATP in footer
- [ ] Supplier accreditation in footer
- [ ] No "valid until" phrases
- [ ] Sequential numbering (no gaps, no reuse)
- [ ] Immutable after issuance
- [ ] eSales Journal export

---

## Deployment Checklist

- [ ] Database migration 001 applied
- [ ] Fiscal machine profile configured (PTU/MIN/ATP/supplier)
- [ ] Invoice series created (VAT, Non-VAT, OR)
- [ ] VAT rate configured (12%, effective date)
- [ ] BIR field validation tested
- [ ] Invoice numbering tested (atomic, no duplicates)
- [ ] Invoice immutability verified
- [ ] Voiding workflow tested (supervisor approval)
- [ ] Reprinting tested (audit trail)
- [ ] eSales export tested (CSV format)
- [ ] Series ending alert tested (< 100 remaining)
- [ ] VAT calculation accuracy verified
- [ ] Offline functionality verified
- [ ] Permission checks verified
- [ ] Audit logging verified
- [ ] Integration with Sales Register tested
- [ ] PTU card generation tested

---

## References

- **Spec**: [spec.md](./spec.md) - Feature requirements and user stories
- **Constitution**: `.specify/memory/constitution.md` - Core principles
- **BIR Compliance**: `.docs/06-bir-compliance-ph.md` - BIR invoice requirements
  - Section 3: Invoicing rules & transitions
  - Section 4: Minimum required information for VAT
  - Section 5: PTU / POS machine rules
  - Section 6: PTU validity period (no "valid until")
  - Section 7: Accreditation & registration
  - Section 9: Implementation requirements
- **Data Model**: `.docs/03-data-model.md` - Section 3.6 (Fiscal layer)
- **Architecture**: `.docs/02-architecture.md` - Layered design
- **Security**: `.docs/08-security-and-audit.md` - Audit logging
- **BIR Official Issuances**:
  - RMC 77-2024: https://bir-cdn.bir.gov.ph/BIR/pdf/RMC%20No.%2077-2024%20Digest.pdf
  - RMC 77-2024 Annex: https://bir-cdn.bir.gov.ph/BIR/pdf/RMC%20No.%2077-2024%20Annex%20A1-B6.pdf
  - RR 6-2022: https://bir-cdn.bir.gov.ph/local/pdf/RR%206-2022_copy.pdf
  - RMO 24-2023: https://bir-cdn.bir.gov.ph/local/pdf/RMO%20No.%2024-2023%20Digest%20FINAL.pdf
  - RR 11-2025: https://bir-cdn.bir.gov.ph/BIR/pdf/RR%2011-2025%20Digest.pdf
