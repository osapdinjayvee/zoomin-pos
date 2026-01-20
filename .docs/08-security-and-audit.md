# Security and Audit

## 1. Threat model (practical)

POS risks:
- insider fraud (voids, refunds, discounts)
- data tampering / sales suppression
- lost device / stolen laptop
- unauthorized access to admin functions
- sync token leakage (phase 2)

Goal:
- make fraud harder
- make audits easy
- detect tampering quickly

---

## 2. Authentication

### 2.1 Fast cashier login
- PIN-based login (4–8 digits)
- Optional:
  - NFC card
  - biometric (mobile)
- Lock screen auto after N minutes idle.

### 2.2 Admin login
- Requires stronger auth:
  - longer PIN or password
  - optional 2FA (phase 2)

---

## 3. Authorization

### 3.1 Role-based access control (RBAC)
Roles:
- cashier
- supervisor
- manager
- owner/admin

Permissions should be granular:
- SALE_VOID
- SALE_REFUND_NO_RECEIPT
- DISCOUNT_OVERRIDE
- PRICE_OVERRIDE
- SHIFT_REOPEN
- EXPORT_DATA
- SETTINGS_EDIT

### 3.2 Approval events
For actions requiring approval:
- collect supervisor PIN
- store approver ID
- store reason code
- store before/after values

---

## 4. Data at rest

### 4.1 Encrypt local database (recommended)
Options:
- SQLCipher (if feasible)
- app-level encryption for sensitive columns (PIN hashes, secrets)

### 4.2 Key management
- Never hardcode secrets in app
- Use OS keychain:
  - Windows Credential Manager
  - macOS Keychain
  - Linux secret service
  - iOS Keychain / Android Keystore

---

## 5. Audit ledger (append-only)

### 5.1 Audit event rules
- Every financial action writes an `audit_ledger` entry.
- Never delete audit entries.
- Keep payload snapshots.

### 5.2 Tamper-evident hashing chain (recommended)
Store:
- `prev_hash`
- `hash = SHA256(prev_hash + payload_json + created_at + device_id)`

On startup (or daily):
- verify chain
- show warnings if broken
- include in diagnostics export

### 5.3 “Why hash chain”
Even if someone edits the SQLite file, the chain breaks.
This supports trust and auditability.

---

## 6. Electron security

- `contextIsolation: true`
- disable `nodeIntegration` in renderer
- strict IPC bridge via preload
- disallow remote content by default
- code signing for releases

---

## 7. Payment data safety

- Do not store PAN/card details.
- Store only:
  - tender type
  - amount
  - terminal reference (non-sensitive)
  - last4 (optional)

---

## 8. Backups and export security

- Backups may contain sensitive sales data.
- Offer:
  - encrypted backup export
  - passphrase required to restore
- Make “Export all data” permission-gated.

---

## 9. Incident response features (practical)

- Diagnostics bundle export:
  - app version
  - schema version
  - last 1000 logs
  - printer status logs
  - audit ledger integrity report
- Optional crash reporting (opt-in)
- Safe mode boot to repair DB or restore backup

