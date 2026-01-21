# Implementation Plan: Audit Ledger & Hash Chain

**Branch**: `002-audit-hash-chain` | **Date**: 2026-01-21 | **Spec**: [spec.md](./spec.md)

## Summary

Implement append-only audit ledger with cryptographic hash chain for tamper detection. Every financial transaction (sales, voids, refunds, cash movements, inventory adjustments, shifts) creates an immutable audit entry linked to previous entries via SHA-256 hash chain. System performs automatic integrity verification at startup and on-demand, detecting any tampering with immediate administrator alerts. Audit logs are queryable by date range, event type, actor, and device, with CSV/JSON export capability for BIR compliance and investigations. Integrity reports automatically included in backups and diagnostics exports.

## Technical Context

**Language/Version**: TypeScript 5.x, Vue 3 (Composition API)
**Primary Dependencies**: Vue 3, Pinia (state management), shadcn-vue (UI components), Vite, better-sqlite3 (Node.js SQLite driver), crypto (Node.js built-in for SHA-256)
**Storage**: SQLite (local database, offline-first, append-only constraints)
**Testing**: Vitest (unit tests), Playwright (E2E tests)
**Target Platform**: Desktop (Electron) - primary, Mobile (Capacitor) - future
**Project Type**: Web application (Vue SPA with future Electron/Capacitor wrappers)
**Performance Goals**: Audit write < 50ms, hash chain verification 10,000 entries < 5s, query results < 2s for 30-day range
**Constraints**: Offline-capable (100% SQLite), BIR-compliant tamper detection, append-only enforcement (no deletes/updates), cryptographic integrity
**Scale/Scope**: Support 10,000+ audit entries per store, indefinite retention, daily automated verification

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle Compliance

✅ **I. Offline-First**: All audit operations work 100% offline using local SQLite; hash chain verification runs locally without network
✅ **II. Data Integrity & Auditability**: Core feature - append-only ledger with cryptographic hash chain provides tamper-evident proof of data integrity
✅ **III. Compliance-Oriented**: Directly supports BIR audit requirements for immutable financial records and tamper detection
✅ **IV. Test-Driven Development**: Each user story (P1-P4) has test scenarios; tests written before implementation
✅ **V. Extensibility & Modularity**: Audit logging is service-layer abstraction; can be extended with external SIEM integration, blockchain export (Phase 2)

### Gates

✅ **Security**: Hash chain provides cryptographic tamper detection; audit entries immutable after creation; tampering alerts require admin acknowledgment
✅ **Performance**: SHA-256 hashing optimized with batch verification; audit writes asynchronous to avoid blocking transactions
✅ **Technology**: Vue 3 + Pinia for UI, crypto module for SHA-256, SQLite with append-only constraints
✅ **Compliance**: BIR-compliant audit trail with export capability; integrity reports embedded in backups
✅ **Documentation**: References `.docs/08-security-and-audit.md` (hash chain), `.docs/03-data-model.md` (audit_ledger table)

**GATE STATUS**: ✅ PASS - No violations. This is a CRITICAL security and compliance feature foundational to the entire system.

## Project Structure

### Documentation (this feature)

