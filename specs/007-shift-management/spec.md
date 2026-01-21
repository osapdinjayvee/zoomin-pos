# Feature Specification: Shift Management

**Feature Branch**: `007-shift-management`
**Created**: 2026-01-21
**Status**: Draft
**Input**: Shift Management: Cash shift lifecycle, open/close shift, cash-in/out events, and end-of-shift reconciliation

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open Shift to Start Workday (Priority: P1)

A cashier arrives at the start of their shift and logs into the POS terminal. Before they can process any sales, the system prompts them to "Open Shift" and count the opening cash in the drawer. They count ₱5,000 in bills and coins, enter this amount, and click "Open Shift". The system records the timestamp, cashier identity, terminal, and opening cash amount, then unlocks the Sales Register screen for normal operations.

**Why this priority**: Opening shift is the absolute prerequisite for all sales operations - without an open shift, cashiers cannot process transactions. This establishes cash accountability from the start of the day.

**Independent Test**: Can be fully tested by logging in as cashier, opening a shift with specified opening cash amount, and verifying that the shift record is created with status=OPEN and sales operations become available. Delivers immediate value by enabling cash-tracked sales.

**Acceptance Scenarios**:

1. **Given** a cashier logs in and no shift is currently open on the terminal, **When** they are prompted to open shift and enter opening_cash=5000.00, **Then** the system creates a shift record with status=OPEN, cashier_user_id, device_id, opened_at timestamp, and unlocks the Sales Register
2. **Given** a cashier attempts to open a shift, **When** they enter a non-numeric or negative opening cash amount, **Then** the system displays validation error "Opening cash must be a positive number" and prevents shift creation
3. **Given** a shift is already OPEN on the terminal, **When** another cashier logs in, **Then** they cannot open a new shift until the current shift is closed (system displays "Shift already open by [Cashier Name] - please close existing shift first")
4. **Given** a cashier opens a shift, **When** the system saves the shift record, **Then** an audit ledger entry is created with event_type=SHIFT_OPEN, user_id, timestamp, and opening_cash amount
5. **Given** the system is offline, **When** a cashier opens a shift, **Then** the operation succeeds using local database with zero network dependency

---

### User Story 2 - Cash In/Out Events During Shift (Priority: P2)

During an open shift, a cashier needs to add cash to the drawer (cash-in) when the drawer gets too full, or remove cash (cash-out/payout) to pay for COD delivery or refund a customer. They press F9 (Cash In/Out shortcut), select event type (CASH_IN, CASH_OUT, PAYOUT, CASH_DROP), enter the amount, provide a reason (e.g., "Bank deposit preparation", "COD payment to supplier", "Customer refund"), and optionally request supervisor approval. The system logs the event with timestamp and updates the expected cash calculation for end-of-shift reconciliation.

**Why this priority**: Cash in/out events are essential for managing cash drawer safety limits and operational needs. This prevents cash-over situations and enables mid-shift cash drops. Priority P2 because it's needed frequently but not as foundational as opening shift.

**Independent Test**: Can be tested by opening a shift, creating cash-in and cash-out events with various amounts and reasons, then verifying that shift_events records are created and expected_cash calculation adjusts accordingly. Delivers operational flexibility for cash management.

**Acceptance Scenarios**:

1. **Given** a shift is OPEN, **When** a cashier presses F9 and creates a CASH_IN event for ₱10,000 with reason "Additional change from bank", **Then** the system creates a shift_event record, logs it to audit ledger, and increases expected_cash by ₱10,000
2. **Given** a shift is OPEN, **When** a cashier creates a CASH_OUT event for ₱3,000 with reason "Petty cash for office supplies", **Then** the system creates a shift_event record and decreases expected_cash by ₱3,000
3. **Given** a cashier attempts to create a PAYOUT event for ₱20,000 (above supervisor approval threshold of ₱10,000), **When** they submit the form, **Then** the system prompts for supervisor PIN approval before creating the event
4. **Given** a supervisor approves a large cash-out event, **When** the event is saved, **Then** the shift_event record includes both cashier_user_id (original actor) and approved_by_user_id (supervisor), and audit ledger captures both identities
5. **Given** a cashier attempts to create a CASH_DROP event, **When** they enter amount=5000.00 and reason="Safe deposit - drawer over limit", **Then** the system creates the event, decreases expected_cash by ₱5,000, and optionally triggers cash drawer open command (if hardware integration enabled)

