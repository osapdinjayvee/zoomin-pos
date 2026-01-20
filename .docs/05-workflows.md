# Workflows

This chapter describes **business workflows** with clear “states” and “audit events”.
Use these flows as your implementation checklist.

---

## 1. Sale lifecycle

### 1.1 Sale state machine

```mermaid
stateDiagram-v2
  [*] --> DRAFT: Start sale
  DRAFT --> DRAFT: Add/remove items
  DRAFT --> HELD: Hold/suspend
  HELD --> DRAFT: Recall
  DRAFT --> PAYMENT: Pay
  PAYMENT --> PAID: Payment captured
  PAYMENT --> DRAFT: Cancel payment
  DRAFT --> VOIDED: Void/cancel
  PAID --> REFUND_PENDING: Refund initiated
  REFUND_PENDING --> REFUNDED: Refund completed
  PAID --> [*]
  VOIDED --> [*]
  REFUNDED --> [*]
```

### 1.2 Sale posting (transaction boundaries)

**When a sale becomes PAID:**
- MUST be one SQLite transaction:
  - create invoice + invoice lines
  - set sale status PAID
  - create payments rows
  - create stock movements (SALE decrement)
  - write audit ledger entries
  - enqueue sync outbox (phase 2)

If any step fails, rollback.

---

## 2. Cash sale (sequence)

```mermaid
sequenceDiagram
  participant Cashier
  participant UI
  participant UseCase as PerformSaleUseCase
  participant DB as SQLite

  Cashier->>UI: Scan items
  UI->>UseCase: addLine(productId, qty)
  UseCase->>DB: INSERT sale_lines / update totals

  Cashier->>UI: Press Cash (F1)
  UI->>UseCase: finalizeSale(payment: CASH, amount)
  UseCase->>DB: BEGIN TRANSACTION
  UseCase->>DB: INSERT invoice + invoice_lines
  UseCase->>DB: INSERT sale_payments
  UseCase->>DB: INSERT stock_movements
  UseCase->>DB: INSERT audit_ledger events
  UseCase->>DB: COMMIT
  UI->>UI: Print invoice/receipt
  UI->>Cashier: Success + new sale
```

---

## 3. Return workflow (by invoice)

### 3.1 Steps
1. Search invoice
2. Select items/quantities to return
3. Validate return policy (time window, condition, etc.)
4. Supervisor approval if needed
5. Create return transaction:
   - return sale header (sale_type RETURN)
   - negative lines or separate return lines (choose one model)
   - stock movements (RETURN increment)
   - refund payment (cash/card/store credit)
   - audit entries
   - link to original sale/invoice

### 3.2 Return policy engine (config)
- Return allowed within N days
- Restrict specific categories (e.g., perishable)
- “No receipt return” rules

---

## 4. Discounts and overrides

### 4.1 Discount types
- line discount (amount/percent)
- cart discount
- promo discount (auto, from engine)

### 4.2 Approval workflow
- If discount exceeds threshold:
  - UI requests supervisor PIN
  - record approval in audit log:
    - approver user_id
    - reason code
    - discount details

---

## 5. Voids and corrections

### 5.1 Pre-payment void
- Sale remains DRAFT and becomes VOIDED
- Audit ledger event: `SALE_VOIDED`
- If items were scanned, no inventory impact

### 5.2 Post-payment void (avoid if possible)
- Prefer “refund” instead of “void”
- If legally allowed in your policy:
  - void must create compensating records
  - never delete invoice
  - mark invoice VOIDED and create adjustment if required by fiscal rules

---

## 6. Shift workflow

### 6.1 Shift state machine

```mermaid
stateDiagram-v2
  [*] --> CLOSED
  CLOSED --> OPEN: Open shift (opening cash)
  OPEN --> OPEN: Cash in/out events
  OPEN --> CLOSING: Close shift
  CLOSING --> CLOSED: Count cash + finalize
```

### 6.2 Shift close calculations
- expected cash =
  opening_cash
  + cash_sales
  + cash_in
  - cash_out
  - cash_refunds
  - payouts

Store:
- counted_cash
- variance
- notes
- supervisor approval if variance > threshold

---

## 7. Receiving inventory workflow

```mermaid
flowchart TD
  A[Create Receiving] --> B[Scan items + qty]
  B --> C[Validate products exist]
  C --> D[Post receiving]
  D --> E[Create stock_movements RECEIVE]
  E --> F[Update stock_balances snapshot]
  F --> G[Audit ledger entry]
```

---

## 8. Stock transfer (multi-branch v1+)

Transfer has **two legs**:
- OUT from source store (TRANSFER_OUT)
- IN to destination store (TRANSFER_IN)

Rules:
- Transfer OUT reduces available stock immediately.
- Transfer IN increases stock only when received/confirmed.
- Sync must preserve the pairing.

---

## 9. End-of-day (Z-reading style)

End-of-day generates:
- Daily totals snapshot (`z_readings`)
- Exportable journal files
- Optional: sign/lock day summary (hash)

The system should not block sales, but should warn if Z-reading not generated for previous day.

---

## 10. Acceptance criteria examples

### Sale finalize
- Works offline
- Persists all rows transactionally
- Produces an invoice number
- Prints successfully or offers reprint
- Creates audit ledger events
- Updates inventory stock on hand

### Return
- Requires original invoice (unless authorized)
- Creates compensating stock movement
- Records reason and approver if needed

