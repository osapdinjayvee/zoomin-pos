# UI/UX Specification

## 1. Design goals

- **Fast checkout**: minimal clicks, instant feedback
- **Low error rate**: prevent wrong quantities/prices/tenders
- **Keyboard + scanner first (desktop)**: mouse optional
- **Offline awareness**: clear connectivity/sync status
- **Accessible**: readable fonts, high contrast mode, large touch targets
- **Calm under stress**: users are cashiers in busy environments

---

## 2. Navigation model

### Desktop (Electron)

- Left sidebar (management)
- Top bar:
  - store/branch
  - shift status (open/closed)
  - cashier identity
  - sync status
- Main areas:
  - **Register** (primary)
  - Inventory
  - Products
  - Customers
  - Reports
  - Settings

### Mobile (Capacitor)

- Bottom tab bar:
  - Register
  - Inventory
  - Reports
  - More (settings/admin)
- Register uses full-screen steps for touch

---

## 3. Global UI patterns

### 3.1 Status indicators
- Offline/online indicator:
  - **Offline**: “Offline mode — all sales saved locally”
  - **Online (sync paused)**: show queue size
- Printer status:
  - connected/disconnected
  - last print success/failure
- Shift status:
  - “Shift OPEN” with elapsed time

### 3.2 Confirmations & safeguards
- Destructive actions require:
  - “Hold to confirm” (mobile) or
  - “Type VOID” / supervisor PIN (desktop) for high-risk actions

### 3.3 Notifications
- Use non-blocking toasts for success
- Use modal dialogs for:
  - payment confirmation
  - shift close
  - supervisor approval

---

## 4. Register screen (desktop) — layout

### 4.1 Layout overview

```
+--------------------------------------------------------------+
| Top Bar: Store | Cashier | Shift | Sync | Printer | Time      |
+--------------------------------------------------------------+
| [Search/Scan Input]  [Customer]  [Hold] [Recall] [More]      |
+------------------------+---------------------------+----------+
| Product Quick Keys     | Cart (line items)         | Totals   |
| (categories/favorites) |                           | Subtotal |
|                        |                           | Discount |
|                        |                           | Tax      |
|                        |                           | TOTAL    |
|                        |                           | [Pay]    |
+------------------------+---------------------------+----------+
| Footer: shortcuts/help |                           |          |
+--------------------------------------------------------------+
```

### 4.2 Key components

#### A) Search/Scan input
- Always focused by default
- Accepts:
  - barcode
  - SKU
  - product name fuzzy search
- Supports “command mode” shortcuts:
  - `@qty 3` then scan → adds qty 3
  - `@price 99.50` (permission-gated)
  - `@disc 10%` (permission-gated)

#### B) Product quick keys
- Favorites pinned by store/role
- Category filter rows
- Optional: “PLU” numeric keypad mode

#### C) Cart list
- Each row:
  - qty
  - name
  - unit price
  - discount indicator
  - line total
- Row actions:
  - +/- qty
  - edit qty
  - discount (if allowed)
  - remove line
- Show warnings:
  - out-of-stock (configurable block/warn)
  - price override badge

#### D) Totals panel
- subtotal
- discount total
- tax total (expand for breakdown)
- total due (large)
- tender buttons:
  - Cash (F1)
  - Card (F2)
  - E-wallet (F3)
  - Split (F4)
- “Pay” button triggers payment modal if not exact cash

---

## 5. Register workflows (UX)

### 5.1 Cash sale (fast path)
1. scan items
2. press **F1 Cash**
3. if exact cash: press Enter
4. prints invoice/receipt
5. resets to new sale with focus in scan box

### 5.2 Split tender (common)
- Payment modal:
  - list of tenders with amount fields
  - remaining balance indicator
  - “Finalize” disabled until total matched

### 5.3 Suspend / hold sale
- Hotkey: `Ctrl+H`
- Prompt: optional note (customer name/queue number)
- Shows in “Held sales” drawer

### 5.4 Supervisor approvals
Actions requiring approval show:
- supervisor PIN modal
- reason selection (for audit)

---

## 6. Returns UI

### 6.1 Return entry
- Search by:
  - invoice number
  - QR code (phase 2)
  - date + amount + last 4 digits (card)
- Select items to return (partial)
- Reason codes:
  - defective
  - wrong item
  - changed mind
  - pricing issue
- Refund tender selection:
  - original tender (preferred)
  - store credit

### 6.2 “No receipt” return
- Permission-gated
- Requires:
  - customer ID (optional but recommended)
  - supervisor approval
  - reason code
  - refund to store credit by default

---

## 7. Inventory UI

### 7.1 Stock view
- Filter by category/brand
- Search by name/SKU/barcode
- Show:
  - on-hand
  - reserved (if using orders)
  - last movement
  - reorder point

### 7.2 Receiving
- Create receiving:
  - supplier
  - reference number
  - date
- Scan items and enter quantities
- Confirm to post stock movements

### 7.3 Stock adjustment
- Adjustment types:
  - shrinkage
  - damage
  - recount
  - donations
- Requires reason code and permission

### 7.4 Stock count
- Start count session
- Scan items, enter counted qty
- Variance report
- Approval before posting adjustment

---

## 8. Reports UI

- Presets:
  - Today
  - Yesterday
  - This week
  - Custom range
- Export options:
  - PDF (phase 2)
  - CSV
  - JSON (for sync/analytics)
- Report categories:
  - Sales
  - Payments
  - Inventory
  - Cashier/Shift
  - Fiscal (Z-reading exports)

---

## 9. Settings UI

### Store settings
- business info (legal name, address, TIN)
- VAT status and tax rates
- receipt/invoice header/footer

### Devices
- printer selection/test print
- cash drawer test
- barcode scanner input mode

### Users
- add/disable users
- set roles
- set PIN reset

---

## 10. Keyboard shortcuts (desktop default)

> Make shortcuts configurable later; start with sane defaults.

- **F1** cash
- **F2** card
- **F3** e-wallet
- **F4** split
- **F6** discount (permission-gated)
- **F7** void line (permission-gated)
- **F8** hold sale
- **F9** recall sale
- **F12** open product search dialog
- **Esc** close modal / cancel input
- **Enter** confirm

---

## 11. Visual design guidelines

- Avoid clutter in register screen.
- Use large numbers for TOTAL.
- Use color *sparingly* for alerts (out-of-stock, approval required).
- Ensure touchscreen targets are >= 44px on mobile.

---

## 12. UX acceptance tests (examples)

- Cashier can complete a cash sale with:
  - scan + F1 + Enter
- If printer disconnects mid-sale:
  - sale still completes
  - user sees “print failed” with reprint option
- If offline:
  - sync indicator shows queue size
  - no feature is blocked except cloud-only features

