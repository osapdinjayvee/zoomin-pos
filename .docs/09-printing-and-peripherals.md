# Printing and Peripherals

## 1. Printing goals

- Print invoices/receipts reliably
- Support:
  - thermal ESC/POS printers
  - A4 printers (optional)
  - PDF output (phase 2)
- Reprint capability with audit trail

---

## 2. Printer types

### 2.1 Thermal (ESC/POS)
- Most common for retail POS.
- Advantages:
  - fast
  - low cost
- Integration approach:
  - desktop: Node ESC/POS libraries / OS printing
  - mobile: Bluetooth printing plugin or network printer

### 2.2 A4 / standard printers
- Useful for full invoices or delivery notes.
- Integration approach:
  - generate HTML/PDF then print via OS

---

## 3. Print templates

### 3.1 Template engine
- Build a template system that can output:
  - ESC/POS commands
  - HTML (for PDF/A4)
- Store templates per store/branch.

### 3.2 Invoice sections
- Header:
  - legal name, trade name
  - address
  - TIN
  - VAT status
- Body:
  - items, qty, unit price, discounts, totals
- Tax breakdown:
  - VAT amount, etc.
- Footer:
  - PTU/ATG + supplier accreditation details (see fiscal spec)
  - cashier name, device
  - thank you message
  - barcode/QR (optional)

### 3.3 Reprint rules
- Reprints are allowed but must be logged:
  - audit event `INVOICE_REPRINTED`
  - who reprinted, when, reason (optional)

---

## 4. Cash drawer

- Usually connected to printer (RJ-11 kick port).
- Open drawer command sent via printer on:
  - cash sale finalize
  - cash in/out (optional)

Permission gating:
- “Open drawer without sale” requires supervisor permission.

---

## 5. Barcode scanners

### 5.1 Desktop scanners
- Most act as keyboard HID.
- UX requirement:
  - scan should always go to the search/scan input.
- Provide “scan test” screen.

### 5.2 Mobile scanning
- Use camera barcode scanning (Capacitor plugin)
- Support Bluetooth scanners if possible

---

## 6. Customer display (optional)

- Secondary display shows:
  - current items
  - totals
  - payment status
- Desktop: render a second window in Electron.
- Mobile: optional external display support.

---

## 7. Weighing scales (optional)

If selling weighed goods:
- integrate via serial/USB scale driver (desktop)
- include UOM and decimal quantity rules

---

## 8. Print failure handling

If print fails after sale paid:
- sale remains PAID
- UI shows:
  - “Print failed — Retry / Print to PDF / Mark as printed”
- Never re-run fiscal issuance logic; only re-render from stored invoice snapshot.

