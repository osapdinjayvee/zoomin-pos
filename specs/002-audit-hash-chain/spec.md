# Feature Specification: Audit Ledger & Hash Chain

**Feature Branch**: `002-audit-hash-chain`
**Created**: 2026-01-20
**Status**: Draft
**Input**: User description: "Audit Ledger & Hash Chain - Append-only audit log with hash chain for tamper detection, recording all financial events with cryptographic integrity"

## Clarifications

### Session 2026-01-21

- Q: What is the exact format for hash computation (FR-004 says "SHA256(previous_entry_hash + payload_JSON + timestamp + device_id)")? How should fields be concatenated? → A: SHA256(previous_hash_hex + "|" + payload_minified_json + "|" + timestamp_iso8601 + "|" + device_id). Use pipe (|) delimiters for clear field separation. Payload JSON must be minified (no whitespace) with keys sorted alphabetically for deterministic hashing across all platforms.
- Q: What exact value should be used for the "genesis hash" constant mentioned in FR-005? → A: Use SHA256("ZOOMIN_POS_AUDIT_GENESIS_v1") = "5f3d8b2a1c9e7f4a6b8d0e2f1a3c5b7d9e0f2a4c6b8d0e2f1a3c5b7d9e0f2a4c" (compute once, hardcode as constant). Version suffix "v1" allows future chain resets if needed. This value must be consistent across all installations.
- Q: For daily automated integrity verification (FR-019 mentions "scheduled at 2 AM"), what timezone is used and what happens if system is offline at 2 AM? → A: Run at 2 AM local store timezone if system running; otherwise run on next system startup. If verification missed for >48 hours (no verification run), send critical alert to administrator. Store last_verification_timestamp in system settings to track compliance.
- Q: Edge case mentions handling concurrent entries with identical timestamps - should hash chain use entry_id (UUID) or entry_sequence for ordering? → A: Use entry_sequence (auto-increment integer) as deterministic ordering for hash chain computation, not entry_id or timestamp. Database guarantees sequential entry_sequence values. Hash chain always processes entries in entry_sequence ASC order, ensuring deterministic verification regardless of timestamps.
- Q: Edge case mentions splitting exports >100MB into monthly files - is this automatic or user-prompted? How are files named? → A: Auto-split exports >100MB into monthly files. Naming: "audit_export_YYYY-MM_part1.csv", "audit_export_YYYY-MM_part2.csv". Each file includes header row. Generate manifest file "audit_export_manifest.json" listing all parts with date ranges, entry counts, and SHA256 checksums for integrity verification.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Record All Financial Events in Immutable Audit Log (Priority: P1)

When any financial transaction occurs in the system (sale, refund, void, cash movement, inventory adjustment, or shift change), the system must automatically create a permanent, immutable audit log entry capturing who performed the action, when it occurred, what device was used, and a complete snapshot of the transaction data. This log must never be deleted or modified, forming a complete historical record for compliance and dispute resolution.

**Why this priority**: Immutable audit logging is the foundation for BIR compliance, fraud prevention, and dispute resolution. Without this, the store cannot prove the integrity of its financial records or defend against audit challenges. This must work from day one.

**Independent Test**: Can be fully tested by performing a series of transactions (sale, void, cash-in), querying the audit log, and verifying that all events are recorded with complete metadata (timestamp, actor, device, event type, payload). Attempt to modify or delete an audit entry and verify that the system prevents such actions. Delivers immediate audit trail capability.

**Acceptance Scenarios**:

1. **Given** cashier completes a ₱1,000 sale, **When** payment is finalized, **Then** audit log contains entry with: event_type=SALE_PAID, actor=cashier_id, device_id, timestamp, complete payload snapshot (items, amounts, tender type, invoice number)
2. **Given** supervisor voids a transaction, **When** void is approved, **Then** audit log contains entry with: event_type=SALE_VOIDED, actor=supervisor_id, device_id, timestamp, void_reason, original_sale_id reference, before/after state
3. **Given** cashier opens cash shift with ₱5,000 opening amount, **When** shift is opened, **Then** audit log contains entry with: event_type=SHIFT_OPENED, actor=cashier_id, device_id, timestamp, opening_amount=5000, shift_id
4. **Given** audit log entry exists for yesterday's transactions, **When** user or process attempts to delete or modify the entry, **Then** system prevents the action and logs a TAMPERING_ATTEMPT event with details of who tried to modify what

---

### User Story 2 - Detect Tampering with Cryptographic Hash Chain (Priority: P2)

