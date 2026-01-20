# Licensing and Plans

This chapter describes how to implement **offline-safe licensing** for:
- Base plan
- One-time/perpetual
- Monthly subscription
- Yearly subscription

Key principle:
- The POS must continue functioning offline even if the licensing server is unreachable (within policy-defined grace rules).

---

## 1. Plan definitions (example)

### Base (Offline Only)
- Single store
- Local DB only
- Manual backup/export
- No cloud sync
- Limited integrations

### One-time (Perpetual)
- Everything in Base
- Advanced reporting pack
- Integrations pack (printers, exports, etc.)
- Optional: paid upgrades for major versions

### Monthly subscription
- Cloud sync enabled
- Multi-device/branch features
- Priority updates/support
- Optional: hosted reporting portal

### Yearly subscription
- Same as monthly
- discounted
- adds analytics pack

---

## 2. Licensing entities

### 2.1 License record (local)
Store locally in encrypted storage:
- license_id
- org/store_id
- plan
- entitlements (feature flags)
- device binding
- start/end dates
- last_verified_at
- signature (server-signed)

### 2.2 Device binding
Bind to device fingerprint:
- Electron: hash of machine identifiers
- Mobile: use device ID plus a generated secret

Allow device transfer via admin tooling (phase 2).

---

## 3. Offline verification rules

### 3.1 Grace periods
- Subscriptions:
  - allow offline usage until `end_date + grace_days` (e.g., 7–30 days)
- Base/One-time:
  - no expiry, but may require periodic “re-activation” only for anti-piracy (optional)

### 3.2 Degraded mode (optional)
After grace expires:
- do not block sales abruptly if possible
- restrict:
  - cloud sync
  - advanced reports
  - admin settings
- keep register operational to avoid business shutdown

---

## 4. Licensing flow

### 4.1 Activation
1. user enters license key (or logs in)
2. app sends:
   - store info
   - device fingerprint
3. server returns signed license payload
4. app stores payload locally (encrypted)
5. app enables feature flags

### 4.2 Renewal
- app attempts background refresh when online
- if renewal fails:
  - keep running until grace ends
  - show warnings to admin

---

## 5. Feature flags

Implement a feature gate system:
- `canSync`
- `advancedReports`
- `multiBranch`
- `loyalty`
- `integrationsPack`
- `apiAccess`

Expose it as:
- `useEntitlements()` composable in Vue
- `EntitlementsService` in core

---

## 6. Audit and anti-tamper

- Store licensing changes in audit ledger:
  - `LICENSE_ACTIVATED`
  - `LICENSE_UPDATED`
  - `LICENSE_EXPIRED`
- Detect local clock rollback:
  - store last_verified_at and last_known_time
  - warn on suspicious changes

---

## 7. Plan upgrade paths

- Base → subscription
- One-time → subscription
- Monthly → yearly

Ensure the schema supports plan switching without losing data.

