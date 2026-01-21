# Implementation Plan: Receipt & Invoice Output

**Branch**: `010-receipt-invoice-output` | **Date**: 2026-01-21 | **Spec**: [spec.md](./spec.md)

## Summary

Implement BIR-compliant thermal receipt printing with ESC/POS command generation, invoice template rendering, reprint functionality with audit logging, cash drawer integration, print failure handling, and optional PDF generation. Supports 80mm/58mm thermal printers, configurable templates per store, real-time print queue management, and offline-first printing using stored invoice snapshots. Includes preview before print, printer status detection, and comprehensive error recovery workflows.

**Ownership Note**: This feature owns invoice **rendering and printing**. Feature 001 (BIR Invoice & Receipt Management) owns invoice **data generation and storage**. This feature reads invoice records from Feature 001 and formats/prints them to thermal printers/PDF.

**Dependencies**: Feature 001 (BIR Invoice Management) - invoice data source for printing

## Technical Context

**Language/Version**: TypeScript 5.x, Vue 3 (Composition API)
**Primary Dependencies**: Vue 3, Pinia, Vue Router, shadcn-vue, Vite, better-sqlite3, escpos (ESC/POS library), jspdf (PDF generation)
**Storage**: SQLite (local database, offline-first)
**Testing**: Vitest (unit tests), Playwright (E2E tests)
**Target Platform**: Desktop (Electron) - primary, Mobile (Capacitor with Bluetooth printing) - future
**Project Type**: Web application (Vue SPA with Electron wrapper for printer access)
**Performance Goals**: Print within 3 seconds, drawer kick < 500ms, PDF generation < 5 seconds
**Constraints**: Offline-capable (100% SQLite), BIR-compliant templates, immutable invoice snapshots, non-blocking print operations
**Scale/Scope**: Support multiple printer types (USB/Network), 100+ print failures in queue, unlimited reprints with audit trail

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle Compliance

✅ **I. Offline-First**: All printing operations work 100% offline using local SQLite invoice snapshots and local printers
✅ **II. Data Integrity & Auditability**: All reprints and manual drawer opens logged to audit_ledger with hash chain
✅ **III. Compliance-Oriented**: Receipt templates render all BIR-required fields (PTU, MIN, ATP, VAT breakdown, supplier accreditation)
✅ **IV. Test-Driven Development**: Each user story (P1-P5) has test scenarios; tests written before implementation
✅ **V. Extensibility & Modularity**: Printing is a bounded context with plugin architecture for printer drivers (ESC/POS, PDF, custom)

### Gates

✅ **Security**: Reprint permission checks, supervisor approval for manual drawer open, audit logging
✅ **Performance**: ESC/POS rendering optimized for < 3s print time, non-blocking print operations
✅ **Technology**: Vue 3 + Pinia for print queue state, escpos library for ESC/POS generation, jspdf for PDF export
✅ **Compliance**: All BIR-required fields in templates (PTU/MIN/ATP, VAT breakdown, supplier accreditation, invoice date/number)
✅ **Documentation**: References `.docs/09-printing-and-peripherals.md`, `.docs/06-bir-compliance-ph.md`, `.docs/03-data-model.md`

**GATE STATUS**: ✅ PASS - No violations. All constitution principles satisfied.

## Project Structure

### Documentation (this feature)