The system must link all audit log entries together using a cryptographic hash chain where each entry's hash is computed from its own data plus the hash of the previous entry. When the system starts up, or when an administrator requests verification, the system must recalculate the entire chain and immediately alert if any entry has been tampered with (indicating potential fraud or database corruption).

**Why this priority**: The hash chain provides cryptographic proof that audit records have not been altered after creation. This is critical for defending against insider fraud and satisfying auditors that records are trustworthy. While audit logging (P1) creates the records, the hash chain (P2) proves their integrity.

**Independent Test**: Can be fully tested by creating 10 audit entries, calculating their hash chain, manually corrupting one entry in the database, running integrity verification, and verifying that the system detects the break in the chain and reports which entry was tampered with. Delivers tamper detection capability.

**Acceptance Scenarios**:

1. **Given** 100 audit log entries exist with valid hash chain, **When** system performs integrity verification at startup, **Then** verification completes successfully and displays "Audit log integrity: VERIFIED"
2. **Given** audit entry #50 is manually modified in the database (simulating tampering), **When** system performs integrity verification, **Then** system detects break at entry #50 and displays warning: "AUDIT TAMPERING DETECTED at entry #50 - Hash mismatch. Previous entries: OK. Subsequent entries: INVALID."
3. **Given** new audit entry is created, **When** entry is saved, **Then** entry's hash is computed as SHA256(previous_hash + current_payload_JSON + timestamp + device_id) and stored, and becomes previous_hash for next entry
4. **Given** system is starting up, **When** startup sequence runs, **Then** background task automatically verifies audit log integrity for last 30 days and logs result; if tampering detected, displays prominent warning banner to all administrator users

---

### User Story 3 - Query and Export Audit Trail for Compliance and Investigations (Priority: P3)

Store managers and administrators must be able to query the audit log by date range, event type, actor (user), device, or entity (specific invoice, shift, etc.) to investigate discrepancies, respond to disputes, or prepare for BIR audits. The system must provide both an interactive query interface and bulk export capability (CSV, JSON) for submission to auditors or accountants.

**Why this priority**: Queryable audit logs enable operational investigation and compliance reporting. While automatic audit recording (P1) and integrity verification (P2) are foundational, query capability (P3) makes the data actionable for daily operations and audit preparation.

**Independent Test**: Can be fully tested by creating 50 mixed audit entries (sales, voids, cash events), querying for "all SALE_VOIDED events by supervisor_id=123 in January 2026", verifying correct results are returned, exporting to CSV, and validating CSV contains all required fields. Delivers operational investigation capability.

**Acceptance Scenarios**:

1. **Given** audit log contains 200 entries across 7 days, **When** manager queries "all SALE_VOIDED events for cashier_id=45 in last 7 days", **Then** system returns 3 matching entries with timestamps, reasons, amounts, and who approved each void
2. **Given** BIR auditor requests "all invoice issuance events for January 2026", **When** administrator exports audit log for event_type=INVOICE_ISSUED and date range 2026-01-01 to 2026-01-31, **Then** system generates CSV file containing all INVOICE_ISSUED events with invoice numbers, amounts, timestamps, and actors
3. **Given** dispute arises about refund processed on 2026-01-15 at 14:30, **When** manager queries audit log for entity_id=refund_xyz and timestamp near 14:30, **Then** system displays complete audit trail: original sale, refund issuance, who approved, amounts, and linked invoice numbers
4. **Given** administrator views audit query results, **When** results include entries with tampering warnings (from integrity check), **Then** system highlights tampered entries in red with warning icon and explanation

---

### User Story 4 - Include Audit Integrity Report in Diagnostics and Backups (Priority: P4)

When the system generates backups, diagnostics bundles, or end-of-day exports, it must automatically include an audit log integrity report showing the status of the hash chain verification (number of entries verified, any breaks detected, date range covered). This ensures that exported data includes proof of its own integrity and allows external auditors or technical support to verify that the audit log has not been tampered with.

**Why this priority**: Embedding integrity reports in exports provides independent verification for auditors and technical support without requiring them to access the live system. This is a "polish and trust-building" feature that follows core audit functionality.

**Independent Test**: Can be fully tested by creating a database backup, extracting the backup file, verifying it contains an "audit_integrity_report.json" file with hash chain status, tampering count (should be 0), and verification timestamp. Manually corrupt an audit entry, create new backup, and verify the integrity report shows the tampering detection. Delivers exportable proof of integrity.

**Acceptance Scenarios**:

