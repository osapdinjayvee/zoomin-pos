# Roadmap

## Phase 0 — Foundations (1–2 weeks)
- Monorepo created
- Shared packages compile
- Local SQLite migrations + repositories
- Desktop app boots with basic navigation
- Minimal register screen renders

## Phase 1 — MVP Offline POS (4–8 weeks)
- Product catalog CRUD
- Register flow:
  - scan/search
  - cart
  - cash payment
  - invoice/receipt printing
- Shifts:
  - open/close
  - cash in/out
- Inventory:
  - stock movements from sales
  - receiving
  - adjustments
- Basic reports:
  - daily sales
  - tender summary
- Backup/export

## Phase 1.5 — Fiscal hardening / BIR readiness (2–4 weeks)
- Invoice series + numbering
- Fiscal profile settings (PTU/MIN/accreditation/ATG)
- Footer blocks on invoices/receipts
- Audit ledger + hash chain
- Z-reading summary + export
- Monthly machine report export (as required)
- Strict permissions for voids/discounts/refunds

## Phase 2 — Multi-branch operations (4–8 weeks)
- Transfers between branches
- Purchase orders
- Advanced inventory reports
- Customer/loyalty (optional)

## Phase 3 — Cloud sync (6–12+ weeks)
- Device registration and auth
- Outbox upload + pull updates
- Conflict resolution rules
- Web admin portal (optional)
- Central reporting

## Phase 4 — Ecosystem integrations
- Accounting export integrations
- E-commerce integrations
- Payment terminal integration plugins

---

## Backlog (selected)

### Register UX
- Favorites and quick keys
- Keyboard shortcut customization
- Suspended sales improvements
- Multi-currency (optional)

### Inventory
- Batch/expiry support (pharmacy/grocery)
- Serial number tracking (electronics)

### Compliance / audit
- Automatic integrity checks
- “Close day” lock with supervisor override

### Sync
- Number block allocation for invoice sequences
- Efficient incremental replication