```text
specs/010-receipt-invoice-output/
├── plan.md              # This file
├── research.md          # Phase 0: ESC/POS libraries, PDF generation, printer discovery
├── data-model.md        # Phase 1: receipt_templates, print_jobs, printer_configs tables
├── quickstart.md        # Phase 1: Developer setup, test printers, template examples
├── contracts/           # Phase 1: API contracts
│   ├── composables.ts   # usePrinter, useReceiptGenerator, usePrintQueue
│   └── use-cases.ts     # PrintReceipt, GenerateInvoice, ReprintInvoice
└── tasks.md             # Phase 2: Implementation tasks (created by /tasks command)
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── ui/                              # shadcn-vue base components (reused)
│   │   ├── dialog/
│   │   ├── alert/
│   │   ├── badge/
│   │   ├── button/
│   │   └── select/
│   ├── printing/                        # Printing components
│   │   ├── ReceiptPreview.vue           # Receipt preview (HTML mockup of thermal output)
│   │   ├── PrintFailureDialog.vue       # Retry/PDF/Mark as Printed options
│   │   ├── PrintQueueManager.vue        # View and retry failed prints
│   │   ├── PrinterStatusIndicator.vue   # Real-time printer status (online/offline/paper out)
│   │   ├── ReprintDialog.vue            # Reprint invoice with warning/audit
│   │   └── TemplateEditor.vue           # Visual template configuration (future)
│   ├── invoice/                         # Invoice detail components
│   │   ├── InvoiceDetailView.vue        # Invoice details with reprint/PDF buttons
│   │   └── InvoiceSearchDialog.vue      # Search invoices for reprint
│   └── shared/
│       ├── StatusBadge.vue              # Print status badges (SUCCESS/FAILED/PENDING)
│       └── ErrorAlert.vue               # Print error display
│
├── composables/
│   ├── usePrinter.ts                    # Printer operations (print, status, drawer kick)
│   ├── useReceiptGenerator.ts           # Generate ESC/POS commands from invoice data
│   ├── usePrintQueue.ts                 # Manage print queue (pending/failed prints)
│   ├── usePDFGenerator.ts               # Generate PDF invoices
│   ├── useTemplateRenderer.ts           # Render templates with data
│   └── useCashDrawer.ts                 # Cash drawer control (kick command)
│
├── use-cases/
│   ├── printing/
│   │   ├── PrintReceipt.ts              # Print receipt after sale (auto-print)
│   │   ├── ReprintInvoice.ts            # Reprint historical invoice with audit
│   │   ├── GenerateInvoicePDF.ts        # Generate PDF from invoice
│   │   ├── RetryFailedPrint.ts          # Retry print from queue
│   │   ├── MarkPrintAsResolved.ts       # Mark print as manual/resolved
│   │   ├── KickCashDrawer.ts            # Send drawer kick command
│   │   └── PreviewReceipt.ts            # Generate preview HTML
│   ├── invoice/
│   │   ├── GetInvoiceSnapshot.ts        # Retrieve immutable invoice snapshot
│   │   └── SearchInvoices.ts            # Search invoices for reprint
│
├── stores/
│   ├── printingStore.ts                 # Pinia store for print queue, printer status
│   └── printerConfigStore.ts            # Pinia store for printer settings
│
├── db/
│   ├── schema/
│   │   ├── printing.sql                 # receipt_templates, print_jobs, printer_configs tables
│   │   ├── invoices.sql                 # invoices, invoice_lines tables (extend existing)
│   │   ├── fiscal.sql                   # fiscal_machine_profiles table (extend existing)
│   │   └── migrations/
│   │       └── 010_add_printing_tables.sql
│   └── repositories/
│       ├── ReceiptTemplateRepository.ts # Template CRUD
│       ├── PrintJobRepository.ts        # Print queue management
│       ├── PrinterConfigRepository.ts   # Printer configuration
│       ├── InvoiceRepository.ts         # Invoice snapshots (extend existing)
│       └── FiscalMachineRepository.ts   # PTU/MIN/ATP data (extend existing)
│
├── lib/
│   ├── printing/
│   │   ├── escpos/
│   │   │   ├── ESCPOSGenerator.ts       # Generate ESC/POS byte commands
│   │   │   ├── commands.ts              # ESC/POS command constants (cut, drawer kick, etc.)
│   │   │   └── formatters.ts            # Text formatting (bold, align, font size)
│   │   ├── pdf/
│   │   │   ├── PDFInvoiceGenerator.ts   # Generate PDF using jspdf
│   │   │   └── templates.ts             # PDF layout templates
│   │   ├── templates/
│   │   │   ├── TemplateEngine.ts        # Template variable substitution
│   │   │   ├── BIRTemplateValidator.ts  # Validate template has all BIR fields
│   │   │   └── defaultTemplates.ts      # Default 80mm/58mm templates
│   │   └── printers/
│   │       ├── PrinterDiscovery.ts      # Detect available printers (OS API)
│   │       ├── PrinterDriver.ts         # Abstract printer interface
│   │       ├── USBPrinterDriver.ts      # USB printer implementation
│   │       └── NetworkPrinterDriver.ts  # Network printer implementation
│   └── utils/
│       ├── receiptFormatter.ts          # Format currency, align columns, truncate text
│       └── birFieldValidator.ts         # Validate BIR-required fields present
│
├── router/
│   └── routes/
│       └── printing.ts                  # Printing-related routes (print queue, settings)
│
├── views/
│   ├── printing/
│   │   ├── PrintQueueView.vue           # Print queue management screen
│   │   └── PrinterSettingsView.vue      # Printer configuration screen
│   ├── invoice/
│   │   ├── InvoiceDetailView.vue        # Invoice detail with reprint button
│   │   └── InvoiceHistoryView.vue       # Invoice history/search
│   └── settings/
│       └── ReceiptTemplatesView.vue     # Manage receipt templates
│
└── types/
    ├── printing.ts                      # ReceiptTemplate, PrintJob, PrinterConfig interfaces
    ├── invoice.ts                       # Invoice, InvoiceLine interfaces
    └── escpos.ts                        # ESC/POS command types

tests/
├── unit/
│   ├── composables/
│   │   ├── usePrinter.spec.ts           # Test printer operations
│   │   └── useReceiptGenerator.spec.ts  # Test ESC/POS generation
│   ├── use-cases/
│   │   ├── PrintReceipt.spec.ts         # Test receipt printing logic
│   │   └── ReprintInvoice.spec.ts       # Test reprint with audit
│   └── lib/
│       ├── ESCPOSGenerator.spec.ts      # Test ESC/POS command generation
│       └── TemplateEngine.spec.ts       # Test template rendering
│
└── e2e/
    ├── print-receipt.spec.ts            # Auto-print after sale, cash drawer kick
    ├── reprint-invoice.spec.ts          # Reprint with audit trail
    ├── print-failure.spec.ts            # Print failure recovery (retry/PDF/mark)
    └── pdf-generation.spec.ts           # PDF invoice generation
```

**Structure Decision**: Vue 3 SPA with Electron wrapper for printer access. Printing is a bounded context with layered architecture: UI components → Composables → Use-Cases → Repositories → ESC/POS/PDF libraries. ESC/POS command generation is abstracted behind PrinterDriver interface to support USB, network, and Bluetooth printers. Invoice snapshots stored in SQLite ensure reprints are always identical to original. Print queue persists failed prints for retry.

## Complexity Tracking

> No constitution violations. This section is not applicable.

---

## Phase 0: Research

**Output**: `research.md`

### Research Tasks

1. **ESC/POS Libraries for Node.js**
   - Research escpos, node-thermal-printer, electron-pos-printer libraries
   - Study ESC/POS command reference (ESC @ init, ESC d cut, DLE DC1 drawer kick)
   - Investigate cross-platform printer access (USB/Network/Bluetooth)
   - Evaluate Electron printer API vs direct USB communication

2. **Thermal Printer Configuration**
   - Research OS printer driver configuration (Windows/macOS/Linux)
   - Study printer discovery APIs (Electron printToPDF vs native print)
   - Investigate paper width detection (58mm vs 80mm auto-detect)
   - Research printer status polling (paper out, offline, busy)

3. **BIR-Compliant Receipt Layouts**
   - Research BIR invoice format samples (RMC 77-2024 Annex A1-B6)
   - Study required footer sections (PTU, MIN, ATP, supplier accreditation)
   - Investigate VAT breakdown display rules (VATable, VAT-Exempt, VAT amount)
   - Research character limits for 80mm thermal (42 chars per line)

4. **PDF Generation Libraries**
   - Research jspdf, pdfkit, puppeteer (HTML to PDF)
   - Study BIR-compliant A4 invoice layout
   - Investigate font embedding for special characters (₱ symbol)
   - Evaluate performance for client-side PDF generation

