# Philippines BIR Compliance Guidance (Engineering Spec)

> ⚠️ **Not legal advice.** This chapter translates BIR requirements into software design targets.  
> Always validate your final implementation and printed outputs with your tax counsel and the BIR/RDO, and follow the latest BIR issuances.

---

## 1. Why “fiscal module” matters

A POS is not just a cashier UI — it is a **sales recording system**. For BIR compliance, you need:

- Correct **invoice/receipt issuance** rules
- Correct **authorization/registration** artifacts (ATP, PTU, ATG where applicable)
- Exportable **journals** and **Z-reading** style summaries
- Controls against **tampering, sales suppression, training mode**, and unauthorized changes
- Auditable **cash handling** records

Design approach:
- Put all fiscal logic in a dedicated package: `packages/fiscal-ph/`
- Make fiscal records append-only and tamper-evident.

---

## 2. Key BIR terms (developer glossary)

- **Invoice** — primary document to record a sale of goods/services; “Invoice” must appear prominently on the document.
- **Official Receipt / Payment Receipt** — supplementary document (often issued upon collection for credit sales).
- **ATP** — Authority to Print (for printed invoices/receipts).
- **PTU** — Permit to Use (for POS/CRM and other sales machines/software).
- **ATG** — Authority to Generate (for certain electronic invoicing/receipting solutions, especially subscription-based).
- **MIN** — Machine Identification Number.
- **eSales Journal** — electronic journal data produced by the machine/software.
- **Z-reading** — end-of-day reading/summary extract from POS/CRM.

---

## 3. Invoicing rules & transitions (EOPT changes)

### 3.1 Invoices vs official receipts (high-level)
BIR guidance clarifies that:
- VAT-registered sellers must issue a **duly registered VAT Invoice** for every sale, regardless of amount.
- Non‑VAT sellers must issue a **duly registered Non‑VAT Invoice** for sales of **₱500 or more**, but must still issue an invoice if the buyer requests it (even if below ₱500). Aggregate daily sales below ₱500 that exceed the threshold also require issuance. The ₱500 threshold is adjusted periodically.  
- “Official Receipt” is treated as a **supplementary document** under the updated rules, and sellers may continue using remaining unused ORs as supplementary documents (with a required stamp) or convert them into invoices following requirements.
- Sellers should issue invoices for both cash and credit sales; an invoice should not be issued *only upon receipt of payment* (payment receipts can be issued upon collection).

> **Engineering implication:** Your POS must support:
> - A primary **Invoice** document at the time of sale/billing.
> - Supplementary **Payment Receipt / Acknowledgement Receipt** for later collection (credit sales).

### 3.2 Required stamp for unused ORs (if used as supplementary)
If a store still uses unused official receipts as supplementary documents, each page must be stamped with:
- `THIS DOCUMENT IS NOT VALID FOR CLAIM OF INPUT TAX.`

> Engineering implication: Provide a **print/stamp guidance** and add a setting that forces this phrase when generating supplementary receipts if the store is in a transition mode.

### 3.3 ATP for invoices
Taxpayers shifting from OR to invoice (or changing invoice types/labels) need to apply for a new ATP for invoices (and/or configure systems accordingly).

> Engineering implication: The POS must support **multiple invoice templates/series**, each with its own ATP/series metadata.

---

## 4. “Minimum required information” for VAT input claims (practical target)

For VAT-registered buyers to claim input tax, BIR guidance lists key information that must be present, including:
- amount of sales
- VAT amount
- registered name and TIN of buyer and seller
- description of goods or nature of services
- date of transaction

> Engineering implication: Your invoice template generator must **always** render these elements when applicable, and the data model must store them as immutable snapshots at issuance time.

---

## 5. PTU / POS machine rules (operational expectations)

### 5.1 PTU must be attached/displayed
For CRM/POS machines, the PTU should be conspicuously attached showing information such as:
- taxpayer name, address, TIN with branch code
- Machine Identification Number (MIN)
- PTU number
- brand/model/serial number (or software license number for cloned machines)

> Engineering implication: Store this in `fiscal_machine_profiles` and show it in:
> - Settings → Fiscal/BIR
> - a printable “PTU card” page
> - receipt/invoice footer where required

### 5.2 Training mode must be disabled
The “Training Mode” / “No Sale Transaction Mode” for machines used in business operations should be disabled.

> Engineering implication:
> - Remove or lock any “training mode” in production builds.
> - If you include demo mode for development, make it impossible to use in production deployments.

### 5.3 Journals and Z-reading readiness
BIR post-evaluation activities include extraction of data from:
- eSales Journal
- Z-reading

> Engineering implication:
> - Implement an export that can produce **journal data** per day/per device.
> - Implement a **Z-reading summary** generation feature (end of day).

### 5.4 Monthly sales report per machine (where applicable)
Taxpayers enrolled in the eSales System may be required to submit monthly sales reports per machine (even with no sales).

> Engineering implication:
> - Provide “Monthly machine report” export with “zero sales” support.
> - Make sure exports are tied to **device/machine identity**.

---

## 6. PTU validity period change (important for printing)

BIR removed the five-year validity period for PTUs and system-generated receipts/invoices, stating that PTUs issued are valid unless revoked on specific grounds (e.g., tampering, major modifications without approval). Related “valid until” phrases are to be omitted and systems should be reconfigured if previously printing those phrases.

> Engineering implication:
> - Do **not** print “Valid until” or “valid for five years” lines.
> - If you import legacy templates, automatically detect and warn about forbidden lines.