```text
specs/002-audit-hash-chain/
├── plan.md              # This file
├── research.md          # Phase 0: Technical research (SHA-256 algorithms, hash chain patterns, SQLite append-only)
├── data-model.md        # Phase 1: Database schema (audit_ledger, audit_chain_state, tampering_alerts)
├── quickstart.md        # Phase 1: Developer setup guide
├── contracts/           # Phase 1: API contracts (composables interface, use-case signatures)
│   ├── composables.ts   # Vue composable interfaces (useAuditLogger, useHashChain, useAuditQuery)
│   └── use-cases.ts     # Use-case signatures (LogAuditEvent, VerifyHashChain, DetectTampering, ExportAuditLog)
└── tasks.md             # Phase 2: Implementation tasks (created by /tasks command)
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── ui/                              # shadcn-vue base components (reused)
│   │   ├── data-table/                  # Reusable DataTable component
│   │   │   ├── DataTable.vue            # Main table with sorting, filtering, pagination
│   │   │   ├── DataTablePagination.vue  # Pagination controls
│   │   │   ├── DataTableToolbar.vue     # Search/filter toolbar
│   │   │   └── columns.ts               # Column definition helpers
│   │   ├── dialog/                      # Dialog components
│   │   ├── alert/                       # Alert components (for tampering warnings)
│   │   ├── badge/                       # Badge components (event type badges)
│   │   └── card/                        # Card components
│   ├── audit/                           # Feature-specific components
│   │   ├── AuditLogTable.vue            # Audit log query results table (uses DataTable)
│   │   ├── AuditLogFilters.vue          # Filter controls (date range, event type, actor, device)
│   │   ├── AuditEventDetail.vue         # Expandable event detail view (payload JSON viewer)
│   │   ├── HashChainStatusBanner.vue    # Integrity status banner (VALID/BROKEN with alerts)
│   │   ├── TamperingAlertDialog.vue     # Tampering alert dialog (requires admin acknowledgment)
│   │   ├── AuditExportDialog.vue        # Export dialog (CSV/JSON format selection)
│   │   └── IntegrityReportViewer.vue    # Display integrity report (verification results)
│   └── shared/
│       ├── DateTimeDisplay.vue          # Format ISO8601 timestamps
│       ├── JsonViewer.vue               # Syntax-highlighted JSON display
│       └── ExportButton.vue             # CSV/JSON export button
│
├── composables/
│   ├── useAuditLogger.ts                # Log audit events (create entries with hash chain)
│   ├── useHashChain.ts                  # Hash chain verification and integrity checking
│   ├── useAuditQuery.ts                 # Query audit log (filters, pagination, export)
│   ├── useTamperingAlerts.ts            # Manage tampering alerts (create, acknowledge, display)
│   └── useDatabase.ts                   # SQLite database access (reused)
│
├── use-cases/
│   ├── audit/
│   │   ├── LogAuditEvent.ts             # Create audit entry with hash chain link
│   │   ├── VerifyHashChain.ts           # Verify integrity of hash chain
│   │   ├── DetectTampering.ts           # Identify tampered entries and create alerts
│   │   ├── ExportAuditLog.ts            # Export audit log to CSV/JSON
│   │   ├── QueryAuditLog.ts             # Query audit log with filters
│   │   ├── GenerateIntegrityReport.ts   # Generate integrity report for backups/diagnostics
│   │   └── AcknowledgeTamperingAlert.ts # Acknowledge tampering alert (admin action)
│
├── stores/
│   ├── auditStore.ts                    # Pinia store for audit log state, integrity status, alerts
│   └── systemStore.ts                   # (existing) Extended with integrity verification at startup
│
├── db/
│   ├── schema/
│   │   ├── audit.sql                    # Audit ledger, audit_chain_state, tampering_alerts tables
│   │   └── migrations/
│   │       └── 002_add_audit_hash_chain.sql
│   └── repositories/
│       ├── AuditLedgerRepository.ts     # Audit ledger CRUD (append-only)
│       ├── AuditChainStateRepository.ts # Chain state tracking (last verified hash)
│       └── TamperingAlertRepository.ts  # Tampering alert CRUD
│
├── views/
│   ├── audit/
│   │   ├── AuditLogView.vue             # Audit log query and export screen
│   │   ├── IntegrityReportView.vue      # Integrity report viewer (for diagnostics)
│   │   └── TamperingAlertsView.vue      # Tampering alert management (admin only)
│   └── settings/
│       └── SecuritySettingsView.vue     # (existing) Extended with audit settings (auto-verify schedule)
│
├── utils/
│   ├── hashChain.ts                     # Pure functions for hash calculation (SHA-256)
│   ├── auditEventTypes.ts               # Event type enums and descriptions
│   ├── genesisHash.ts                   # Genesis hash constant (SHA256 of "ZOOMIN_POS_GENESIS_2026")
│   └── jsonUtils.ts                     # JSON sanitization and formatting
│
└── types/
    ├── audit.ts                         # TypeScript interfaces (AuditEntry, IntegrityReport, TamperingAlert)
    └── hashChain.ts                     # HashChainResult, HashVerificationStatus enum

tests/
├── unit/
│   ├── composables/
│   │   ├── useAuditLogger.spec.ts       # Test audit entry creation with hash chain
│   │   ├── useHashChain.spec.ts         # Test hash chain verification and tampering detection
│   │   └── useAuditQuery.spec.ts        # Test query filters and pagination
│   ├── use-cases/
│   │   ├── LogAuditEvent.spec.ts        # Test event logging with payload snapshots
│   │   ├── VerifyHashChain.spec.ts      # Test integrity verification algorithm
│   │   └── DetectTampering.spec.ts      # Test tampering detection and alert creation
│   └── utils/
│       └── hashChain.spec.ts            # Test SHA-256 hash calculation (genesis, chaining, determinism)
│
└── e2e/
    ├── audit-logging.spec.ts            # Verify all financial events create audit entries
    ├── hash-chain-integrity.spec.ts     # Create entries, corrupt one, verify detection
    ├── audit-query.spec.ts              # Query by filters, export to CSV/JSON
    └── tampering-alerts.spec.ts         # Detect tampering, display alert, acknowledge

scripts/
└── verify-audit-integrity.ts            # CLI script for manual integrity verification (admin tool)
```

**Structure Decision**: Vue 3 SPA with layered architecture (UI → Composables → Use-Cases → Repositories → Database). Follows existing project structure with shadcn-vue components. Audit logging is a cross-cutting concern integrated into all financial modules (Sales, Cash Management, Inventory, Invoicing). Reusable DataTable component used for audit log display. Hash chain verification runs as background task (startup) and on-demand (admin trigger). Offline-first with 100% SQLite storage and append-only constraints.

## Complexity Tracking

> No constitution violations. This section is not applicable.

---

## Phase 0: Research

**Output**: `research.md`

### Research Tasks

1. **SHA-256 Hash Chain Patterns**
   - Research cryptographic hash chain implementations (blockchain-inspired patterns)
   - Study SHA-256 hash calculation in Node.js (crypto module) and browser (Web Crypto API)
   - Investigate deterministic hash computation (canonicalized JSON, timestamp ordering)
   - Best practices for genesis hash (well-known constants)

2. **SQLite Append-Only Enforcement**
   - Research database constraints for immutability (triggers to prevent UPDATE/DELETE)
   - Study SQLite performance for append-only tables (VACUUM concerns, index strategies)
   - Investigate auto-incrementing sequence for deterministic ordering (rowid vs custom sequence)

3. **Background Task Scheduling (Verification)**
   - Research Vue/Electron patterns for scheduled background tasks (cron-like scheduling)
   - Study non-blocking verification algorithms (chunked processing, progress callbacks)
   - Investigate startup hooks for integrity verification (async initialization)