5. **Cash Drawer Integration**
   - Research ESC/POS drawer kick commands (DLE DC1, ESC p)
   - Study RJ-11 kick port wiring and pulse timing
   - Investigate multi-drawer support (drawer 1 vs drawer 2)
   - Research non-blocking drawer operation (print continues if drawer fails)

6. **Print Queue Patterns**
   - Research retry strategies (exponential backoff, manual retry)
   - Study print job persistence (SQLite queue for offline resilience)
   - Investigate batch print operations (retry all failed prints)
   - Research print status notifications (toast, badge counter)

**Research Deliverables**:
- Selected ESC/POS library (likely escpos or node-thermal-printer)
- ESC/POS command reference document (init, cut, drawer kick, formatting)
- BIR-compliant template structure (header, body, tax breakdown, footer)
- PDF generation strategy (jspdf for client-side generation)
- Printer discovery approach (Electron webContents.getPrinters() + native print dialog)
- Cash drawer kick command (DLE DC1, pin 2/5 pulse for 200ms)

---

## Phase 1: Design & Contracts

**Prerequisites**: `research.md` complete

### Data Model (`data-model.md`)

**Entities**:

1. **receipt_templates**
   ```sql
   CREATE TABLE receipt_templates (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     name TEXT NOT NULL,
     template_type TEXT NOT NULL,  -- THERMAL_80MM, THERMAL_58MM, PDF_A4
     paper_width INTEGER NOT NULL, -- 80 or 58 (mm)
     is_default INTEGER NOT NULL DEFAULT 0,

     -- Header section (store info, logo)
     header_lines TEXT NOT NULL,   -- JSON array of lines
     show_vat_status INTEGER NOT NULL DEFAULT 1,

     -- Body section (items, prices, discounts)
     item_line_format TEXT NOT NULL, -- Template: "{qty}x {name} {price}"
     show_line_discounts INTEGER NOT NULL DEFAULT 1,

     -- Tax breakdown section
     show_vat_breakdown INTEGER NOT NULL DEFAULT 1,
     show_vat_exempt INTEGER NOT NULL DEFAULT 1,

     -- Footer section (PTU, cashier, thank you)
     footer_lines TEXT NOT NULL,   -- JSON array of lines
     show_ptu_info INTEGER NOT NULL DEFAULT 1,
     show_cashier_name INTEGER NOT NULL DEFAULT 1,
     thank_you_message TEXT,

     -- Print settings
     cut_command TEXT NOT NULL DEFAULT 'FULL_CUT', -- FULL_CUT, PARTIAL_CUT, NO_CUT
     line_spacing INTEGER NOT NULL DEFAULT 30, -- 1/360 inch units
     font_size TEXT NOT NULL DEFAULT 'NORMAL', -- NORMAL, SMALL, LARGE

     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     UNIQUE(store_id, name)
   );
   CREATE INDEX idx_receipt_templates_store ON receipt_templates(store_id);
   ```

2. **print_jobs**
   ```sql
   CREATE TABLE print_jobs (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     invoice_id TEXT NOT NULL REFERENCES invoices(id),
     template_id TEXT NOT NULL REFERENCES receipt_templates(id),
     printer_id TEXT REFERENCES printer_configs(id),

     print_type TEXT NOT NULL,     -- ORIGINAL, REPRINT
     status TEXT NOT NULL,         -- PENDING, SUCCESS, FAILED
     error_reason TEXT,            -- PRINTER_OFFLINE, PAPER_OUT, DRIVER_ERROR, etc.
     retry_count INTEGER NOT NULL DEFAULT 0,

     -- Print output snapshot (for retry without regeneration)
     escpos_commands TEXT,         -- Base64 encoded ESC/POS byte array
     pdf_path TEXT,                -- Path to generated PDF (if PDF job)

     -- Audit trail
     requested_by_user_id TEXT REFERENCES users(id),
     requested_at TEXT NOT NULL,
     completed_at TEXT,

     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   );
   CREATE INDEX idx_print_jobs_invoice ON print_jobs(invoice_id);
   CREATE INDEX idx_print_jobs_status ON print_jobs(status);
   CREATE INDEX idx_print_jobs_store ON print_jobs(store_id);
   ```

3. **printer_configs**
   ```sql
   CREATE TABLE printer_configs (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     device_id TEXT REFERENCES devices(id), -- NULL = shared printer

     name TEXT NOT NULL,           -- User-friendly name
     printer_name TEXT NOT NULL,   -- OS printer name (from getPrinters())
     connection_type TEXT NOT NULL, -- USB, NETWORK, BLUETOOTH
     ip_address TEXT,              -- For network printers
     port INTEGER,                 -- For network printers (default 9100)

     paper_width INTEGER NOT NULL, -- 58 or 80 (mm)
     default_template_id TEXT REFERENCES receipt_templates(id),

     -- Cash drawer settings
     drawer_kick_enabled INTEGER NOT NULL DEFAULT 1,
     drawer_pin INTEGER NOT NULL DEFAULT 2, -- Pin 2 or 5
     drawer_pulse_duration INTEGER NOT NULL DEFAULT 200, -- milliseconds

     -- Status tracking
     is_online INTEGER NOT NULL DEFAULT 1,
     last_seen_at TEXT,
     last_error TEXT,

     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     UNIQUE(store_id, name)
   );
   CREATE INDEX idx_printer_configs_store ON printer_configs(store_id);
   CREATE INDEX idx_printer_configs_device ON printer_configs(device_id);
   ```

