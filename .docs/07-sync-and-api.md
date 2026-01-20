# Sync and API Design (Phase 2)

This POS is designed so **sync can be added later** without rewriting core flows.

---

## 1. Goals

- Multi-device within a store/branch
- Multi-branch with central management
- Near-real-time reporting (when online)
- Conflict handling that preserves fiscal integrity
- Works with intermittent connectivity

Non-goals:
- Real-time locking between devices (avoid if possible)
- Always-online requirement

---

## 2. Sync model options

### Option A: Outbox + “last-write-wins” (simple, risky)
- Each entity upserted with `updated_at`
- Conflicts resolved by timestamp
- Good for:
  - products
  - categories
- Risky for:
  - inventory counts
  - fiscal documents

### Option B: Event replication (recommended)
- Each device writes **events** (append-only)
- Sync replicates events to cloud
- Cloud assigns canonical ordering (or uses device sequence)
- Read models derived from events

Best for:
- sales
- inventory movements
- audit logs

Recommendation: Hybrid:
- **Event model** for financial and inventory movements
- **Entity upsert** model for catalog/settings

---

## 3. Device identity and trust

### 3.1 Device registration
Each device has:
- `device_id` (UUID)
- `device_fingerprint` (hashed machine info)
- `device_secret` (generated on first activation)

### 3.2 Auth model
- User signs in (PIN) locally.
- For sync:
  - Device authenticates to server using `device_id + device_secret`.
  - Server issues a short-lived JWT (optional).

### 3.3 Offline behavior
- If no internet:
  - device continues
  - outbox grows
  - no forced logout

---

## 4. Data contracts (suggested)

### 4.1 Entity upsert envelope
```json
{
  "entityType": "PRODUCT",
  "entityId": "uuid",
  "operation": "UPSERT",
  "updatedAt": "2026-01-19T10:00:00Z",
  "payload": { "sku": "ABC", "name": "Item", "...": "..." }
}
```

### 4.2 Event envelope
```json
{
  "eventId": "uuid",
  "storeId": "uuid",
  "deviceId": "uuid",
  "sequence": 12345,
  "eventType": "SALE_PAID",
  "occurredAt": "2026-01-19T10:00:00Z",
  "entityType": "SALE",
  "entityId": "uuid",
  "payload": { "... immutable snapshot ..." },
  "prevHash": "hex",
  "hash": "hex"
}
```

---

## 5. API endpoints (example)

### 5.1 Auth
- `POST /v1/devices/auth` → returns token

### 5.2 Upload outbox
- `POST /v1/sync/upload`
  - sends a batch of outbox entries (events + entity upserts)
  - returns accepted IDs + server cursors

### 5.3 Download updates
- `GET /v1/sync/pull?sinceCursor=...`
  - returns new events/entities for the store

### 5.4 Licensing
- `GET /v1/license/status`
- `POST /v1/license/activate`

---

## 6. Conflict resolution strategies

### 6.1 Catalog conflicts
- Resolve by:
  - server “last write wins” or
  - version check (ETag / entity_versions)

### 6.2 Inventory conflicts
- Do not sync stock_balances.
- Sync stock_movements only.
- Compute balances from movements.

### 6.3 Fiscal conflicts
- Invoices must not collide:
  - Assign invoice numbers per device with allocated ranges, OR
  - Central server reserves sequences (requires online), OR
  - Hybrid: device pre-allocates a block of numbers when online

Recommended offline-friendly approach:
- **Block allocation**:
  - server allocates ranges (e.g., 1000 numbers) per device
  - device uses locally even offline
  - sync later reconciles usage

---

## 7. Sync reliability

- Use batching with retry
- Idempotency keys for uploads
- Compress payloads
- Background sync worker:
  - desktop: Node background thread / scheduled job
  - mobile: Capacitor background task (platform-dependent)

---

## 8. Security & privacy for sync

- TLS required
- Encrypt secrets at rest
- Store minimal personal data
- Audit every remote login and sync token issuance

---

## 9. Data migrations with sync

- Local migrations: app update runs migrations on startup
- Server migrations: versioned API
- Sync payload includes `schemaVersion` to validate compatibility

