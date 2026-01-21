# Tasks: Audit Ledger & Hash Chain

**Input**: Design documents from `/specs/002-audit-hash-chain/`
**Prerequisites**: plan.md (required), spec.md (required for user stories)

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create database migration file `src/db/schema/migrations/002_add_audit_hash_chain.sql`
- [ ] T002 [P] Configure TypeScript paths for audit module imports in `tsconfig.json`
- [ ] T003 [P] Install crypto dependencies if needed (native Node.js crypto module)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Create audit_ledger table schema in `src/db/schema/audit.sql` with hash chain fields
- [ ] T005 Create audit_chain_state table schema in `src/db/schema/audit.sql` for tracking verification status
- [ ] T006 Create tampering_alerts table schema in `src/db/schema/audit.sql` for detected violations
- [ ] T007 Create audit_integrity_reports table schema in `src/db/schema/audit.sql` for verification reports
- [ ] T008 Add database triggers for append-only enforcement (BEFORE UPDATE/DELETE raise errors)
- [ ] T009 [P] Create genesis hash constant in `src/utils/genesisHash.ts` (SHA256 of "ZOOMIN_POS_GENESIS_2026")
- [ ] T010 [P] Create hash chain calculation utility in `src/utils/hashChain.ts` with SHA-256 implementation
- [ ] T011 [P] Create audit event type enums in `src/utils/auditEventTypes.ts`
- [ ] T012 Create AuditLedgerRepository interface in `src/infrastructure/repositories/AuditLedgerRepository.ts`
- [ ] T013 Create AuditChainStateRepository interface in `src/infrastructure/repositories/AuditChainStateRepository.ts`
- [ ] T014 Create TamperingAlertRepository interface in `src/infrastructure/repositories/TamperingAlertRepository.ts`
- [ ] T015 Implement SQLite audit ledger repository in `src/infrastructure/repositories/sqlite/SqliteAuditLedgerRepository.ts`
- [ ] T016 Implement SQLite audit chain state repository in `src/infrastructure/repositories/sqlite/SqliteAuditChainStateRepository.ts`
- [ ] T017 Implement SQLite tampering alert repository in `src/infrastructure/repositories/sqlite/SqliteTamperingAlertRepository.ts`
- [ ] T018 Create audit TypeScript interfaces in `src/types/audit.ts`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Record All Financial Events in Immutable Audit Log (Priority: P1) 🎯 MVP

**Goal**: Create append-only audit log capturing all financial transactions with complete metadata

**Independent Test**: Perform sale, void, cash-in, query log, verify all events recorded, attempt modification (should fail)

### Implementation for User Story 1

- [ ] T019 [P] [US1] Create LogAuditEvent use-case in `src/use-cases/audit/LogAuditEvent.ts`
- [ ] T020 [P] [US1] Create GetAuditEntry use-case in `src/use-cases/audit/GetAuditEntry.ts`
- [ ] T021 [US1] Create useAuditLogger composable in `src/composables/useAuditLogger.ts`
- [ ] T022 [US1] Implement audit entry creation with auto-increment sequence in LogAuditEvent
- [ ] T023 [US1] Add hash calculation on entry creation (links to previous entry)
- [ ] T024 [US1] Implement payload JSON snapshot serialization for all event types
- [ ] T025 [US1] Add actor tracking (user_id, device_id) to all audit entries
- [ ] T026 [US1] Create audit entry for SALE_PAID events
- [ ] T027 [US1] Create audit entry for SALE_VOIDED events
- [ ] T028 [US1] Create audit entry for INVOICE_ISSUED events
- [ ] T029 [US1] Create audit entry for SHIFT_OPENED/SHIFT_CLOSED events
- [ ] T030 [US1] Create audit entry for CASH_IN/CASH_OUT events
- [ ] T031 [US1] Create audit entry for INVENTORY_ADJUSTED events
- [ ] T032 [US1] Add append-only enforcement in repository layer (prevent updates/deletes)
- [ ] T033 [US1] Integrate audit logging into sales module transaction finalization
- [ ] T034 [US1] Integrate audit logging into invoice module void workflow
- [ ] T035 [US1] Integrate audit logging into cash management module
- [ ] T036 [US1] Integrate audit logging into inventory module