4. **fiscal_machine_profiles** (extend existing from BIR compliance feature)
   ```sql
   -- Add columns to existing fiscal_machine_profiles table:
   ALTER TABLE fiscal_machine_profiles ADD COLUMN ptu_number TEXT;
   ALTER TABLE fiscal_machine_profiles ADD COLUMN ptu_issued_date TEXT;
   ALTER TABLE fiscal_machine_profiles ADD COLUMN min TEXT; -- Machine Identification Number
   ALTER TABLE fiscal_machine_profiles ADD COLUMN atp_number TEXT;
   ALTER TABLE fiscal_machine_profiles ADD COLUMN atp_issued_date TEXT;
   ALTER TABLE fiscal_machine_profiles ADD COLUMN atg_control_number TEXT;
   ALTER TABLE fiscal_machine_profiles ADD COLUMN supplier_name TEXT;
   ALTER TABLE fiscal_machine_profiles ADD COLUMN supplier_tin TEXT;
   ALTER TABLE fiscal_machine_profiles ADD COLUMN supplier_address TEXT;
   ALTER TABLE fiscal_machine_profiles ADD COLUMN supplier_accreditation_number TEXT;
   ALTER TABLE fiscal_machine_profiles ADD COLUMN supplier_accreditation_issued_date TEXT;
   ALTER TABLE fiscal_machine_profiles ADD COLUMN supplier_accreditation_expiry_date TEXT;
   ```

5. **invoices** (extend existing from sales feature)
   ```sql
   -- Add columns to existing invoices table:
   ALTER TABLE invoices ADD COLUMN print_count INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE invoices ADD COLUMN last_printed_at TEXT;
   ALTER TABLE invoices ADD COLUMN last_printed_by_user_id TEXT REFERENCES users(id);
   ```

6. **audit_ledger** (extend existing)
   ```sql
   -- Add event types:
   -- INVOICE_PRINTED, INVOICE_REPRINTED, PRINT_FAILED,
   -- DRAWER_OPENED_MANUAL, PDF_GENERATED
   ```

**Validation Rules**:
- Receipt templates: paper_width must be 58 or 80, template_type must be THERMAL_80MM/THERMAL_58MM/PDF_A4
- Print jobs: retry_count max 10, status transitions PENDING → SUCCESS/FAILED → PENDING (retry)
- Printer configs: connection_type must be USB/NETWORK/BLUETOOTH, paper_width must match template
- Invoice reprints: REPRINT jobs require `printing:reprint` permission

**State Transitions**:
- Print jobs: PENDING → SUCCESS (print succeeds) → completed_at set
- Print jobs: PENDING → FAILED (print fails) → error_reason set → retry → PENDING
- Printer configs: is_online toggles based on printer status polling
- Invoices: print_count increments on each print (original + reprints)

### API Contracts (`contracts/`)

**Composables Interface** (`composables.ts`):

```typescript
// composables/usePrinter.ts
interface PrintInput {
  invoiceId: string
  printType: 'ORIGINAL' | 'REPRINT'
  templateId?: string  // Optional, uses default if not specified
  printerId?: string   // Optional, uses default if not specified
}

interface PrintResult {
  success: boolean
  printJobId?: string
  error?: string  // 'PRINTER_OFFLINE' | 'PAPER_OUT' | 'DRIVER_ERROR' | 'NO_PRINTER_CONFIGURED'
}

interface PrinterStatus {
  isOnline: boolean
  paperStatus: 'OK' | 'LOW' | 'OUT'
  error?: string
}

export function usePrinter() {
  const printers: Ref<PrinterConfig[]>
  const defaultPrinter: Ref<PrinterConfig | null>
  const printerStatus: Ref<PrinterStatus>

  const print: (input: PrintInput) => Promise<PrintResult>
  const retryPrint: (printJobId: string) => Promise<PrintResult>
  const cancelPrint: (printJobId: string) => Promise<void>
  const getPrinterStatus: () => Promise<PrinterStatus>
  const discoverPrinters: () => Promise<PrinterConfig[]>

  return { printers, defaultPrinter, printerStatus, print, retryPrint, cancelPrint, getPrinterStatus, discoverPrinters }
}

// composables/useReceiptGenerator.ts
interface GenerateReceiptInput {
  invoiceId: string
  templateId: string
  printType: 'ORIGINAL' | 'REPRINT'
}

interface GenerateReceiptOutput {
  escposCommands: Uint8Array  // ESC/POS byte array
  previewHtml: string         // HTML preview
}

export function useReceiptGenerator() {
  const generateReceipt: (input: GenerateReceiptInput) => Promise<GenerateReceiptOutput>
  const previewReceipt: (invoiceId: string, templateId?: string) => Promise<string>
  const validateTemplate: (templateId: string) => Promise<{ valid: boolean; errors: string[] }>

  return { generateReceipt, previewReceipt, validateTemplate }
}

// composables/usePrintQueue.ts
interface PrintQueueFilter {
  status?: 'PENDING' | 'FAILED' | 'SUCCESS'
  storeId?: string
  dateFrom?: string
  dateTo?: string
}

export function usePrintQueue() {
  const queue: Ref<PrintJob[]>
  const failedCount: Ref<number>
  const pendingCount: Ref<number>

  const fetchQueue: (filter?: PrintQueueFilter) => Promise<void>
  const retryAll: () => Promise<{ success: number; failed: number }>
  const retryJob: (printJobId: string) => Promise<PrintResult>
  const markAsResolved: (printJobId: string, reason: string) => Promise<void>
  const clearSuccessful: () => Promise<void>

  return { queue, failedCount, pendingCount, fetchQueue, retryAll, retryJob, markAsResolved, clearSuccessful }
}

// composables/usePDFGenerator.ts
interface GeneratePDFInput {
  invoiceId: string
  outputPath: string
}

export function usePDFGenerator() {
  const generatePDF: (input: GeneratePDFInput) => Promise<{ success: boolean; path?: string; error?: string }>
  const viewPDF: (path: string) => Promise<void>

  return { generatePDF, viewPDF }
}

// composables/useCashDrawer.ts
interface DrawerKickInput {
  printerId?: string  // Optional, uses default printer if not specified
  reason?: string     // Optional, for manual opens (audit log)
}

export function useCashDrawer() {
  const kickDrawer: (input?: DrawerKickInput) => Promise<{ success: boolean; error?: string }>
  const canOpenDrawer: Ref<boolean>  // Permission check: drawer:manual_open

  return { kickDrawer, canOpenDrawer }
}
```

**Use-Case Signatures** (`use-cases.ts`):