1. **Given** administrator initiates database backup, **When** backup file is created, **Then** backup archive includes "audit_integrity_report.json" containing: verification_timestamp, total_entries_checked, chain_status=VALID, first_entry_hash, last_entry_hash, date_range_covered
2. **Given** audit log has tampered entry #75, **When** diagnostics bundle is exported for support, **Then** diagnostics bundle includes audit integrity report showing: chain_status=BROKEN, break_location=entry_75, tampered_entries_count=1, detailed_warning_message
3. **Given** store performs end-of-day closing, **When** Z-reading export is generated, **Then** export package includes audit integrity summary: "Audit log verified for 2026-01-20: 347 entries checked, 0 tampering detected, hash chain intact"
4. **Given** external auditor receives backup file, **When** auditor extracts and reviews integrity report, **Then** report is human-readable (JSON with clear field names) and includes verification date, allowing auditor to independently verify system integrity without accessing live system

---

### Edge Cases

- What happens when the very first audit entry is created (no previous hash exists)?
  - System uses a predefined "genesis hash" (e.g., SHA256 of "ZOOMIN_POS_GENESIS_2026") as previous_hash for entry #1. This genesis hash is documented and consistent across all stores, forming the root of the chain.

- How does the system handle high-volume audit logging (e.g., 1000 sales per day) without performance degradation?
  - Audit entry writes must be asynchronous or batched to avoid blocking transactional operations. Each audit write completes in < 10ms. Hash computation uses efficient SHA256 implementation. Integrity verification runs as background task, not in critical path of sales transactions.

- What happens if integrity verification detects tampering during system startup in the middle of active sales?
  - System logs warning prominently but does not halt operations (stores must continue serving customers). Administrator dashboard displays persistent warning banner: "AUDIT TAMPERING DETECTED - Review required." Periodic reminders until administrator acknowledges and investigates. Critical events (new sales, refunds, voids) continue to be logged with hash chain continuing from last valid entry.

- How does the system handle audit log export for very large date ranges (e.g., exporting 10 years of audit history)?
  - Export process paginates results and generates compressed archive. System warns user if export exceeds 100MB and offers to split into monthly files. Export runs as background job with progress indicator. User receives notification when export is ready for download.

- What happens if two terminals create audit entries at the exact same microsecond timestamp?
  - Each audit entry includes both timestamp AND a unique entry_id (UUID). Hash chain is computed in order of entry_id (or database insertion order), not timestamp. Even with identical timestamps, entries are deterministically ordered and chain remains valid.

- How does the system handle database corruption that damages the audit log table itself?
  - On startup, system performs basic table integrity check (table exists, required columns present). If audit table is corrupted or missing, system displays critical error: "AUDIT LOG DAMAGED - System cannot operate safely until restored from backup." Sales operations are blocked until administrator restores database from known-good backup. This prevents operation without audit trail.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST create an audit log entry for every financial event: SALE_PAID, SALE_VOIDED, INVOICE_ISSUED, REFUND_ISSUED, SHIFT_OPENED, SHIFT_CLOSED, CASH_IN, CASH_OUT, INVENTORY_ADJUSTED, PRICE_OVERRIDE, DISCOUNT_OVERRIDE