---

### User Story 3 - Close Shift and Reconcile Cash (Priority: P3)

At the end of their workday, a cashier presses F10 (Close Shift shortcut) and the system displays a "Close Shift" screen showing the calculated expected cash based on opening cash, sales, and cash events. The cashier physically counts the cash in the drawer and enters the counted amount (e.g., ₱48,750.00). The system calculates the variance (expected vs. counted), displays it prominently, and if the variance exceeds ₱500 threshold (configurable), prompts for supervisor approval with variance notes. Once approved, the system sets shift status=CLOSED, generates a shift summary report, and logs the closure to the audit ledger.

**Why this priority**: Shift close is critical for cash accountability and fraud prevention, but it can be deferred until after opening shift and mid-shift events are functional. Priority P3 because it completes the shift lifecycle but isn't blocking for basic sales operations.

**Independent Test**: Can be tested by opening a shift, processing test sales, creating cash events, then closing the shift with counted cash and verifying variance calculation, supervisor approval workflow (if needed), and shift status=CLOSED. Delivers end-of-day accountability.

**Acceptance Scenarios**:

1. **Given** a shift is OPEN with opening_cash=5000, cash_sales=45000, cash_in=10000, cash_out=3000, **When** the cashier closes shift and enters counted_cash=57100.00, **Then** the system calculates expected_cash=57000, variance=+100, displays variance, and allows closure without supervisor approval (below ₱500 threshold)
2. **Given** a shift has variance of ₱650 (above threshold), **When** the cashier attempts to close shift, **Then** the system prompts for supervisor approval with a text field for variance notes (e.g., "Pricing error on 3 transactions - corrected")
3. **Given** a supervisor approves a shift closure with variance, **When** they enter their PIN and variance notes, **Then** the system sets shift status=CLOSED, records approved_by_user_id, variance_notes, and generates shift summary report showing: cashier name, shift duration, total sales, cash events, expected vs. counted cash, variance
4. **Given** a shift is closed, **When** the system saves the closure, **Then** an audit ledger entry is created with event_type=SHIFT_CLOSE, user_id (cashier), approved_by_user_id (if supervisor approval), closing_cash_counted, expected_cash, cash_variance, and timestamp
5. **Given** a cashier attempts to close a shift with counted_cash < 0 or non-numeric, **When** they submit the form, **Then** the system displays validation error "Counted cash must be a positive number" and prevents closure

---

### User Story 4 - View Shift History and Reopen Closed Shift (Priority: P4)

A store manager accesses the "Shift Management" screen to view historical shifts for audit or reporting purposes. They see a list of all shifts for the store with filters by date range, cashier, and status. They can click any shift to view full details including all cash events, sales summary, and variance. If a shift was closed prematurely due to error, a manager with `shifts:reopen` permission can reopen it, which logs the reopen action and allows the original cashier to continue operations and re-close properly.

**Why this priority**: Shift history and reopen capability are important for audit and error correction but can be deferred until the core open/close/events workflow is stable. Priority P4 because it's an administrative/reporting feature rather than operational necessity.

**Independent Test**: Can be tested by creating multiple test shifts, closing them, then viewing shift history with filters, drilling into shift details, and testing reopen functionality. Delivers audit visibility and error correction capability.

**Acceptance Scenarios**:

1. **Given** a manager is on the Shift Management screen, **When** they filter shifts by date_range="2026-01-20 to 2026-01-21" and cashier="Juan Dela Cruz", **Then** the system displays all matching shifts with columns: shift_id, cashier, opened_at, closed_at, opening_cash, closing_cash_counted, variance, status
2. **Given** a manager clicks on a closed shift, **When** the shift detail view loads, **Then** it displays: cashier info, device, shift duration, opening/closing cash, all cash events (type, amount, reason, timestamp), total sales summary (cash/card/e-wallet), calculated expected_cash breakdown, variance with supervisor notes (if any)
3. **Given** a manager with `shifts:reopen` permission views a closed shift that was closed in error, **When** they click "Reopen Shift" and confirm the action, **Then** the system changes shift status from CLOSED back to OPEN, clears closing_cash_counted/variance, logs the reopen event to audit ledger with manager_user_id, and notifies the original cashier
4. **Given** a cashier (without `shifts:reopen` permission) views shift history, **When** they attempt to reopen a closed shift, **Then** the "Reopen Shift" button is hidden/disabled and any direct access attempt returns permission denied error
5. **Given** a manager reopens a shift, **When** the original cashier logs back in, **Then** they see the reopened shift as active and can continue processing sales and cash events before properly closing again

---

### Edge Cases

- **Shift Left Open Overnight**: What happens if a cashier forgets to close a shift and it remains OPEN for 24+ hours? → System allows the shift to remain open but flags it in the Shift Management screen as "Overdue" (open > 12 hours) for manager attention; manager can close it on behalf of the cashier
- **Multiple Cashiers Same Terminal Same Day**: If Cashier A opens a shift, works 8 hours, closes it, then Cashier B logs in on the same terminal, can they open a new shift? → Yes, system allows multiple sequential shifts per terminal per day; each shift is independently tracked
- **Cash Variance Exactly at Threshold**: If configured threshold is ₱500 and variance is exactly ₱500.00, is supervisor approval required? → Yes, approval required for variance >= threshold (inclusive)
- **Negative Variance**: If counted_cash is less than expected_cash (cash short), how is variance displayed? → Variance is signed; negative variance indicates cash short, positive indicates cash over; both require approval if |variance| >= threshold
- **Shift Close During Active Sale**: What happens if a cashier attempts to close shift while a sale is still in DRAFT status? → System prevents shift close and displays "Cannot close shift - 1 sale in progress. Complete or void sale first."
- **Power Failure During Shift**: If power fails mid-shift and system restarts, what happens to the open shift? → Shift remains OPEN in database; when cashier logs back in, they resume the same shift without needing to re-open
- **Cash Sales Without Open Shift**: What if a cashier somehow bypasses open shift check and processes a cash sale? → This is prevented at UI level; Sales Register screen is locked until shift is OPEN; backend validation also enforces this rule
- **Supervisor Approval Timeout**: If cashier requests supervisor approval for large cash-out but supervisor never responds, what happens? → Approval dialog auto-dismisses after 60 seconds; event is not created; cashier must retry or reduce amount

## Requirements *(mandatory)*

### Functional Requirements

**Shift Lifecycle**
- **FR-001**: System MUST require an OPEN shift before allowing any cash sales on a terminal
- **FR-002**: System MUST allow only one OPEN shift per terminal at any given time
- **FR-003**: System MUST record the following when opening a shift: cashier_user_id, device_id, store_id, opened_at timestamp, opening_cash amount, status=OPEN
- **FR-004**: System MUST validate that opening_cash is a non-negative decimal number before creating shift
- **FR-005**: System MUST prevent opening a new shift if an OPEN shift already exists on the terminal (must close existing shift first)
- **FR-006**: System MUST allow shift close only by the cashier who opened it OR by a manager with `shifts:close_any` permission

**Cash Events**
- **FR-007**: System MUST support the following shift event types: CASH_IN (add cash to drawer), CASH_OUT (remove cash from drawer), PAYOUT (cash paid out for business expense), CASH_DROP (cash removed to safe for security)
- **FR-008**: System MUST require a reason (text field, min 5 characters) for all cash events
- **FR-009**: System MUST record the following for each shift event: shift_id, event_type, amount, reason, created_at timestamp, cashier_user_id, approved_by_user_id (if supervisor approval used)
- **FR-010**: System MUST support configurable supervisor approval thresholds per event type (e.g., CASH_OUT > ₱10,000 requires approval)
- **FR-011**: System MUST adjust expected_cash calculation based on cash events: CASH_IN increases expected, CASH_OUT/PAYOUT/CASH_DROP decrease expected
- **FR-012**: System MUST display keyboard shortcut F9 for quick access to Cash In/Out screen during open shift