4. **Audit Log Query Optimization**
   - Research SQLite full-text search (FTS5) for JSON payload queries
   - Study index strategies for multi-field filtering (date range + event_type + actor_id)
   - Investigate pagination patterns for large result sets (cursor-based vs offset)

5. **CSV/JSON Export for Large Datasets**
   - Research streaming export for large audit logs (avoid loading entire dataset into memory)
   - Study CSV escaping and UTF-8 BOM for Excel compatibility
   - Investigate compression for audit log exports (gzip archives)

**Research Deliverables**:
- Decision on hash algorithm (SHA-256 with crypto module for Node.js, Web Crypto API for browser)
- Composable design pattern for background verification (reactive status, cancellable tasks)
- Database trigger strategy for append-only enforcement (BEFORE UPDATE/DELETE triggers that RAISE exceptions)
- Query optimization approach (compound indexes on store_id, event_type, created_at)
- Export implementation (streaming for >1000 entries, chunked downloads)

---

## Phase 1: Design & Contracts

**Prerequisites**: `research.md` complete

### Data Model (`data-model.md`)

**Entities** (from spec Key Entities section):

1. **audit_ledger** (enhanced with hash chain)
   ```sql
   CREATE TABLE audit_ledger (
     id TEXT PRIMARY KEY,                     -- UUID
     entry_sequence INTEGER NOT NULL,         -- Auto-increment for deterministic ordering
     store_id TEXT NOT NULL REFERENCES stores(id),
     device_id TEXT NOT NULL REFERENCES devices(id),
     actor_user_id TEXT REFERENCES users(id), -- NULL for system events

     event_type TEXT NOT NULL,                -- SALE_PAID, SALE_VOIDED, INVOICE_ISSUED, REFUND_ISSUED,
                                               -- SHIFT_OPENED, SHIFT_CLOSED, CASH_IN, CASH_OUT,
                                               -- INVENTORY_ADJUSTED, PRICE_OVERRIDE, DISCOUNT_OVERRIDE,
                                               -- TAMPERING_ATTEMPT
     entity_type TEXT,                        -- SALE, INVOICE, REFUND, SHIFT, CASH_EVENT, INVENTORY_ADJUSTMENT
     entity_id TEXT,                          -- Foreign key to specific entity

     payload_json TEXT NOT NULL,              -- Complete snapshot of event data (immutable)
     timestamp TEXT NOT NULL,                 -- ISO8601 with timezone (event occurrence time)

     previous_entry_hash TEXT,                -- SHA-256 hex string of previous entry (NULL for genesis)
     current_entry_hash TEXT NOT NULL,        -- SHA-256(previous_hash + payload + timestamp + device_id)

     created_at TEXT NOT NULL,                -- DB insertion timestamp

     UNIQUE(entry_sequence)
   );

   -- Append-only enforcement: prevent UPDATE and DELETE
   CREATE TRIGGER prevent_audit_update
   BEFORE UPDATE ON audit_ledger
   BEGIN
     SELECT RAISE(FAIL, 'Audit ledger entries are immutable and cannot be updated');
   END;

   CREATE TRIGGER prevent_audit_delete
   BEFORE DELETE ON audit_ledger
   BEGIN
     SELECT RAISE(FAIL, 'Audit ledger entries are immutable and cannot be deleted');
   END;

   -- Indexes for query performance
   CREATE INDEX idx_audit_ledger_store_time ON audit_ledger(store_id, created_at DESC);
   CREATE INDEX idx_audit_ledger_event_type ON audit_ledger(event_type, created_at DESC);
   CREATE INDEX idx_audit_ledger_actor ON audit_ledger(actor_user_id, created_at DESC);
   CREATE INDEX idx_audit_ledger_device ON audit_ledger(device_id, created_at DESC);
   CREATE INDEX idx_audit_ledger_entity ON audit_ledger(entity_type, entity_id);
   CREATE INDEX idx_audit_ledger_sequence ON audit_ledger(entry_sequence);
   ```

2. **audit_chain_state** (tracks last verified state)
   ```sql
   CREATE TABLE audit_chain_state (
     id TEXT PRIMARY KEY,                     -- Single row: 'global' or store_id
     store_id TEXT NOT NULL REFERENCES stores(id),
     last_verified_entry_id TEXT,             -- Last entry verified in chain
     last_verified_entry_sequence INTEGER,    -- Sequence number of last verified entry
     last_verified_hash TEXT,                 -- Hash of last verified entry
     last_verification_timestamp TEXT,        -- When verification was last run
     chain_status TEXT NOT NULL,              -- VALID, BROKEN, NOT_VERIFIED, VERIFYING
     total_entries_verified INTEGER,          -- Count of entries verified in last run
     tampered_entries_count INTEGER,          -- Count of tampered entries detected
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     UNIQUE(store_id)
   );
   ```

3. **tampering_alerts**
   ```sql
   CREATE TABLE tampering_alerts (
     id TEXT PRIMARY KEY,                     -- UUID
     store_id TEXT NOT NULL REFERENCES stores(id),
     detected_timestamp TEXT NOT NULL,        -- When tampering was detected
     tampered_entry_id TEXT NOT NULL,         -- Audit entry that was tampered
     tampered_entry_sequence INTEGER NOT NULL,-- Sequence of tampered entry
     tampered_entry_timestamp TEXT,           -- Original timestamp of tampered entry
     expected_hash TEXT NOT NULL,             -- What hash should have been
     actual_hash TEXT NOT NULL,               -- What hash was found (mismatch)

     alert_status TEXT NOT NULL,              -- PENDING, ACKNOWLEDGED, INVESTIGATED
     acknowledged_by_user_id TEXT REFERENCES users(id),
     acknowledged_at TEXT,
     investigation_notes TEXT,                -- Admin notes on investigation

     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   );

   CREATE INDEX idx_tampering_alerts_status ON tampering_alerts(alert_status, detected_timestamp DESC);
   CREATE INDEX idx_tampering_alerts_entry ON tampering_alerts(tampered_entry_id);
   ```