---

## 7. Accreditation & registration pathway (vendor + taxpayer)

### 7.1 Enhanced eAccReg registration
BIR guidance describes registration/accreditation flows via the Enhanced eAccReg System for POS/CRM and other sales machines/software.

### 7.2 Subscription-based e-invoicing/receipting and ATG
For e-invoicing/e-receipting software under a subscription-based agreement, BIR indicates that an **Authority to Generate (ATG)** may be applicable (via separate issuance).

> Engineering implication:
> - Include ATG control number support in the fiscal profile table.
> - Ensure invoice footer can print PTU number/date **or** ATG control number depending on mode.

### 7.3 Footer requirements for machine/supplier details (practical printing target)
BIR accreditation guidance includes printing, at the bottom portion of receipts/invoices, items such as:
- supplier name/address/TIN with branch code
- supplier accreditation number and dates
- PTU number/date issued **or** ATG control number

> Engineering implication: Design a standardized footer block:
- `SUPPLIER: {name}, {address}, {TIN+branch}`
- `ACCRED: {number} {date issued} {valid until if applicable}`
- `PTU: {number} {date issued}` or `ATG: {control number}`

---

## 8. Electronic invoicing & electronic sales reporting (future-facing)

BIR guidance on electronic invoicing/electronic sales reporting indicates:
- “Electronic invoices” should be in **structured invoice data** that can be electronically extracted and transmitted.
- Invoices printed from POS/CAS/CRM without capability/readiness to electronically report invoice and sales data do **not** qualify as electronic invoices; they are treated as traditional/manual invoices.
- Once BIR establishes a capable system, certain taxpayers — including those using POS systems — may be covered by **Electronic Sales Reporting System** requirements.

> Engineering implication:
> - Build your invoice engine to generate **structured JSON** for every invoice, even if you only print today.
> - Keep the data model and sync design compatible with future BIR transmission requirements.

---

## 9. Implementation requirements for the Fiscal Module

### 9.1 Immutable invoice issuance
Once an invoice is issued:
- invoice header and lines must be immutable
- corrections happen via:
  - return/refund documents
  - credit/debit note model (if implemented)
  - adjustment entries
- never delete the invoice record

### 9.2 Invoice numbering and series
- Maintain per-store, per-series sequences in DB
- Allocate numbers inside a transaction when finalizing sale
- Never reuse invoice numbers
- If voiding is allowed, mark as VOIDED but keep number reserved

### 9.3 Audit ledger requirements
For every fiscal event write an audit ledger entry:
- SALE_PAID
- INVOICE_ISSUED
- SALE_VOIDED
- REFUND_ISSUED
- SHIFT_OPENED/CLOSED
- CASH_IN/CASH_OUT
- INVENTORY_ADJUSTED

Include:
- actor user
- device
- timestamp
- payload snapshot
- prev_hash + hash (tamper evidence)

### 9.4 Export targets
Provide exports at minimum:
- Daily invoice list (CSV/JSON)
- Daily journal text (for archival)
- Z-reading summary snapshot
- Monthly machine report (if required by store)

---

## 10. Compliance checklist (build & QA)

### 10.1 Invoice content
- [ ] “Invoice” printed prominently (including “VAT Invoice” / “Non-VAT Invoice” naming)
- [ ] Seller registered name, TIN, address
- [ ] Buyer info fields available when needed (name, TIN, address)
- [ ] Date of transaction
- [ ] Item description / nature of service
- [ ] Quantity and unit price
- [ ] Sales amount and VAT amount shown where applicable
- [ ] Discounts shown with breakdown where required
- [ ] Footer includes PTU/ATG and supplier accreditation details where applicable

### 10.2 System behaviors
- [ ] Works offline
- [ ] Immutable invoices after issuance
- [ ] Voids/refunds require proper permissions and audit entries
- [ ] Training mode disabled
- [ ] Exports (journal/Z-reading) generated and stored
- [ ] No “valid until” phrases printed

### 10.3 Data integrity
- [ ] Hash chain on audit ledger
- [ ] Daily backups tested (restore works)
- [ ] DB tampering detection triggers warnings in UI

---

## 11. References (official BIR issuances)

Include links in your internal compliance folder, for example:
- RMC clarifications on invoicing requirements (RMC 77-2024)
- PTU validity changes (RR 6-2022)
- POS/CRM accreditation and eAccReg (RMO 24-2023)
- POS post-evaluation guidelines (RMO 15-2018)
- Electronic invoicing and sales reporting (RR 11-2025)



### Reference links (official PDFs)
- RMC 77-2024 Digest (BIR): https://bir-cdn.bir.gov.ph/BIR/pdf/RMC%20No.%2077-2024%20Digest.pdf
- RMC 77-2024 Annex A1–B6 sample invoice formats (BIR): https://bir-cdn.bir.gov.ph/BIR/pdf/RMC%20No.%2077-2024%20Annex%20A1-B6.pdf
- RR 6-2022 (BIR): https://bir-cdn.bir.gov.ph/local/pdf/RR%206-2022_copy.pdf
- RMO 24-2023 Digest (BIR): https://bir-cdn.bir.gov.ph/local/pdf/RMO%20No.%2024-2023%20Digest%20FINAL.pdf
- RMO 15-2018 (BIR): https://bir-cdn.bir.gov.ph/local/pdf/RMO_No.15-2018.pdf
- RR 11-2025 Digest (BIR): https://bir-cdn.bir.gov.ph/BIR/pdf/RR%2011-2025%20Digest.pdf