```typescript
// use-cases/printing/PrintReceipt.ts
interface PrintReceiptInput {
  invoiceId: string
  storeId: string
  userId: string  // Cashier who initiated print
  printType: 'ORIGINAL' | 'REPRINT'
  templateId?: string
  printerId?: string
  kickDrawer?: boolean  // Default true for cash sales
}

interface PrintReceiptOutput {
  success: boolean
  printJobId: string
  error?: string
}

export class PrintReceipt {
  async execute(input: PrintReceiptInput): Promise<PrintReceiptOutput>
}

// use-cases/printing/ReprintInvoice.ts
interface ReprintInvoiceInput {
  invoiceId: string
  userId: string  // User requesting reprint (must have printing:reprint permission)
  reason?: string
}

interface ReprintInvoiceOutput {
  success: boolean
  printJobId?: string
  warning?: string  // e.g., "This invoice has been reprinted 5 times"
  error?: string
}

export class ReprintInvoice {
  async execute(input: ReprintInvoiceInput): Promise<ReprintInvoiceOutput>
}

// use-cases/printing/GenerateInvoicePDF.ts
interface GenerateInvoicePDFInput {
  invoiceId: string
  userId: string
  outputPath?: string  // Optional, uses default path if not specified
}

interface GenerateInvoicePDFOutput {
  success: boolean
  path?: string
  error?: string
}

export class GenerateInvoicePDF {
  async execute(input: GenerateInvoicePDFInput): Promise<GenerateInvoicePDFOutput>
}

// use-cases/printing/RetryFailedPrint.ts
interface RetryFailedPrintInput {
  printJobId: string
  userId: string
}

export class RetryFailedPrint {
  async execute(input: RetryFailedPrintInput): Promise<PrintReceiptOutput>
}

// use-cases/printing/KickCashDrawer.ts
interface KickCashDrawerInput {
  userId: string  // Must have drawer:manual_open permission for manual opens
  printerId?: string
  reason?: string  // Required for manual opens (audit trail)
  isManual: boolean  // true = manual open (requires permission), false = automatic (cash sale)
}

export class KickCashDrawer {
  async execute(input: KickCashDrawerInput): Promise<{ success: boolean; error?: string }>
}

// use-cases/invoice/GetInvoiceSnapshot.ts
interface GetInvoiceSnapshotInput {
  invoiceId: string
}

interface InvoiceSnapshot {
  invoice: Invoice
  lines: InvoiceLine[]
  fiscalProfile: FiscalMachineProfile
  store: Store
}

export class GetInvoiceSnapshot {
  async execute(input: GetInvoiceSnapshotInput): Promise<InvoiceSnapshot>
}
```

### Quickstart Guide (`quickstart.md`)

**Developer Setup**:

1. Database migration: Run `010_add_printing_tables.sql`
2. Seed data: Run seed script to create default receipt templates (80mm VAT, 80mm Non-VAT)
3. Configure test printer:
   - Windows: Install generic ESC/POS printer driver or use "Microsoft Print to PDF"
   - macOS: Use built-in print to PDF or install thermal printer driver
   - Linux: Configure CUPS printer
4. Create fiscal machine profile:
   - PTU number: "PTU-TEST-001"
   - MIN: "MIN-TEST-001"
   - Supplier: "ZoomIn POS", TIN: "123-456-789-000"
5. Run tests: `npm run test:unit -- --grep "printing"`
6. Start dev server: `npm run dev`
7. Complete a test sale and verify receipt prints

**Testing**:
- Unit tests: `npm run test:unit -- src/use-cases/printing`
- E2E tests: `npm run test:e2e -- tests/e2e/print-receipt.spec.ts`

**Key Workflows**:
1. Complete sale → Auto-print receipt → Cash drawer kicks → Receipt prints
2. Print failure → Retry/PDF/Mark as Printed options → Retry succeeds
3. Search invoice → Click "Reprint" → Confirm warning → Receipt prints with "REPRINT" watermark
4. Manual drawer open → Enter reason → Supervisor approval → Drawer kicks → Audit log

**Test Printer Configuration**:
```typescript
// Seed data example
const testPrinterConfig: PrinterConfig = {
  id: 'printer-001',
  store_id: 'store-001',
  name: 'Main Cashier Printer',
  printer_name: 'Generic ESC/POS Printer',  // OS printer name
  connection_type: 'USB',
  paper_width: 80,
  drawer_kick_enabled: 1,
  drawer_pin: 2,
  drawer_pulse_duration: 200,
  is_online: 1
}
```

**Default Template Example** (80mm VAT):
```json
{
  "header_lines": [
    "{{store.legal_name}}",
    "{{store.address}}",
    "TIN: {{store.tin}}",
    "{{store.vat_status}}"
  ],
  "item_line_format": "{{qty}}x {{name}} {{price}}",
  "footer_lines": [
    "PTU: {{fiscal.ptu_number}}",
    "MIN: {{fiscal.min}}",
    "Supplier: {{fiscal.supplier_name}}",
    "Accred: {{fiscal.supplier_accreditation_number}}",
    "Cashier: {{cashier.name}}",
    "Thank you for your purchase!"
  ]
}
```

---

## Phase 2: Tasks (Not Created by /plan)

Phase 2 tasks will be generated by the `/tasks` command. Expected task categories:
- P1: Auto-print BIR-compliant receipt after sale with cash drawer kick
- P2: Reprint invoices with audit trail and "REPRINT" watermark
- P3: Print failure handling (retry/PDF/mark as printed)
- P4: Cash drawer integration (manual open with supervisor approval)
- P5: PDF invoice generation and export
- Testing: Unit tests, E2E tests for each priority

---

## Implementation Notes

### ESC/POS Command Generation