4. **audit_integrity_reports** (for backups/diagnostics)
   ```sql
   CREATE TABLE audit_integrity_reports (
     id TEXT PRIMARY KEY,                     -- UUID
     store_id TEXT NOT NULL REFERENCES stores(id),
     report_type TEXT NOT NULL,               -- STARTUP, SCHEDULED, MANUAL, BACKUP, DIAGNOSTICS
     verification_timestamp TEXT NOT NULL,
     date_range_start TEXT,                   -- First entry timestamp in range
     date_range_end TEXT,                     -- Last entry timestamp in range
     total_entries_checked INTEGER NOT NULL,
     chain_status TEXT NOT NULL,              -- VALID, BROKEN, NOT_VERIFIED
     tampered_entries_count INTEGER NOT NULL,
     break_locations TEXT,                    -- JSON array of entry_ids where tampering detected
     first_entry_hash TEXT,
     last_entry_hash TEXT,
     verification_duration_ms INTEGER,        -- Time taken to verify
     warnings TEXT,                           -- JSON array of warning messages
     created_at TEXT NOT NULL
   );

   CREATE INDEX idx_integrity_reports_timestamp ON audit_integrity_reports(verification_timestamp DESC);
   ```

**Validation Rules** (from FR requirements):
- Audit entries: event_type required (must be valid enum), payload_json required (non-empty), timestamp required (ISO8601)
- Hash chain: previous_entry_hash required (except genesis entry), current_entry_hash required (SHA-256 hex string, 64 chars)
- Tampering alerts: alert_status required (PENDING/ACKNOWLEDGED/INVESTIGATED)
- Integrity reports: chain_status required (VALID/BROKEN/NOT_VERIFIED)

**State Transitions**:
- Audit entries: created → immutable (never updated/deleted)
- Chain state: NOT_VERIFIED → VERIFYING → VALID/BROKEN
- Tampering alerts: PENDING → ACKNOWLEDGED → INVESTIGATED

**Hash Calculation Algorithm**:
```typescript
// Genesis hash (for first entry in chain)
const GENESIS_HASH = crypto
  .createHash('sha256')
  .update('ZOOMIN_POS_GENESIS_2026')
  .digest('hex');

// Compute hash for audit entry
function computeAuditEntryHash(
  previousHash: string,
  payloadJson: string,
  timestamp: string,
  deviceId: string
): string {
  const data = `${previousHash}${payloadJson}${timestamp}${deviceId}`;
  return crypto
    .createHash('sha256')
    .update(data, 'utf8')
    .digest('hex');
}

// Example usage
const entry1Hash = computeAuditEntryHash(
  GENESIS_HASH,
  '{"event":"SALE_PAID","amount":1000}',
  '2026-01-20T10:30:00.000Z',
  'device-001'
);
// entry1Hash: "a1b2c3d4..." (64 hex characters)

const entry2Hash = computeAuditEntryHash(
  entry1Hash,  // Links to previous entry
  '{"event":"CASH_IN","amount":500}',
  '2026-01-20T11:00:00.000Z',
  'device-001'
);
// entry2Hash: "e5f6g7h8..." (64 hex characters)
```

**Hash Chain Verification Algorithm**:
```typescript
// Verify entire hash chain
async function verifyHashChain(storeId: string): Promise<VerificationResult> {
  const entries = await fetchAuditEntries(storeId, { orderBy: 'entry_sequence ASC' });

  let previousHash = GENESIS_HASH;
  const tamperedEntries: TamperedEntry[] = [];

  for (const entry of entries) {
    // Recompute hash for this entry
    const expectedHash = computeAuditEntryHash(
      previousHash,
      entry.payload_json,
      entry.timestamp,
      entry.device_id
    );

    // Compare with stored hash
    if (expectedHash !== entry.current_entry_hash) {
      tamperedEntries.push({
        entryId: entry.id,
        entrySequence: entry.entry_sequence,
        expectedHash,
        actualHash: entry.current_entry_hash
      });
    }

    // Move to next entry (use stored hash, not recomputed, to detect all tampering)
    previousHash = entry.current_entry_hash;
  }

  return {
    chainStatus: tamperedEntries.length === 0 ? 'VALID' : 'BROKEN',
    totalChecked: entries.length,
    tamperedCount: tamperedEntries.length,
    tamperedEntries
  };
}
```