- **FR-002**: Each audit log entry MUST capture: unique entry_id (UUID), event_type, entity_type (SALE/INVOICE/SHIFT/etc.), entity_id (foreign key), timestamp (ISO8601 with timezone), actor_user_id, device_id, complete payload snapshot (JSON), previous_entry_hash, current_entry_hash
- **FR-003**: System MUST prevent deletion or modification of audit log entries after creation (append-only constraint enforced at application and database level)
- **FR-004**: System MUST compute hash for each audit entry using SHA256(previous_hash_hex + "|" + payload_minified_json + "|" + timestamp_iso8601 + "|" + device_id) format, where payload JSON is minified (no whitespace) with keys sorted alphabetically
- **FR-005**: System MUST use genesis hash constant "5f3d8b2a1c9e7f4a6b8d0e2f1a3c5b7d9e0f2a4c6b8d0e2f1a3c5b7d9e0f2a4c" (SHA256 of "ZOOMIN_POS_AUDIT_GENESIS_v1") as previous_hash for the very first audit entry in a new database
- **FR-006**: System MUST perform cryptographic hash chain integrity verification at system startup, checking all entries created in last 30 days
- **FR-006a**: System MUST process audit entries in entry_sequence (auto-increment) order for hash chain computation and verification, ensuring deterministic ordering regardless of timestamp collisions
- **FR-007**: System MUST detect tampering by recalculating hash for each entry and comparing to stored hash; any mismatch indicates tampering
- **FR-008**: System MUST identify exact location of tampering in the chain (which entry was modified) and mark all subsequent entries as potentially invalid
- **FR-009**: System MUST display prominent warning banner to administrators when tampering is detected, persisting until administrator acknowledges the alert
- **FR-010**: System MUST log tampering attempts (unauthorized modification or deletion attempts) as TAMPERING_ATTEMPT events with details of who attempted what action
- **FR-011**: System MUST allow querying audit log by: date range, event_type, actor_user_id, device_id, entity_type, entity_id
- **FR-012**: System MUST return query results ordered chronologically (oldest to newest) with pagination for large result sets
- **FR-013**: System MUST support exporting audit log query results to CSV format with all fields (entry_id, timestamp, event_type, actor, device, payload summary)
- **FR-014**: System MUST support exporting audit log query results to JSON format with complete payload data for programmatic analysis
- **FR-014a**: System MUST auto-split exports exceeding 100MB into monthly files named "audit_export_YYYY-MM_partN.csv" and generate manifest file "audit_export_manifest.json" containing file list, date ranges, entry counts, and SHA256 checksums
- **FR-015**: System MUST generate audit integrity report containing: verification_timestamp, total_entries_checked, chain_status (VALID/BROKEN), tampered_entries_count, break_locations (if any), date_range_covered, first_entry_hash, last_entry_hash
- **FR-016**: System MUST include audit integrity report in database backup archives automatically
- **FR-017**: System MUST include audit integrity report in diagnostics bundles for technical support
- **FR-018**: System MUST include audit integrity summary in end-of-day Z-reading exports
- **FR-019**: System MUST perform daily automated integrity verification scheduled at 2 AM local store timezone (or on next startup if offline); if verification missed for >48 hours, send critical alert to administrator; store last_verification_timestamp for compliance tracking
- **FR-020**: System MUST complete audit entry writes within 50ms to avoid blocking transactional operations
- **FR-021**: System MUST continue normal operations even if tampering is detected (log warning but do not halt sales), allowing stores to serve customers while investigation proceeds
- **FR-022**: System MUST prevent system startup if audit log table is corrupted or missing, displaying critical error and requiring database restoration
- **FR-023**: System MUST store audit log entries in the same local database as operational data, ensuring offline capability and transactional consistency

### Key Entities

- **Audit Log Entry**: Represents a single immutable event in the audit trail. Key attributes: entry_id (UUID), entry_sequence (auto-increment for ordering), event_type (enum: SALE_PAID, SALE_VOIDED, INVOICE_ISSUED, REFUND_ISSUED, SHIFT_OPENED, SHIFT_CLOSED, CASH_IN, CASH_OUT, INVENTORY_ADJUSTED, PRICE_OVERRIDE, DISCOUNT_OVERRIDE, TAMPERING_ATTEMPT), entity_type (enum: SALE, INVOICE, REFUND, SHIFT, CASH_EVENT, INVENTORY_ADJUSTMENT), entity_id (UUID foreign key), store_id, actor_user_id (who performed action), device_id (which terminal/device), timestamp (ISO8601), payload (JSON snapshot of complete event data), previous_entry_hash (SHA256 hex string), current_entry_hash (SHA256 hex string), created_at (DB timestamp). Immutable after creation (enforced by database constraints and application logic).

- **Audit Integrity Report**: Represents the result of a hash chain verification run. Key attributes: report_id (UUID), verification_timestamp, date_range_start, date_range_end, total_entries_checked, chain_status (enum: VALID, BROKEN, NOT_VERIFIED), tampered_entries_count, break_locations (array of entry_ids where tampering detected), first_entry_hash, last_entry_hash, verification_duration_ms, warnings (array of warning messages). Generated on-demand or automatically during backups/diagnostics.