**Shift Close & Reconciliation**
- **FR-013**: System MUST calculate expected_cash using formula: opening_cash + cash_sales + cash_in - cash_out - cash_refunds - payouts - cash_drops
- **FR-014**: System MUST prompt cashier to enter closing_cash_counted (physical count) when closing shift
- **FR-015**: System MUST calculate cash_variance as: closing_cash_counted - expected_cash (positive = cash over, negative = cash short)
- **FR-016**: System MUST require supervisor approval for shift close if |cash_variance| >= configured threshold (default ₱500)
- **FR-017**: System MUST require variance_notes (text field, min 10 characters) when supervisor approves shift close with variance
- **FR-018**: System MUST prevent shift close if any sales are in DRAFT status (must complete or void sales first)
- **FR-019**: System MUST set shift status=CLOSED and record closed_at timestamp, closing_cash_counted, expected_cash, cash_variance when shift close completes
- **FR-020**: System MUST display keyboard shortcut F10 for quick access to Close Shift screen

**Shift History & Management**
- **FR-021**: Users with `shifts:view` permission MUST be able to view shift history with filters: date range, cashier, status, variance range
- **FR-022**: System MUST display shift summary including: cashier name, device, opened_at, closed_at, duration, opening_cash, closing_cash_counted, expected_cash, variance, number of sales, total cash events
- **FR-023**: System MUST allow managers with `shifts:reopen` permission to reopen a CLOSED shift (for error correction)
- **FR-024**: System MUST log shift reopen action to audit ledger with manager_user_id, reason, and timestamp
- **FR-025**: System MUST flag shifts as "Overdue" in Shift Management screen if they remain OPEN for > 12 hours without closure

**Audit & Reporting**
- **FR-026**: System MUST log all shift lifecycle events to audit ledger: SHIFT_OPEN, SHIFT_CLOSE, SHIFT_REOPEN, CASH_IN, CASH_OUT, PAYOUT, CASH_DROP
- **FR-027**: System MUST include both actor and approver user IDs in audit log when supervisor approval is used
- **FR-028**: System MUST generate a shift summary report on shift close showing: cashier, shift duration, sales summary (count, total by tender type), cash events summary, opening/closing/expected/variance cash breakdown
- **FR-029**: System MUST support exporting shift history to CSV for external analysis

### Key Entities

- **Shift**: Represents a cashier's work session with cash accountability. Attributes: shift_id, store_id, device_id, cashier_user_id, opened_at, closed_at, opening_cash, closing_cash_counted, expected_cash, cash_variance, status (OPEN, CLOSED), variance_notes, approved_by_user_id
- **Shift Event**: Represents a mid-shift cash movement. Attributes: shift_event_id, shift_id, event_type (CASH_IN, CASH_OUT, PAYOUT, CASH_DROP), amount, reason, created_at, cashier_user_id, approved_by_user_id
- **Shift Summary Report**: Calculated view of shift data. Includes: cashier_info, shift_duration, sales_count, sales_total_by_tender, cash_events_summary, opening/closing/expected/variance breakdown

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Shift open completes in < 3 seconds from cashier entering opening_cash to Sales Register unlocking
- **SC-002**: 100% of cash sales are associated with an OPEN shift (no orphaned sales without shift context)
- **SC-003**: Cash event creation (CASH_IN, CASH_OUT, etc.) completes in < 2 seconds with immediate expected_cash recalculation
- **SC-004**: Shift close variance calculation displays in < 1 second after cashier enters counted_cash
- **SC-005**: Supervisor approval workflow for variance completes in < 10 seconds (from cashier request to supervisor PIN to approval logged)
- **SC-006**: 100% of shift lifecycle events (open, close, reopen, cash events) are logged to audit ledger with timestamp, user_id, and details
- **SC-007**: Shift summary report generation completes in < 3 seconds for shifts with up to 500 sales
- **SC-008**: Zero data loss for shifts or cash events during power failure (all operations use atomic transactions)
- **SC-009**: Shift history view with filters (date range, cashier) loads in < 2 seconds for up to 1000 shifts
- **SC-010**: Overdue shift flagging (open > 12 hours) executes in < 500ms and displays visual indicator in Shift Management screen