**Basic Template** (80mm thermal):
```typescript
import escpos from 'escpos'

class ESCPOSGenerator {
  generateReceipt(invoice: InvoiceSnapshot, template: ReceiptTemplate, printType: 'ORIGINAL' | 'REPRINT'): Uint8Array {
    const encoder = new escpos.Printer()

    // Initialize printer
    encoder.align('ct')  // Center align
    encoder.size(1, 1)   // Normal size

    // Reprint watermark
    if (printType === 'REPRINT') {
      encoder.style('bu')  // Bold + underline
      encoder.text('REPRINT - NOT ORIGINAL')
      encoder.style('normal')
      encoder.feed(1)
    }

    // Header
    encoder.align('ct')
    encoder.size(1, 2)   // Double height for store name
    encoder.text(invoice.store.legal_name)
    encoder.size(1, 1)
    encoder.text(invoice.store.address)
    encoder.text(`TIN: ${invoice.store.tin}`)
    encoder.text(invoice.store.vat_status === 'VAT' ? 'VAT INVOICE' : 'NON-VAT INVOICE')
    encoder.feed(1)
    encoder.drawLine()

    // Invoice details
    encoder.align('lt')  // Left align
    encoder.text(`Invoice: ${invoice.invoice.invoice_number}`)
    encoder.text(`Date: ${formatDate(invoice.invoice.created_at)}`)
    if (invoice.invoice.customer_name) {
      encoder.text(`Customer: ${invoice.invoice.customer_name}`)
    }
    encoder.feed(1)
    encoder.drawLine()

    // Items
    for (const line of invoice.lines) {
      const qtyPrice = `${line.quantity}x ${formatCurrency(line.unit_price)}`
      const lineTotal = formatCurrency(line.line_total)
      const name = truncate(line.product_name, 30)

      encoder.tableCustom([
        { text: name, align: 'LEFT', width: 0.6 },
        { text: qtyPrice, align: 'LEFT', width: 0.2 },
        { text: lineTotal, align: 'RIGHT', width: 0.2 }
      ])

      if (line.discount_amount > 0) {
        encoder.text(`  Discount: -${formatCurrency(line.discount_amount)}`)
      }
    }

    encoder.drawLine()

    // Totals
    encoder.align('rt')  // Right align
    encoder.text(`Subtotal: ${formatCurrency(invoice.invoice.subtotal)}`)

    if (invoice.store.vat_status === 'VAT') {
      const vatableSales = invoice.invoice.subtotal / 1.12
      const vatAmount = invoice.invoice.subtotal - vatableSales
      encoder.text(`VATable Sales: ${formatCurrency(vatableSales)}`)
      encoder.text(`VAT (12%): ${formatCurrency(vatAmount)}`)
      encoder.text(`VAT-Exempt: ${formatCurrency(invoice.invoice.vat_exempt_amount || 0)}`)
    }

    encoder.size(1, 2)  // Double height for total
    encoder.style('b')  // Bold
    encoder.text(`TOTAL: ${formatCurrency(invoice.invoice.total_amount)}`)
    encoder.style('normal')
    encoder.size(1, 1)

    encoder.feed(1)
    encoder.drawLine()

    // Payment
    encoder.align('lt')
    for (const payment of invoice.invoice.payments) {
      encoder.text(`${payment.payment_method}: ${formatCurrency(payment.amount)}`)
    }
    if (invoice.invoice.change_amount > 0) {
      encoder.text(`Change: ${formatCurrency(invoice.invoice.change_amount)}`)
    }

    encoder.feed(1)
    encoder.drawLine()

    // Footer (BIR compliance)
    encoder.align('ct')
    encoder.size(0, 0)  // Small font
    encoder.text(`PTU: ${invoice.fiscalProfile.ptu_number}`)
    encoder.text(`PTU Issued: ${formatDate(invoice.fiscalProfile.ptu_issued_date)}`)
    encoder.text(`MIN: ${invoice.fiscalProfile.min}`)
    if (invoice.fiscalProfile.atp_number) {
      encoder.text(`ATP: ${invoice.fiscalProfile.atp_number}`)
    }
    encoder.feed(1)
    encoder.text(`Supplier: ${invoice.fiscalProfile.supplier_name}`)
    encoder.text(`TIN: ${invoice.fiscalProfile.supplier_tin}`)
    encoder.text(`Accred: ${invoice.fiscalProfile.supplier_accreditation_number}`)
    encoder.text(`Valid: ${formatDate(invoice.fiscalProfile.supplier_accreditation_issued_date)}`)
    encoder.feed(1)
    encoder.text(`Cashier: ${invoice.invoice.cashier_name}`)
    encoder.feed(1)
    encoder.size(1, 1)  // Normal size
    encoder.text('Thank you for your purchase!')

    encoder.feed(3)
    encoder.cut('full')  // Full cut

    return encoder.getBuffer()
  }
}
```

### Cash Drawer Kick Command

**ESC/POS Drawer Kick**:
```typescript
class CashDrawerController {
  kickDrawer(printerId: string, pin: number = 2, pulseDuration: number = 200): Uint8Array {
    // DLE DC1 n m t1 t2 (Kick drawer command)
    // DLE = 0x10, DC1 = 0x14
    // n = pin number (0 = pin 2, 1 = pin 5)
    // m = pulse on time (t1 * 2ms)
    // t1 = pulse on time (default 100 = 200ms)
    // t2 = pulse off time (default 100 = 200ms)

    const DLE = 0x10
    const DC1 = 0x14
    const pinByte = pin === 2 ? 0 : 1
    const t1 = pulseDuration / 2
    const t2 = pulseDuration / 2

    return new Uint8Array([DLE, DC1, pinByte, t1, t2])
  }

  async kickDrawerAsync(printerId: string): Promise<void> {
    const printerConfig = await this.printerConfigRepo.findById(printerId)
    if (!printerConfig.drawer_kick_enabled) return

    const kickCommand = this.kickDrawer(
      printerId,
      printerConfig.drawer_pin,
      printerConfig.drawer_pulse_duration
    )

    // Send command to printer (prepend to receipt print job)
    await this.printerDriver.sendRaw(printerConfig.printer_name, kickCommand)
  }
}
```

### Print Failure Handling

**Workflow**:
1. Sale finalized → status=PAID, invoice generated, stock decremented
2. Print attempted → printer offline → print fails
3. Print job created with status=FAILED, error_reason=PRINTER_OFFLINE
4. UI displays `PrintFailureDialog` with options:
   - **Retry**: Re-send stored ESC/POS commands to printer
   - **Print to PDF**: Generate PDF and save to local folder
   - **Mark as Printed**: Flag as manual (for later batch print or customer email)