**Checkpoint**: At this point, User Story 1 should be fully functional - all events logged immutably

---

## Phase 4: User Story 2 - Detect Tampering with Cryptographic Hash Chain (Priority: P2)

**Goal**: Link entries with hash chain, verify integrity, detect tampering

**Independent Test**: Create 10 entries, corrupt one, run verification, verify detection reports entry #X tampered

### Implementation for User Story 2

- [ ] T037 [P] [US2] Create VerifyHashChain use-case in `src/use-cases/audit/VerifyHashChain.ts`
- [ ] T038 [P] [US2] Create DetectTampering use-case in `src/use-cases/audit/DetectTampering.ts`
- [ ] T039 [US2] Create useHashChain composable in `src/composables/useHashChain.ts`
- [ ] T040 [US2] Implement hash chain verification algorithm (iterate entries, recompute hashes)
- [ ] T041 [US2] Add progress callback for verification (current/total entries)
- [ ] T042 [US2] Implement tampering detection logic (hash mismatch identification)
- [ ] T043 [US2] Add break location tracking (identify first tampered entry)
- [ ] T044 [US2] Create tampering alert records when violations detected
- [ ] T045 [US2] Implement chain state tracking (last verified entry, hash, timestamp)
- [ ] T046 [US2] Add startup verification workflow (background task, verify last 30 days)
- [ ] T047 [US2] Create HashChainStatusBanner component in `src/components/audit/HashChainStatusBanner.vue`
- [ ] T048 [US2] Create TamperingAlertDialog component in `src/components/audit/TamperingAlertDialog.vue`
- [ ] T049 [US2] Add verification status display to admin dashboard
- [ ] T050 [US2] Implement daily scheduled verification (2 AM, configurable)
- [ ] T051 [US2] Add email/notification alerts for tampering detection
- [ ] T052 [US2] Create manual verification trigger UI for administrators

**Checkpoint**: At this point, User Stories 1 AND 2 work - tampering detectable with hash chain

---

## Phase 5: User Story 3 - Query and Export Audit Trail for Compliance (Priority: P3)

**Goal**: Enable querying, filtering, and exporting audit logs for investigations and BIR audits

**Independent Test**: Create 50 mixed entries, query "SALE_VOIDED by supervisor_id=123 in January", export CSV, validate output

### Implementation for User Story 3

- [ ] T053 [P] [US3] Create QueryAuditLog use-case in `src/use-cases/audit/QueryAuditLog.ts`
- [ ] T054 [P] [US3] Create ExportAuditLog use-case in `src/use-cases/audit/ExportAuditLog.ts`
- [ ] T055 [US3] Create useAuditQuery composable in `src/composables/useAuditQuery.ts`
- [ ] T056 [US3] Implement audit query with filters (date range, event type, actor, device, entity)
- [ ] T057 [US3] Add pagination support for large query results
- [ ] T058 [US3] Add sorting options (timestamp ASC/DESC)
- [ ] T059 [US3] Implement CSV export with all audit fields
- [ ] T060 [US3] Implement JSON export with complete payload data
- [ ] T061 [US3] Create AuditLogTable component in `src/components/audit/AuditLogTable.vue`
- [ ] T062 [US3] Create AuditLogFilters component in `src/components/audit/AuditLogFilters.vue`
- [ ] T063 [US3] Create AuditEventDetail component in `src/components/audit/AuditEventDetail.vue`
- [ ] T064 [US3] Create AuditExportDialog component in `src/components/audit/AuditExportDialog.vue`
- [ ] T065 [US3] Create AuditLogView page in `src/views/audit/AuditLogView.vue`
- [ ] T066 [US3] Add query performance optimization (indexes on event_type, created_at, actor_user_id)
- [ ] T067 [US3] Add export file size warnings for large date ranges
- [ ] T068 [US3] Add tampered entry highlighting in query results (display warning icon)