**Hash Chain Diagram**:
```
Genesis Hash (constant)
    ↓
┌───────────────────────────────────────────────────┐
│ Entry #1: SHIFT_OPENED                            │
│ Previous Hash: GENESIS_HASH                       │
│ Payload: {"shift_id":"s1","amount":5000}          │
│ Timestamp: 2026-01-20T08:00:00Z                   │
│ Device: device-001                                │
│ Current Hash: SHA256(GENESIS + payload + ts + dev)│
│ = a1b2c3d4e5f6...                                 │
└───────────────────────────────────────────────────┘
    ↓
┌───────────────────────────────────────────────────┐
│ Entry #2: SALE_PAID                               │
│ Previous Hash: a1b2c3d4e5f6...                    │
│ Payload: {"sale_id":"sale1","amount":1000}        │
│ Timestamp: 2026-01-20T09:15:00Z                   │
│ Device: device-001                                │
│ Current Hash: SHA256(a1b2c3... + payload + ts + dev)│
│ = 7g8h9i0j1k2l...                                 │
└───────────────────────────────────────────────────┘
    ↓
┌───────────────────────────────────────────────────┐
│ Entry #3: SALE_VOIDED                             │
│ Previous Hash: 7g8h9i0j1k2l...                    │
│ Payload: {"sale_id":"sale2","void_reason":"error"}│
│ Timestamp: 2026-01-20T10:30:00Z                   │
│ Device: device-001                                │
│ Current Hash: SHA256(7g8h9... + payload + ts + dev)│
│ = m3n4o5p6q7r8...                                 │
└───────────────────────────────────────────────────┘
    ↓
  [Chain continues...]

TAMPERING DETECTION:
If Entry #2 payload is modified after creation:
  - Stored hash for #2: 7g8h9i0j1k2l...
  - Recomputed hash: DIFFERENT (xyz123abc456...)
  - Chain BROKEN at Entry #2
  - All subsequent entries also invalid (previous_hash doesn't match)
```

### API Contracts (`contracts/`)

**Composables Interface** (`composables.ts`):

```typescript
// composables/useAuditLogger.ts
interface LogAuditEventOptions {
  eventType: AuditEventType  // Enum: SALE_PAID, SALE_VOIDED, etc.
  entityType?: EntityType    // Enum: SALE, INVOICE, REFUND, SHIFT, etc.
  entityId?: string
  payload: Record<string, any>  // Event data snapshot
  actorUserId?: string       // NULL for system events
  deviceId: string
}

interface AuditEntry {
  id: string
  entrySequence: number
  storeId: string
  deviceId: string
  actorUserId: string | null
  eventType: AuditEventType
  entityType: EntityType | null
  entityId: string | null
  payloadJson: string
  timestamp: string
  previousEntryHash: string
  currentEntryHash: string
  createdAt: string
}

export function useAuditLogger() {
  const logEvent: (options: LogAuditEventOptions) => Promise<AuditEntry>
  const getLastEntry: (storeId: string) => Promise<AuditEntry | null>

  return { logEvent, getLastEntry }
}

// composables/useHashChain.ts
interface VerificationResult {
  chainStatus: 'VALID' | 'BROKEN' | 'NOT_VERIFIED' | 'VERIFYING'
  totalChecked: number
  tamperedCount: number
  tamperedEntries: TamperedEntry[]
  verificationDuration: number  // milliseconds
  dateRangeStart?: string
  dateRangeEnd?: string
}

interface TamperedEntry {
  entryId: string
  entrySequence: number
  expectedHash: string
  actualHash: string
  timestamp: string
}

export function useHashChain() {
  const verificationStatus: Ref<'VALID' | 'BROKEN' | 'NOT_VERIFIED' | 'VERIFYING'>
  const lastVerificationTime: Ref<string | null>
  const isVerifying: Ref<boolean>

  const verifyChain: (storeId: string, options?: { dateFrom?: Date; dateTo?: Date }) => Promise<VerificationResult>
  const cancelVerification: () => void
  const getChainState: (storeId: string) => Promise<AuditChainState | null>

  return { verificationStatus, lastVerificationTime, isVerifying, verifyChain, cancelVerification, getChainState }
}

// composables/useAuditQuery.ts
interface AuditQueryFilters {
  storeId: string
  dateFrom?: Date
  dateTo?: Date
  eventTypes?: AuditEventType[]
  actorUserId?: string
  deviceId?: string
  entityType?: EntityType
  entityId?: string
}

interface AuditQueryResult {
  entries: AuditEntry[]
  total: number
  page: number
  pageSize: number
}

export function useAuditQuery() {
  const queryResults: Ref<AuditEntry[]>
  const totalCount: Ref<number>
  const isLoading: Ref<boolean>

  const queryAuditLog: (filters: AuditQueryFilters, pagination: { page: number; pageSize: number }) => Promise<AuditQueryResult>
  const exportToCSV: (filters: AuditQueryFilters) => Promise<Blob>
  const exportToJSON: (filters: AuditQueryFilters) => Promise<Blob>

  return { queryResults, totalCount, isLoading, queryAuditLog, exportToCSV, exportToJSON }
}

// composables/useTamperingAlerts.ts
interface TamperingAlert {
  id: string
  storeId: string
  detectedTimestamp: string
  tamperedEntryId: string
  tamperedEntrySequence: number
  expectedHash: string
  actualHash: string
  alertStatus: 'PENDING' | 'ACKNOWLEDGED' | 'INVESTIGATED'
  acknowledgedByUserId: string | null
  acknowledgedAt: string | null
  investigationNotes: string | null
}

export function useTamperingAlerts() {
  const pendingAlerts: Ref<TamperingAlert[]>
  const hasUnacknowledgedAlerts: Ref<boolean>

  const fetchPendingAlerts: (storeId: string) => Promise<TamperingAlert[]>
  const acknowledgeAlert: (alertId: string, userId: string, notes?: string) => Promise<void>
  const createAlert: (tamperedEntry: TamperedEntry) => Promise<TamperingAlert>

  return { pendingAlerts, hasUnacknowledgedAlerts, fetchPendingAlerts, acknowledgeAlert, createAlert }
}
```

**Use-Case Signatures** (`use-cases.ts`):