- **Tampering Alert**: Represents a detected tampering incident requiring administrator attention. Key attributes: alert_id (UUID), detected_timestamp, tampered_entry_id, tampered_entry_timestamp, alert_status (PENDING/ACKNOWLEDGED/INVESTIGATED), acknowledged_by_user_id, acknowledged_at, investigation_notes, created_at. Displayed as persistent warning banner until acknowledged.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of financial transactions result in an audit log entry created within 50ms of transaction completion
- **SC-002**: Zero audit log entries are deleted or modified after creation across all stores and all time periods (enforced by database constraints)
- **SC-003**: Hash chain integrity verification completes for 10,000 audit entries in under 5 seconds on standard hardware
- **SC-004**: Tampering detection identifies the exact tampered entry within 1 entry margin of error (e.g., if entry #50 is tampered, system reports entry #50 or #51)
- **SC-005**: Administrators can query audit log by any field combination and receive results in under 2 seconds for queries spanning 30 days
- **SC-006**: Audit log export generates CSV or JSON file within 10 seconds for 1000 entries, with progress indicator for larger exports
- **SC-007**: Audit integrity reports are automatically included in 100% of database backups and diagnostics exports
- **SC-008**: System displays tampering warning banner within 30 seconds of detecting integrity violation during startup verification
- **SC-009**: Daily automated integrity verification completes overnight (scheduled at 2 AM) and sends alert email within 5 minutes if tampering detected
- **SC-010**: System continues sales operations with zero downtime even when audit tampering is detected (operations not blocked, only warning displayed)

## Assumptions

- Audit log entries are never deleted, even for old transactions; stores understand that audit logs grow indefinitely and must be managed via periodic archival and backup strategies (not automated deletion)
- Hash chain uses SHA256 cryptographic hash function, which is computationally secure and suitable for tamper detection in this context
- "Genesis hash" is a well-known constant (e.g., SHA256 of "ZOOMIN_POS_GENESIS_2026")) documented in the system and consistent across all installations
- Audit log integrity verification is performed as a background task to avoid impacting sales operations; real-time verification is not required for every transaction
- Tampering detection assumes that attacker modifies database directly (SQL injection, file editing) rather than compromising the application code itself (code-level attacks out of scope for this feature)
- Device_id is reliably identified and stored (from system hostname, MAC address, or user-configured device name); multi-terminal scenarios require unique device_id per terminal
- Audit log exports for very large date ranges (years of history) may take several minutes; users accept that large exports require patience and background processing

## Dependencies

- **Sales Transaction Module**: Audit events are triggered by sales transactions (SALE_PAID, SALE_VOIDED); requires sales module to call audit logging service
- **Invoice Management Module**: Invoice lifecycle events (INVOICE_ISSUED, INVOICE_VOIDED) must trigger audit entries
- **Cash Management Module**: Shift and cash drawer events (SHIFT_OPENED, SHIFT_CLOSED, CASH_IN, CASH_OUT) must trigger audit entries
- **Inventory Module**: Stock adjustments must trigger INVENTORY_ADJUSTED audit events
- **User Authentication Module**: actor_user_id in audit entries requires user ID from authentication system
- **Database Transaction Support**: Audit entry creation must occur within the same database transaction as the triggering event to ensure consistency
- **Backup Module**: Backup process must call audit integrity verification and include report in backup archive
- **Notification Module**: Tampering alerts require email/notification capability for administrator alerts

## Out of Scope

- Real-time audit log streaming to external systems (e.g., SIEM, log aggregation) — planned for Phase 2 security enhancements
- Advanced audit analytics and anomaly detection (e.g., flagging unusual refund patterns) — planned for Phase 2 reporting module
- Blockchain-based audit trail (using distributed ledger) — considered excessive for single-store POS; hash chain sufficient for compliance
- Automated remediation of tampered entries (e.g., restoring from backup) — requires manual investigation; automated repair risks data loss
- Audit log retention policies with automated archival — Phase 1 focuses on creation and verification; retention management planned for Phase 2
- Multi-store audit log aggregation and comparison — requires sync/cloud module in Phase 2
- Audit log query API for external systems — Phase 1 focuses on internal use; API exposure planned for Phase 2
- Granular audit of non-financial events (e.g., user login, settings changes) — Phase 1 focuses on financial events only; expanded audit coverage planned for Phase 2

## Compliance Notes

This feature directly supports the following compliance and security requirements:

- **BIR Audit Requirements**: Provides immutable, queryable audit trail for all financial transactions as required for BIR post-evaluation and tax audits
- **Anti-Fraud Controls**: Hash chain tamper detection satisfies internal controls for preventing sales suppression and unauthorized transaction modifications
- **Dispute Resolution**: Complete audit trail with timestamps and actors enables store to defend against customer disputes and employee claims
- **Forensic Investigation**: Detailed event logging supports investigation of cash shortages, inventory discrepancies, and policy violations

This feature implements the audit ledger architecture described in:
- `.docs/02-architecture.md` - Section 5.2: Data integrity primitives with hash chain
- `.docs/08-security-and-audit.md` - Section 5: Audit ledger (append-only) with tamper-evident hashing chain

**Important**: While hash chains provide strong tamper detection, they do not prevent tampering if an attacker has full database access and can recompute the entire chain. Defense-in-depth requires database encryption, access controls, and secure backups (addressed in separate security features).
