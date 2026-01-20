# Product Vision

## One-liner

An **offline‑first** retail POS for the Philippines that is **fast for cashiers**, **audit‑proof for owners**, and **BIR‑ready by design**, with optional cloud sync and multi-branch.

## Target users

### Primary
- Small-to-medium retail stores (grocery, convenience, specialty retail)
- Multi-branch businesses needing consistent pricing/inventory rules
- Businesses with unreliable internet connectivity

### Secondary
- Distributors with roving sales
- Pop-up / event sellers (mobile register mode)
- Franchises needing consistent operations and reporting

## Business goals

- Reduce cashier time per transaction (scan → tender → print in < 10 seconds)
- Prevent fraud and accidental loss with audit trails and approvals
- Provide daily/weekly profitability and inventory visibility
- Make BIR compliance **a product capability**, not a custom project

## Key differentiators vs typical POS

1. **Offline-first by default**
   - Every operation works without internet.
   - Sync is additive, not required.

2. **Fiscal-grade integrity**
   - Append-only ledger for all cash and sales events.
   - Tamper-evident hashes to detect data manipulation.

3. **BIR readiness + accreditation pathway**
   - Receipt/invoice templates designed to include needed info
   - Support for **PTU/ATP/ATG** metadata, machine IDs, series controls
   - Journals and Z-reading compatible export strategies

4. **Keyboard + scanner optimized UX**
   - Full cashier flow without mouse
   - Barcode scanning, PLU, quick keys, and power search

5. **Modular architecture**
   - Core POS stable; integrations are plugins (printers, payments, e-commerce, accounting).
   - Clear boundaries: UI ↔ use-cases ↔ repositories ↔ DB.

6. **Plan + licensing model built in**
   - Base/offline plan
   - One-time license plan
   - Monthly and yearly subscriptions
   - All plans remain usable offline with grace rules

## Product scope

### MVP (single store, offline)
- Register: products, cart, discounts, payments, receipts/invoices
- Inventory: stock on hand, receiving, adjustments
- Cash management: open/close shift, cash in/out, drawer count
- Users + roles: cashier vs supervisor vs owner
- Reports: daily sales, cashier totals, end-of-day summary
- Backups: local export + restore

### V1 (multi-store, advanced ops)
- Multi-branch: price lists, inventory transfers, purchase orders
- Customer: loyalty, store credit, customer pricing tiers
- Promotions engine: bundles, mix-and-match, scheduled promos
- Advanced reporting: margin, inventory valuation, shrinkage analytics
- Device integration: customer display, scales (if needed)

### V2 (cloud + sync)
- Optional cloud sync to central server
- Web admin portal (inventory, prices, branches, staff, analytics)
- Multi-device per branch with conflict resolution
- Optional e-commerce integration

## Pricing / plans (concept)

> You can rename these tiers later. The important part is **licensing mechanics**.

- **Base (offline only)**  
  - Local-only database
  - Manual backup/export
  - No sync, limited integrations

- **One-time (perpetual license)**  
  - Everything in Base
  - Advanced reports + integrations pack
  - Offline license verification (no forced online login)

- **Monthly subscription**  
  - Sync enabled
  - Priority support / updates
  - Managed cloud (optional)

- **Yearly subscription**  
  - Same as monthly, discounted
  - Multi-branch analytics pack

## Success metrics

- Checkout time per transaction
- Voids/refunds frequency and reasons
- Shrinkage reduction
- Inventory accuracy (% variance from physical count)
- Uptime (offline reliability)
- Audit integrity (ability to reconstruct sales day with journals)

## Non-goals (for first release)

- Full accounting system replacement (we integrate/export instead)
- Payment acquiring (we integrate with terminals/providers where possible)
- Complex restaurant table management (different vertical)