```typescript
// use-cases/audit/LogAuditEvent.ts
interface LogAuditEventInput {
  storeId: string
  deviceId: string
  actorUserId?: string
  eventType: AuditEventType
  entityType?: EntityType
  entityId?: string
  payload: Record<string, any>
  timestamp?: Date  // Defaults to now
}

export class LogAuditEvent {
  async execute(input: LogAuditEventInput): Promise<AuditEntry>
}

// use-cases/audit/VerifyHashChain.ts
interface VerifyHashChainInput {
  storeId: string
  dateFrom?: Date
  dateTo?: Date
  progressCallback?: (progress: { current: number; total: number }) => void
}

export class VerifyHashChain {
  async execute(input: VerifyHashChainInput): Promise<VerificationResult>
}

// use-cases/audit/DetectTampering.ts
interface DetectTamperingInput {
  storeId: string
  verificationResult: VerificationResult
}

export class DetectTampering {
  async execute(input: DetectTamperingInput): Promise<TamperingAlert[]>
}

// use-cases/audit/ExportAuditLog.ts
interface ExportAuditLogInput {
  storeId: string
  format: 'CSV' | 'JSON'
  filters: AuditQueryFilters
  includePayloads: boolean  // Full payload vs summary
}

export class ExportAuditLog {
  async execute(input: ExportAuditLogInput): Promise<{ filename: string; blob: Blob; rowCount: number }>
}

// use-cases/audit/QueryAuditLog.ts
interface QueryAuditLogInput {
  storeId: string
  filters: AuditQueryFilters
  pagination: { page: number; pageSize: number }
  sortBy?: { field: string; order: 'ASC' | 'DESC' }
}

export class QueryAuditLog {
  async execute(input: QueryAuditLogInput): Promise<AuditQueryResult>
}

// use-cases/audit/GenerateIntegrityReport.ts
interface GenerateIntegrityReportInput {
  storeId: string
  reportType: 'STARTUP' | 'SCHEDULED' | 'MANUAL' | 'BACKUP' | 'DIAGNOSTICS'
  verificationResult: VerificationResult
}

export class GenerateIntegrityReport {
  async execute(input: GenerateIntegrityReportInput): Promise<AuditIntegrityReport>
}

// use-cases/audit/AcknowledgeTamperingAlert.ts
interface AcknowledgeTamperingAlertInput {
  alertId: string
  userId: string
  investigationNotes?: string
}

export class AcknowledgeTamperingAlert {
  async execute(input: AcknowledgeTamperingAlertInput): Promise<TamperingAlert>
}
```

### Quickstart Guide (`quickstart.md`)

**Developer Setup**:

1. Database migration: Run `002_add_audit_hash_chain.sql` (creates audit_ledger, audit_chain_state, tampering_alerts, audit_integrity_reports tables with triggers)
2. Install dependencies (if new): None (uses existing Vue, Vite, SQLite, crypto stack)
3. Run tests: `npm run test:unit -- --grep "audit"`
4. Start dev server: `npm run dev`
5. Navigate to `/audit/log` to access audit log viewer
6. Navigate to `/audit/integrity` to view integrity reports and run manual verification

**Testing**:
- Unit tests: `npm run test:unit -- src/use-cases/audit`
- E2E tests: `npm run test:e2e -- tests/e2e/audit-logging.spec.ts`
- Manual integrity verification: `npm run verify-audit -- --store-id <id>`

**Key Workflows**:
1. Perform financial transaction → Verify audit entry created with hash chain link → Check integrity status
2. Run manual integrity verification → Review report → Acknowledge any tampering alerts
3. Query audit log (filter by date range, event type, actor) → Export to CSV for BIR audit
4. Simulate tampering (corrupt entry in DB) → Run verification → Verify alert displayed → Acknowledge alert

**Integration Points**:
- Sales module: Call `useAuditLogger.logEvent()` after sale completion, void, refund
- Cash management: Log shift open/close, cash in/out events
- Inventory: Log stock adjustments with before/after quantities
- Invoice module: Log invoice issuance, void events
- System startup: Call `useHashChain.verifyChain()` in background task

---

## Phase 2: Tasks (Not Created by /plan)

Phase 2 tasks will be generated by the `/tasks` command based on user stories in `spec.md`. This phase is **NOT** part of the `/plan` command output.

Expected task categories:
- P1: Immutable audit logging (create entries, prevent updates/deletes, test all financial events)
- P2: Hash chain tamper detection (compute hashes, verify chain, detect breaks, create alerts)
- P3: Audit log query and export (filter UI, CSV/JSON export, pagination)
- P4: Integrity reports in backups/diagnostics (generate reports, embed in exports)
- Testing: Unit tests for hash calculation, E2E tests for tampering detection

---

## Implementation Notes

### Hash Chain Security Considerations

**Strengths**:
- Detects any modification to audit entries after creation (payload changes, timestamp manipulation, deletion)
- Cryptographically verifiable with SHA-256 (industry-standard hash function)
- Simple to implement and verify (no external dependencies, pure crypto operations)
- Tamper-evident: breaking one entry invalidates entire subsequent chain

**Limitations**:
- Does not prevent tampering if attacker has full database access and recomputes entire chain from tampered entry
- Genesis hash is public constant (not a secret), provides root of trust but not authentication
- Defense-in-depth required: database encryption, access controls, secure backups

**Best Practices**:
- Store genesis hash in code (not in database) to prevent tampering with root
- Use deterministic hash computation (canonicalized JSON, consistent timestamp format)
- Verify chain regularly (startup, daily scheduled task) to detect tampering quickly
- Export integrity reports with backups to enable external verification
- Consider future enhancement: signed hash chain with private key (adds authentication)