## Out of Scope *(defer to future iterations)*

- **Multi-Currency Shifts**: Tracking multiple currencies in a single shift (foreign currency exchange)
- **Cash Drawer Hardware Integration**: Automatic cash drawer open/close commands via ESC/POS (basic support only)
- **Petty Cash Ledger**: Detailed expense tracking for payouts (basic reason field only)
- **Shift Handover**: Mid-shift cashier change without closing shift (requires full shift close/reopen)
- **Bank Deposit Tracking**: Linking cash drops to actual bank deposits (out of scope)
- **Predictive Cash Needs**: Suggesting optimal opening_cash based on historical sales patterns
- **Real-Time Variance Alerts**: Mid-shift warnings if cash drawer balance appears inconsistent (would require cash drawer weight sensors)
- **Automated Z-Reading Generation**: End-of-day fiscal reports tied to shift close (covered by separate BIR reporting feature)

## Dependencies

This feature depends on:
- **User Authentication & Authorization (Feature #6)**: Cashier login, supervisor approval workflows, permission checks (`shifts:view`, `shifts:reopen`, `shifts:close_any`)
- **Audit Ledger (Feature #2)**: All shift lifecycle events must be logged immutably
- **Sales Register (Feature #4)**: Sales must be associated with shifts; shift status gates sales operations
- **Payment Processing (Feature #5)**: Cash sales must contribute to expected_cash calculation in shift close
- **Database Transactions**: Shift open, cash events, and shift close must be atomic operations

## Assumptions

1. **Single-Cashier Shifts**: Each shift is associated with exactly one cashier; shift handover requires close/reopen
2. **Terminal-Based Shifts**: Shifts are scoped to a specific terminal (device_id); one cashier can have concurrent shifts on different terminals
3. **Cash-Only Shift Reconciliation**: Shift variance calculation only considers cash tender; card/e-wallet payments are tracked but don't affect expected_cash
4. **Daily Shift Pattern**: Most shifts are opened and closed within the same business day; overnight shifts are edge cases flagged as "Overdue"
5. **Supervisor Approval Thresholds Configured**: Store manager pre-configures cash event thresholds during initial setup (default: CASH_OUT/PAYOUT > ₱10,000 requires approval)
6. **No Cash Drawer Weight Sensors**: Physical cash counting is manual; system cannot detect actual drawer contents
7. **Shift Summary Report Format**: PDF or printed receipt format (ESC/POS); CSV export available for history only
8. **Variance Threshold Consistent**: Single store-wide threshold for shift close variance (e.g., ₱500); not role-specific
9. **Offline Operation**: All shift operations (open, events, close) function 100% offline using local SQLite database
10. **Shift Reopen Rare**: Reopen is an error-correction tool, not a normal workflow; requires manager permission

## Compliance Notes

### BIR Audit Requirements (from `.docs/06-bir-compliance-ph.md`)

- Shift open/close events must be logged to audit ledger to establish accountability for sales transactions during shift period
- Cash variance and supervisor approval (if required) must be recorded for audit trail in case of BIR examination
- Shift summary reports contribute to Z-reading data (end-of-day fiscal summaries) required by BIR

### Data Integrity (from `.docs/08-security-and-audit.md`)

- Shift lifecycle events are append-only; closed shifts should never be modified except via explicit reopen action (logged)
- Expected_cash calculation must be deterministic and auditable; all inputs (opening_cash, sales, cash events) must be immutable once shift is CLOSED
- Cash variance resolution (supervisor approval + notes) provides audit defense for discrepancies

## Clarifications

### Session 2026-01-21

**Q1: When calculating expected_cash at shift close, should the system include ONLY cash payments from sales, or also account for cash change given to customers?**
→ A: expected_cash calculation INCLUDES change given. Formula: expected_cash = opening_cash + cash_sales_total - total_change_given + cash_in_events - cash_out_events. Example: opening ₱5,000 + sales ₱10,000 (customer paid ₱11,000, change ₱1,000) = ₱14,000 (not ₱15,000). Sale_payment table stores tendered_amount and change_amount separately. System sums: cash_sales = SUM(tendered_amount WHERE method=CASH), total_change = SUM(change_amount WHERE method=CASH). This ensures physical cash matches expected calculation.

**Q2: What happens if a cashier tries to open a new shift when they already have an unclosed shift on a different terminal?**
→ A: System allows it. Shifts are terminal-scoped (device_id), not user-scoped. A single user can have multiple concurrent OPEN shifts on different terminals simultaneously. This supports scenarios like: cashier starts shift on Register 1, then helps at Register 2. When closing shift, each terminal's shift is closed independently. Shift history shows device_id to disambiguate. No system-enforced limit on concurrent shifts per user.

**Q3: Should cash_in and cash_out events affect the shift's expected_cash immediately, or only be reconciled when closing the shift?**
→ A: Events affect expected_cash immediately (real-time calculation). expected_cash is NOT stored as a field in shifts table, it's COMPUTED on-demand using query: opening_cash + SUM(cash_sales.amount - cash_sales.change) + SUM(shift_events.amount WHERE type IN (CASH_IN)) - SUM(shift_events.amount WHERE type IN (CASH_OUT, PAYOUT, CASH_DROP)). This ensures expected_cash is always accurate and audit-trail based. Shift close screen displays computed expected_cash vs. counted_cash for variance calculation.

**Q4: If a shift is reopened by a manager, should the original variance and closing_cash_counted be preserved in history, or overwritten when re-closed?**
→ A: Preserve original closure data via versioning. When shift is reopened: set status=REOPENED (new status), create shift_closure_history record capturing original (closing_cash_counted, variance, closed_at, approved_by). Clear closing_cash_counted and cash_variance in main shifts table. On re-close, set status=CLOSED again with new values. Shift history shows: "Closed at [timestamp1] with variance ₱X, reopened at [timestamp2], re-closed at [timestamp3] with variance ₱Y". This maintains full audit trail of all closure attempts.

**Q5: What is the maximum duration a shift can remain open before the system warns or auto-closes, and how should overnight shifts be handled?**
→ A: Shifts have no hard time limit (can stay open indefinitely), but system displays warning banner when shift exceeds 12 hours: "Shift has been open for 13 hours. Please close shift for accurate accounting." Overnight shifts (span multiple calendar days) are flagged with "OVERDUE" status indicator in UI but remain functional. No automatic forced closure (could disrupt operations). Store policy determines max shift duration. For 24-hour stores, cashiers should close/reopen shift at defined cutoff time (e.g., midnight) even mid-shift for clean daily reporting.

**Updated Functional Requirements:**

- **FR-026**: System MUST calculate expected_cash as: opening_cash + SUM(cash_tendered - change_given) + SUM(cash_in) - SUM(cash_out/payout/drop), computed dynamically at shift close
- **FR-027**: System MUST allow users to have multiple concurrent OPEN shifts on different terminals (device_id scoped), with no user-level limit
- **FR-028**: System MUST compute expected_cash in real-time as query result, not as stored field, ensuring audit-trail accuracy
- **FR-029**: System MUST preserve original closure data when shift is reopened via shift_closure_history table, allowing full audit trail of all closure attempts
- **FR-030**: System MUST display warning banner when shift exceeds 12 hours open, flagging overnight shifts as "OVERDUE" without forcing closure

**Updated Key Entities:**

- **Shift**: Added clarification: expected_cash is computed field, not stored; status includes REOPENED state; shift_closure_history table captures versioned closure data
- **Shift Event**: Clarified that events immediately affect expected_cash calculation via real-time query, not via stored aggregates

## References

This specification is based on authoritative documentation in the `.docs` directory per project constitution v1.1.0:

- **`.docs/05-workflows.md`** - Section 6 (Shift workflow, shift state machine, shift close calculations)
- **`.docs/03-data-model.md`** - Section 5.7 (Shifts & cash events schema: shifts table, shift_events table)
- **`.docs/01-requirements.md`** - Section 1.6 (Cash management / Shifts: open, cash in/out, close, end-of-day)
- **`.docs/02-architecture.md`** - Section 4 (Cash Management module)
- **`.docs/08-security-and-audit.md`** - Section 2 (Audit Ledger: shift lifecycle event logging)