5. User selects option → action executed → print job updated

**Non-Blocking Print**:
```typescript
class PerformSale {
  async execute(input: PerformSaleInput): Promise<PerformSaleOutput> {
    // 1. Finalize sale (PAID, invoice issued, stock decremented)
    const sale = await this.saleRepo.finalize(input)

    // 2. Attempt print (non-blocking)
    try {
      await this.printReceipt.execute({
        invoiceId: sale.invoice_id,
        storeId: sale.store_id,
        userId: input.userId,
        printType: 'ORIGINAL',
        kickDrawer: sale.payment_method === 'CASH'
      })
    } catch (printError) {
      // Log error but don't fail sale
      console.error('Print failed:', printError)
      // Print job already created with status=FAILED
    }

    // 3. Return success regardless of print status
    return { success: true, sale }
  }
}
```

### PDF Generation

**jspdf Implementation**:
```typescript
import jsPDF from 'jspdf'

class PDFInvoiceGenerator {
  generatePDF(invoice: InvoiceSnapshot, outputPath: string): string {
    const doc = new jsPDF()

    // Header
    doc.setFontSize(16)
    doc.text(invoice.store.legal_name, 105, 20, { align: 'center' })
    doc.setFontSize(10)
    doc.text(invoice.store.address, 105, 28, { align: 'center' })
    doc.text(`TIN: ${invoice.store.tin}`, 105, 34, { align: 'center' })

    // Invoice title
    doc.setFontSize(14)
    const title = invoice.store.vat_status === 'VAT' ? 'VAT INVOICE' : 'NON-VAT INVOICE'
    doc.text(title, 105, 45, { align: 'center' })

    // Invoice details
    doc.setFontSize(10)
    doc.text(`Invoice Number: ${invoice.invoice.invoice_number}`, 20, 60)
    doc.text(`Date: ${formatDate(invoice.invoice.created_at)}`, 20, 66)
    if (invoice.invoice.customer_name) {
      doc.text(`Customer: ${invoice.invoice.customer_name}`, 20, 72)
    }

    // Items table
    let y = 85
    doc.text('Qty', 20, y)
    doc.text('Description', 40, y)
    doc.text('Unit Price', 130, y)
    doc.text('Amount', 170, y, { align: 'right' })
    y += 6
    doc.line(20, y, 190, y)  // Horizontal line
    y += 8

    for (const line of invoice.lines) {
      doc.text(line.quantity.toString(), 20, y)
      doc.text(line.product_name, 40, y)
      doc.text(formatCurrency(line.unit_price), 130, y)
      doc.text(formatCurrency(line.line_total), 170, y, { align: 'right' })
      y += 6

      if (line.discount_amount > 0) {
        doc.setFontSize(8)
        doc.text(`Discount: -${formatCurrency(line.discount_amount)}`, 40, y)
        doc.setFontSize(10)
        y += 6
      }
    }

    // Totals
    y += 10
    doc.line(130, y, 190, y)
    y += 8
    doc.text('Subtotal:', 130, y)
    doc.text(formatCurrency(invoice.invoice.subtotal), 170, y, { align: 'right' })

    if (invoice.store.vat_status === 'VAT') {
      y += 6
      const vatableSales = invoice.invoice.subtotal / 1.12
      doc.text('VATable Sales:', 130, y)
      doc.text(formatCurrency(vatableSales), 170, y, { align: 'right' })

      y += 6
      const vatAmount = invoice.invoice.subtotal - vatableSales
      doc.text('VAT (12%):', 130, y)
      doc.text(formatCurrency(vatAmount), 170, y, { align: 'right' })
    }

    y += 8
    doc.setFontSize(12)
    doc.text('TOTAL:', 130, y)
    doc.text(formatCurrency(invoice.invoice.total_amount), 170, y, { align: 'right' })

    // Footer (BIR compliance)
    doc.setFontSize(8)
    doc.text(`PTU: ${invoice.fiscalProfile.ptu_number} | MIN: ${invoice.fiscalProfile.min}`, 105, 260, { align: 'center' })
    doc.text(`Supplier: ${invoice.fiscalProfile.supplier_name} | TIN: ${invoice.fiscalProfile.supplier_tin}`, 105, 265, { align: 'center' })
    doc.text(`Accreditation: ${invoice.fiscalProfile.supplier_accreditation_number}`, 105, 270, { align: 'center' })

    // Save PDF
    doc.save(outputPath)
    return outputPath
  }
}
```

### BIR Template Validation

**Validator**:
```typescript
class BIRTemplateValidator {
  requiredFields = [
    'store.legal_name',
    'store.tin',
    'store.address',
    'store.vat_status',
    'invoice.invoice_number',
    'invoice.created_at',
    'fiscal.ptu_number',
    'fiscal.min',
    'fiscal.supplier_name',
    'fiscal.supplier_tin',
    'fiscal.supplier_accreditation_number',
    'cashier.name'
  ]

  validate(template: ReceiptTemplate): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    // Check header has store info
    const headerText = template.header_lines.join(' ')
    if (!headerText.includes('{{store.legal_name}}')) {
      errors.push('Header must include store legal name')
    }
    if (!headerText.includes('{{store.tin}}')) {
      errors.push('Header must include store TIN')
    }

    // Check footer has PTU/MIN
    const footerText = template.footer_lines.join(' ')
    if (!footerText.includes('{{fiscal.ptu_number}}')) {
      errors.push('Footer must include PTU number')
    }
    if (!footerText.includes('{{fiscal.min}}')) {
      errors.push('Footer must include MIN')
    }
    if (!footerText.includes('{{fiscal.supplier_accreditation_number}}')) {
      errors.push('Footer must include supplier accreditation number')
    }

    // Check VAT breakdown for VAT stores
    if (template.show_vat_breakdown === 0) {
      errors.push('VAT breakdown must be enabled for VAT-registered stores')
    }

    return { valid: errors.length === 0, errors }
  }
}
```

### Reusable Components