### Append-Only Enforcement

**Database Triggers**:
- `BEFORE UPDATE` trigger on audit_ledger: RAISE(FAIL) to prevent any updates
- `BEFORE DELETE` trigger on audit_ledger: RAISE(FAIL) to prevent any deletes
- Log tampering attempts: catch failed UPDATE/DELETE and create TAMPERING_ATTEMPT audit event

**Application Layer**:
- No update/delete methods in AuditLedgerRepository (only insert and read)
- Admin UI: no edit/delete buttons for audit entries (read-only display)
- Permissions: no AUDIT_EDIT or AUDIT_DELETE permission (audit logging is system-controlled)

### Verification Performance Optimization

**Batch Verification**:
- Verify in chunks (e.g., 1000 entries at a time) to avoid blocking UI
- Use progress callback to update verification status (current / total)
- Cancel capability for long-running verifications

**Incremental Verification**:
- Store last verified entry in audit_chain_state
- On subsequent verifications, start from last verified entry (skip already verified)
- Full verification (from genesis) only when triggered manually or on new database

**Scheduled Verification**:
- Daily automated verification at 2 AM (configurable schedule)
- Verify last 30 days by default (balance between performance and coverage)
- Alert administrators via email/notification if tampering detected

### Event Type Coverage

**Financial Events** (FR-001):
- SALE_PAID: Sale completed with payment
- SALE_VOIDED: Sale voided by supervisor
- INVOICE_ISSUED: BIR invoice issued
- INVOICE_VOIDED: BIR invoice voided (rare, requires special handling)
- REFUND_ISSUED: Customer refund processed
- SHIFT_OPENED: Cashier shift opened with opening amount
- SHIFT_CLOSED: Cashier shift closed with closing amount and reconciliation
- CASH_IN: Cash added to drawer (e.g., change replenishment)
- CASH_OUT: Cash removed from drawer (e.g., bank deposit, payout)
- INVENTORY_ADJUSTED: Manual stock adjustment with before/after quantities
- PRICE_OVERRIDE: Manual price override (requires supervisor approval)
- DISCOUNT_OVERRIDE: Discount override exceeding policy limits

**Security Events**:
- TAMPERING_ATTEMPT: Unauthorized attempt to modify/delete audit entry
- LOGIN_FAILED: Failed login attempts (Phase 2)
- PERMISSION_DENIED: Attempted action without required permission (Phase 2)

### Payload Snapshot Guidelines

**Best Practices**:
- Include complete event context (who, what, when, where, why)
- Snapshot computed values (subtotal, tax, total) for immutability
- Include before/after states for modifications (voids, adjustments)
- Redact sensitive data (payment card details, customer PII if not required)
- Use consistent JSON structure for each event type

**Example Payloads**:

```typescript
// SALE_PAID event
{
  "sale_id": "sale-123",
  "invoice_number": "INV-2026-00001",
  "customer_id": "cust-456",
  "subtotal": 1000.00,
  "tax_total": 120.00,
  "total": 1120.00,
  "tender_type": "CASH",
  "tender_amount": 1200.00,
  "change_amount": 80.00,
  "items_count": 3,
  "line_items": [
    { "product_sku": "SKU-001", "description": "Product A", "qty": 2, "unit_price": 300, "line_total": 600 },
    { "product_sku": "SKU-002", "description": "Product B", "qty": 1, "unit_price": 400, "line_total": 400 }
  ]
}

// SALE_VOIDED event
{
  "sale_id": "sale-124",
  "original_total": 500.00,
  "void_reason": "Customer changed mind",
  "approved_by_user_id": "user-supervisor-1",
  "voided_at": "2026-01-20T10:30:00Z"
}

// SHIFT_OPENED event
{
  "shift_id": "shift-789",
  "opening_amount": 5000.00,
  "opening_counted_by_user_id": "user-cashier-2",
  "register_id": "register-01"
}

// INVENTORY_ADJUSTED event
{
  "adjustment_id": "adj-999",
  "product_id": "prod-111",
  "product_sku": "SKU-003",
  "location_id": "loc-store-floor",
  "quantity_before": 50,
  "quantity_after": 48,
  "adjustment_reason": "Damaged - water leak",
  "approved_by_user_id": "user-manager-3"
}
```

### Query Performance Optimization

**Indexes**:
- Compound index: (store_id, created_at DESC) - primary query pattern
- Covering index: (event_type, created_at DESC) - event type filtering
- Covering index: (actor_user_id, created_at DESC) - user activity reports
- Covering index: (entity_type, entity_id) - entity audit trail

**Query Patterns**:
```sql
-- Most common query: recent events for store
SELECT * FROM audit_ledger
WHERE store_id = ? AND created_at >= ?
ORDER BY created_at DESC
LIMIT 100;

-- Filter by event type
SELECT * FROM audit_ledger
WHERE store_id = ? AND event_type IN (?, ?) AND created_at BETWEEN ? AND ?
ORDER BY created_at DESC;

-- Entity audit trail (all events for specific sale)
SELECT * FROM audit_ledger
WHERE entity_type = 'SALE' AND entity_id = ?
ORDER BY created_at ASC;

-- User activity report
SELECT event_type, COUNT(*) as count
FROM audit_ledger
WHERE actor_user_id = ? AND created_at >= ?
GROUP BY event_type;
```

### CSV/JSON Export Format

