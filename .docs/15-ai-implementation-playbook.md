# AI Implementation Playbook

This file helps you implement the POS using an AI assistant effectively.

## 1. Recommended workflow

1) Pick a feature from the roadmap (smallest possible slice).  
2) Gather context:
   - requirements section
   - workflow diagram
   - schema tables touched
   - permissions impacted
3) Ask the AI to produce:
   - TypeScript interfaces + data types
   - repository methods
   - use-case class/function
   - Vue UI components + Pinia store
   - tests
4) You review and run tests.
5) Repeat.

---

## 2. “Vertical slice” order (best for momentum)

### Slice A — Product scan → cart
- product search query
- add line + update totals
- show cart list

### Slice B — Cash finalize → invoice
- create invoice in DB
- print a simple receipt
- create audit event

### Slice C — Shift open/close
- open shift
- cash sales summary
- close shift and compute variance

### Slice D — Inventory movements from sales
- decrement stock on sale finalize
- show stock on hand

---

## 3. Prompt templates (copy/paste)

### 3.1 Design a use-case
**Prompt:**
> Implement `FinalizeCashSaleUseCase` using the schema in `03-data-model.md` and the workflow in `05-workflows.md`.  
> Constraints: transactionally write invoice, sale payments, stock movements, audit ledger entries.  
> Output: TypeScript code for use-case + repository interfaces + unit tests (Vitest).  
> Do not use external services. Must work offline.

### 3.2 Create a repository
**Prompt:**
> Create a SQLite repository for `InvoicesRepository` with methods:
> - createInvoiceWithLines(...)
> - getInvoiceById(...)
> - listInvoicesByDateRange(...)
> Include SQL queries and indexes. Keep it compatible with both Electron and Capacitor implementations.

### 3.3 Create a Vue page
**Prompt:**
> Create the Vue 3 Register page for desktop based on `04-ui-ux.md`.  
> Must support:
> - barcode input always focused
> - cart list with keyboard navigation
> - tender buttons (cash/card/e-wallet/split) and a cash finalize path
> Provide components, Pinia store, and keyboard shortcuts.

### 3.4 Write migration
**Prompt:**
> Write SQLite migration SQL to add tables `invoices` and `invoice_lines` and indexes as described.  
> Also add a `meta` schema version update step.

---

## 4. Quality checklist for AI-generated code

- Does it run offline with no network calls?
- Are DB writes wrapped in transactions?
- Does it write audit ledger entries?
- Are permissions checked?
- Are timestamps created in one place (clock service)?
- Are IDs generated consistently (UUID v4)?
- Do tests cover:
  - happy path
  - failure rollback
  - permission denied

---

## 5. “Don’t let AI decide”
Areas you should decide explicitly:
- exact receipt/invoice layout and printer commands
- BIR-specific formatting and required footer content (validate with BIR/RDO)
- security posture (encryption, keychain usage)
- licensing policy (grace periods)