**ReceiptPreview Component**:
```vue
<template>
  <div class="receipt-preview" :style="{ width: paperWidth + 'mm' }">
    <!-- Simulate thermal paper -->
    <div class="thermal-paper">
      <div v-if="printType === 'REPRINT'" class="reprint-watermark">
        REPRINT - NOT ORIGINAL
      </div>

      <!-- Header -->
      <div class="header text-center">
        <div class="store-name text-lg font-bold">{{ invoice.store.legal_name }}</div>
        <div>{{ invoice.store.address }}</div>
        <div>TIN: {{ invoice.store.tin }}</div>
        <div class="font-bold">{{ vatStatus }}</div>
      </div>

      <!-- Invoice details -->
      <div class="invoice-details">
        <div>Invoice: {{ invoice.invoice_number }}</div>
        <div>Date: {{ formatDate(invoice.created_at) }}</div>
      </div>

      <!-- Items -->
      <div class="items">
        <div v-for="line in invoice.lines" :key="line.id" class="item-line">
          <div class="flex justify-between">
            <span>{{ line.quantity }}x {{ truncate(line.product_name, 25) }}</span>
            <span>{{ formatCurrency(line.line_total) }}</span>
          </div>
        </div>
      </div>

      <!-- Totals -->
      <div class="totals text-right">
        <div>Subtotal: {{ formatCurrency(invoice.subtotal) }}</div>
        <div v-if="invoice.store.vat_status === 'VAT'">
          <div>VATable Sales: {{ formatCurrency(vatableSales) }}</div>
          <div>VAT (12%): {{ formatCurrency(vatAmount) }}</div>
        </div>
        <div class="text-xl font-bold">TOTAL: {{ formatCurrency(invoice.total_amount) }}</div>
      </div>

      <!-- Footer -->
      <div class="footer text-center text-xs">
        <div>PTU: {{ fiscalProfile.ptu_number }}</div>
        <div>MIN: {{ fiscalProfile.min }}</div>
        <div>Supplier: {{ fiscalProfile.supplier_name }}</div>
        <div>Cashier: {{ invoice.cashier_name }}</div>
        <div class="mt-2">Thank you for your purchase!</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.receipt-preview {
  margin: 0 auto;
  font-family: 'Courier New', monospace;
  background: white;
  padding: 10mm;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.thermal-paper {
  font-size: 12px;
  line-height: 1.4;
}

.reprint-watermark {
  text-align: center;
  font-weight: bold;
  text-decoration: underline;
  margin-bottom: 10px;
}
</style>
```

**PrintFailureDialog Component**:
```vue
<template>
  <Dialog :open="open" @update:open="$emit('update:open', $event)">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Print Failed</DialogTitle>
        <DialogDescription>
          Receipt failed to print: {{ errorReason }}
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4">
        <Alert variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertTitle>Printer Error</AlertTitle>
          <AlertDescription>
            {{ errorDescription }}
          </AlertDescription>
        </Alert>

        <div class="space-y-2">
          <Button @click="handleRetry" class="w-full">
            <RefreshCw class="mr-2 h-4 w-4" />
            Retry Print
          </Button>

          <Button @click="handlePrintToPDF" variant="outline" class="w-full">
            <FileText class="mr-2 h-4 w-4" />
            Print to PDF
          </Button>

          <Button @click="handleMarkAsPrinted" variant="ghost" class="w-full">
            <CheckCircle class="mr-2 h-4 w-4" />
            Mark as Printed (Manual)
          </Button>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { RefreshCw, FileText, CheckCircle, AlertCircle } from 'lucide-vue-next'

const props = defineProps<{
  open: boolean
  printJobId: string
  errorReason: string
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  'retry': []
  'printToPDF': []
  'markAsPrinted': []
}>()

const errorDescription = computed(() => {
  switch (props.errorReason) {
    case 'PRINTER_OFFLINE':
      return 'Printer is offline or disconnected. Check printer power and connection.'
    case 'PAPER_OUT':
      return 'Printer is out of paper. Load paper and try again.'
    case 'DRIVER_ERROR':
      return 'Printer driver error. Check printer configuration in settings.'
    default:
      return 'Unknown printer error.'
  }
})

const handleRetry = () => {
  emit('retry')
  emit('update:open', false)
}

const handlePrintToPDF = () => {
  emit('printToPDF')
  emit('update:open', false)
}

const handleMarkAsPrinted = () => {
  emit('markAsPrinted')
  emit('update:open', false)
}
</script>
```

---

## Deployment Checklist

- [ ] Database migration 010 applied
- [ ] Default receipt templates seeded (80mm VAT, 80mm Non-VAT, 58mm VAT, 58mm Non-VAT)
- [ ] Fiscal machine profile configured with PTU, MIN, supplier accreditation details
- [ ] Test printer configured (USB or network printer)
- [ ] ESC/POS library tested on target hardware (< 3s print time)
- [ ] BIR template validation tested (all required fields present)
- [ ] Cash drawer kick tested (drawer opens on cash sales)
- [ ] Print failure recovery tested (retry/PDF/mark as printed)
- [ ] Reprint audit logging verified (all reprints logged with user_id)
- [ ] PDF generation tested (BIR-compliant A4 layout)
- [ ] Print queue management tested (batch retry of failed prints)
- [ ] Printer status polling tested (detects offline/paper out)
- [ ] Permission checks verified (printing:reprint, drawer:manual_open)
- [ ] Offline printing tested (100% offline capability)

---

## References

- **Spec**: [spec.md](./spec.md) - Feature requirements and user stories
- **Constitution**: `.specify/memory/constitution.md` - Core principles
- **Printing**: `.docs/09-printing-and-peripherals.md` - Printing goals, templates, reprint rules, cash drawer integration
- **BIR Compliance**: `.docs/06-bir-compliance-ph.md` - BIR invoice requirements, PTU/MIN display, supplier accreditation
- **Data Model**: `.docs/03-data-model.md` - invoices, fiscal_machine_profiles tables
- **Architecture**: `.docs/02-architecture.md` - Layered design, bounded contexts
- **ESC/POS Reference**: ESC/POS Command Reference (external documentation)
- **BIR Sample Formats**: RMC 77-2024 Annex A1-B6 (BIR official PDFs)