**CSV Format** (for BIR auditors, Excel compatibility):
```csv
Entry ID,Sequence,Timestamp,Event Type,Actor,Device,Entity Type,Entity ID,Payload Summary
"entry-001",1,"2026-01-20T08:00:00Z","SHIFT_OPENED","user-cashier-1","device-001","SHIFT","shift-789","Opening amount: ₱5,000.00"
"entry-002",2,"2026-01-20T09:15:00Z","SALE_PAID","user-cashier-1","device-001","SALE","sale-123","Total: ₱1,120.00, Invoice: INV-2026-00001"
"entry-003",3,"2026-01-20T10:30:00Z","SALE_VOIDED","user-supervisor-1","device-001","SALE","sale-124","Voided amount: ₱500.00, Reason: Customer changed mind"
```

**JSON Format** (for programmatic analysis, complete payload):
```json
{
  "export_metadata": {
    "store_id": "store-001",
    "export_timestamp": "2026-01-21T10:00:00Z",
    "date_range": { "from": "2026-01-20T00:00:00Z", "to": "2026-01-20T23:59:59Z" },
    "filters": { "event_types": ["SALE_PAID", "SALE_VOIDED"] },
    "total_entries": 150,
    "chain_status": "VALID"
  },
  "entries": [
    {
      "id": "entry-001",
      "entry_sequence": 1,
      "timestamp": "2026-01-20T08:00:00Z",
      "event_type": "SHIFT_OPENED",
      "actor_user_id": "user-cashier-1",
      "device_id": "device-001",
      "entity_type": "SHIFT",
      "entity_id": "shift-789",
      "payload": { "shift_id": "shift-789", "opening_amount": 5000.00 },
      "current_entry_hash": "a1b2c3d4e5f6...",
      "previous_entry_hash": "GENESIS_HASH"
    }
  ]
}
```

### Integrity Report Format

**Embedded in Backups** (`audit_integrity_report.json`):
```json
{
  "report_id": "report-001",
  "report_type": "BACKUP",
  "store_id": "store-001",
  "verification_timestamp": "2026-01-21T02:00:00Z",
  "date_range": {
    "start": "2025-12-22T00:00:00Z",
    "end": "2026-01-21T23:59:59Z"
  },
  "verification_result": {
    "chain_status": "VALID",
    "total_entries_checked": 5432,
    "tampered_entries_count": 0,
    "verification_duration_ms": 2340,
    "first_entry_hash": "a1b2c3d4e5f6...",
    "last_entry_hash": "z9y8x7w6v5u4..."
  },
  "warnings": [],
  "genesis_hash": "ZOOMIN_POS_GENESIS_2026_SHA256"
}
```

**Tampering Detected Report**:
```json
{
  "report_id": "report-002",
  "report_type": "MANUAL",
  "store_id": "store-001",
  "verification_timestamp": "2026-01-21T14:30:00Z",
  "verification_result": {
    "chain_status": "BROKEN",
    "total_entries_checked": 5432,
    "tampered_entries_count": 1,
    "verification_duration_ms": 2450,
    "first_entry_hash": "a1b2c3d4e5f6...",
    "last_entry_hash": "z9y8x7w6v5u4..."
  },
  "tampered_entries": [
    {
      "entry_id": "entry-075",
      "entry_sequence": 75,
      "timestamp": "2026-01-15T10:30:00Z",
      "expected_hash": "abc123def456...",
      "actual_hash": "xyz789uvw012...",
      "event_type": "SALE_PAID"
    }
  ],
  "warnings": [
    "AUDIT TAMPERING DETECTED at entry #75 (entry-075). All subsequent entries (76-5432) are potentially invalid.",
    "Immediate investigation required. Review tampering_alerts table for details."
  ]
}
```

---

## Deployment Checklist

- [ ] Database migration 002 applied to production database (audit_ledger, audit_chain_state, tampering_alerts, audit_integrity_reports tables)
- [ ] Database triggers verified (prevent UPDATE/DELETE on audit_ledger)
- [ ] Genesis hash constant verified in code (SHA256 of "ZOOMIN_POS_GENESIS_2026")
- [ ] Hash chain verification tested with 10,000+ entries (performance < 5s)
- [ ] Tampering detection tested (manually corrupt entry, verify alert displayed)
- [ ] Startup verification enabled (background task, 30-day range)
- [ ] Daily scheduled verification configured (2 AM, email alerts on tampering)
- [ ] Audit logging integration verified in all modules (Sales, Cash Management, Inventory, Invoicing)
- [ ] Audit log query UI tested (filters, pagination, export to CSV/JSON)
- [ ] Integrity report generation verified (backups include report, diagnostics include report)
- [ ] Tampering alert workflow tested (detect → alert → acknowledge → investigate)
- [ ] Permission checks verified (admin-only access to integrity verification)
- [ ] BIR compliance verified (audit log export includes all required fields)
- [ ] Offline functionality verified (all audit operations work without network)
- [ ] Performance benchmarks met (audit write < 50ms, verification 10k entries < 5s, query < 2s)

---

## References

- **Spec**: [spec.md](./spec.md) - Feature requirements and user stories
- **Constitution**: `.specify/memory/constitution.md` - Core principles
- **Architecture**: `.docs/02-architecture.md` - Layered design, data integrity primitives
- **Data Model**: `.docs/03-data-model.md` - Audit ledger schema (Section 5.8)
- **Security & Audit**: `.docs/08-security-and-audit.md` - Hash chain design, tamper detection
- **BIR Compliance**: `.docs/06-bir-compliance-ph.md` - Audit trail requirements
- **Testing Standards**: `.docs/12-testing-and-quality.md` - Testing requirements