**Checkpoint**: All 3 user stories now work - audit logs queryable and exportable

---

## Phase 6: User Story 4 - Include Audit Integrity Report in Diagnostics (Priority: P4)

**Goal**: Automatically include integrity reports in backups/diagnostics for external verification

**Independent Test**: Create backup, verify it contains audit_integrity_report.json with status, manually corrupt entry, create backup, verify report shows tampering

### Implementation for User Story 4

- [ ] T069 [P] [US4] Create GenerateIntegrityReport use-case in `src/use-cases/audit/GenerateIntegrityReport.ts`
- [ ] T070 [US4] Create useTamperingAlerts composable in `src/composables/useTamperingAlerts.ts`
- [ ] T071 [US4] Implement integrity report generation (JSON format)
- [ ] T072 [US4] Add report metadata (verification_timestamp, total_checked, chain_status)
- [ ] T073 [US4] Include tampered entry details in report
- [ ] T074 [US4] Add report generation to database backup workflow
- [ ] T075 [US4] Add report generation to diagnostics export workflow
- [ ] T076 [US4] Add report generation to end-of-day Z-reading export
- [ ] T077 [US4] Create IntegrityReportViewer component in `src/components/audit/IntegrityReportViewer.vue`
- [ ] T078 [US4] Create IntegrityReportView page in `src/views/audit/IntegrityReportView.vue`
- [ ] T079 [US4] Create TamperingAlertsView page in `src/views/audit/TamperingAlertsView.vue`
- [ ] T080 [US4] Implement acknowledge tampering alert workflow (admin action)
- [ ] T081 [US4] Add investigation notes field to tampering alerts
- [ ] T082 [US4] Create human-readable report format (JSON with clear field names)

**Checkpoint**: All 4 user stories complete - integrity reports embedded in exports

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T083 [P] Create JsonViewer shared component in `src/components/shared/JsonViewer.vue`
- [ ] T084 [P] Create DateTimeDisplay shared component in `src/components/shared/DateTimeDisplay.vue`
- [ ] T085 Create AcknowledgeTamperingAlert use-case in `src/use-cases/audit/AcknowledgeTamperingAlert.ts`
- [ ] T086 Add persistent warning banner for unacknowledged tampering alerts
- [ ] T087 Create CLI script for manual verification in `scripts/verify-audit-integrity.ts`
- [ ] T088 Add batch verification optimization (process 1000 entries at a time)
- [ ] T089 Add incremental verification (start from last verified entry)
- [ ] T090 Add cancellable verification (stop long-running verification)
- [ ] T091 Create audit log retention policy configuration UI
- [ ] T092 Add audit event type filtering UI (checkboxes for event types)
- [ ] T093 Add audit log full-text search for payload content
- [ ] T094 Code cleanup and refactoring for audit module
- [ ] T095 Add permission checks (admin-only access to integrity verification)
- [ ] T096 Optimize query performance for large audit logs (100k+ entries)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-6)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3 → P4)
- **Polish (Phase 7)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - Verifies US1 entries with hash chain
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - Queries US1 entries
- **User Story 4 (P4)**: Can start after Foundational (Phase 2) - Generates reports from US2 verification

### Within Each User Story

- Hash calculation utilities before use-cases
- Use-cases before composables
- Composables before UI components
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows)
- Repository implementations within a story marked [P] can run in parallel
- UI components within a story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Add User Story 4 → Test independently → Deploy/Demo
6. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1
   - Developer B: User Story 2
   - Developer C: User Story 3
   - Developer D: User Story 4
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Hash chain uses SHA-256 for cryptographic security
- Genesis hash is well-known constant (documented, not secret)
- Append-only enforcement uses database triggers + application logic
- Verification performance: 10,000 entries < 5 seconds
- Tampering detection should not block sales operations
