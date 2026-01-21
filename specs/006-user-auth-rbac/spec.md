# Feature Specification: User Authentication & Authorization

**Feature Branch**: `006-user-auth-rbac`
**Created**: 2026-01-21
**Status**: Draft
**Input**: User Authentication & Authorization with PIN-based login and Role-Based Access Control (RBAC)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Fast PIN-Based Login (Priority: P1)

A cashier arrives at a POS terminal that was left logged out (or auto-locked). They enter their 4-digit PIN code and immediately start processing sales. The login completes in under 2 seconds with no password complexity, no email verification, and no external network dependency.

**Why this priority**: PIN login is the absolute foundation - without it, no cashier can access the system. This must work offline and be fast enough for high-traffic retail environments where cashiers frequently switch stations or shifts.

**Independent Test**: Can be fully tested by creating a test user with a PIN, logging in, and verifying session establishment. Delivers immediate value by enabling basic system access.

**Acceptance Scenarios**:

1. **Given** a cashier is at the login screen, **When** they enter their 4-digit PIN and press Enter, **Then** the system authenticates them in < 2 seconds and displays the Sales Register screen with their username shown in the status bar
2. **Given** a cashier enters an incorrect PIN, **When** they submit the login form, **Then** the system displays "Invalid PIN" error and increments failed login attempt counter
3. **Given** a cashier has entered 5 consecutive wrong PINs, **When** they attempt a 6th login, **Then** the system locks their account for 15 minutes and notifies all supervisor terminals
4. **Given** a logged-in cashier is idle for 5 minutes, **When** the inactivity timeout expires, **Then** the system auto-locks and returns to login screen, preserving any in-progress DRAFT sales
5. **Given** the system is offline, **When** a cashier logs in with a valid PIN, **Then** authentication succeeds using locally cached credentials without any network dependency

---

### User Story 2 - Permission-Based Access Control (Priority: P2)

Once logged in, cashiers and supervisors see different menus and capabilities based on their assigned role. A cashier role can process sales and apply small discounts, but attempting to void a sale triggers a supervisor approval prompt. A supervisor can approve the void by entering their own PIN inline without the original cashier logging out.

**Why this priority**: RBAC prevents unauthorized actions that could lead to fraud, compliance violations, or data integrity issues. It's the second most critical feature after basic login because it enforces policy and audit requirements.

**Independent Test**: Can be tested by creating two roles (Cashier, Supervisor) with different permissions, logging in with each, and verifying that restricted actions require approval. Delivers fraud prevention and audit compliance.

**Acceptance Scenarios**:

1. **Given** a cashier is logged in, **When** they navigate the main menu, **Then** the system hides or disables menu items they lack permission for (e.g., "User Management", "Close Shift", "Inventory Adjustments")
2. **Given** a cashier attempts to void a ₱5,000 sale, **When** they click "Void Sale" button, **Then** the system prompts for supervisor approval with a PIN entry dialog overlaid on the register screen
3. **Given** a supervisor enters their PIN for approval, **When** the system validates the PIN and verifies the supervisor has `sales:void` permission, **Then** the void is approved, logged to audit ledger with both user IDs (requestor + approver), and the sale status changes to VOIDED
4. **Given** a supervisor with `products:manage` permission is logged in, **When** they navigate to Product Catalog, **Then** they see "Add Product", "Edit", and "Delete" actions that cashiers cannot access
5. **Given** a user attempts to access a protected API endpoint directly, **When** their session lacks the required permission, **Then** the system returns HTTP 403 Forbidden and logs the unauthorized access attempt

---

### User Story 3 - User and Role Management (Priority: P3)

A store manager (with `users:manage` permission) accesses the "User Management" screen to create a new cashier account. They fill in the full name, assign a unique employee ID, set a temporary 4-digit PIN, and select the "Cashier" role from a dropdown. The new user can log in immediately with the temporary PIN and is prompted to change it on first login.

**Why this priority**: User lifecycle management (onboarding, offboarding, role changes) is essential for multi-user stores but can be deferred until after basic login and permission enforcement are operational.

**Independent Test**: Can be tested by logging in as admin, creating a new user with assigned role, then logging in as that new user and verifying permissions. Delivers operational flexibility for staff management.

**Acceptance Scenarios**:

1. **Given** a manager is on the User Management screen, **When** they click "Add User" and fill in name="Juan Dela Cruz", employee_id="EMP001", pin="1234", role="Cashier", **Then** the system creates the user record, hashes the PIN, and displays the new user in the active users list
2. **Given** a new user logs in for the first time with a temporary PIN, **When** authentication succeeds, **Then** the system prompts them to set a new 4-digit PIN before allowing access to the main application
3. **Given** a manager views the User Management screen, **When** they select a user and click "Change Role", **Then** they can assign a different role (e.g., change from "Cashier" to "Shift Supervisor") and the change takes effect immediately without requiring the user to log out
4. **Given** an employee is terminated, **When** the manager selects their user account and clicks "Deactivate", **Then** the system sets `is_active=false`, logs the deactivation event to audit ledger, and prevents future logins by that user
5. **Given** a user forgot their PIN, **When** the manager selects their account and clicks "Reset PIN", **Then** the manager assigns a new temporary PIN and the user is flagged to change it on next login

---

### Edge Cases

- **Concurrent Sessions**: What happens when a user attempts to log in from a second terminal while already logged in elsewhere? → System allows concurrent sessions but logs each session independently for audit purposes
- **Session Expiry During Sale**: How does the system handle auto-lock occurring mid-transaction while a cashier is building a cart? → The sale is saved as DRAFT status and re-associated with the user when they re-authenticate
- **Permission Changes During Active Session**: If a supervisor changes a user's role/permissions while they're logged in, when do the new permissions take effect? → Changes take effect on next action (permissions checked per-request), not requiring immediate logout
- **PIN Collision**: What if two employees accidentally set the same PIN during initial setup? → System allows duplicate PINs (authentication requires employee_id + PIN combination, not PIN alone)
- **Role Deletion with Active Users**: Can a manager delete a role that is currently assigned to active users? → No, system prevents role deletion if any users are assigned to it; manager must reassign users first
- **Failed Hash Verification**: What happens if the PIN hash stored in the database becomes corrupted? → System treats as authentication failure; manager must reset the PIN
- **Supervisor Approval Timeout**: If a cashier requests supervisor approval but the supervisor never responds, how long does the approval dialog remain open? → Dialog auto-dismisses after 60 seconds with "Approval timeout - operation cancelled" message

## Requirements *(mandatory)*

### Functional Requirements

**Authentication**
- **FR-001**: System MUST authenticate users using employee_id + 4-digit PIN combination
- **FR-002**: System MUST hash PIN codes using bcrypt or Argon2 before storing in database (never store plaintext PINs)
- **FR-003**: System MUST complete authentication in < 2 seconds for valid credentials
- **FR-004**: System MUST function offline using locally cached user credentials and permissions
- **FR-005**: System MUST lock user accounts after 5 consecutive failed login attempts for 15 minutes
- **FR-006**: System MUST auto-lock sessions after 5 minutes of inactivity (configurable per store)
- **FR-007**: System MUST preserve in-progress DRAFT sales when auto-lock occurs, re-associating them with the user upon re-authentication

**Authorization (RBAC)**
- **FR-008**: System MUST enforce role-based access control (RBAC) for all protected actions
- **FR-009**: System MUST define permissions using format `resource:action` (e.g., `sales:void`, `products:manage`, `users:create`)
- **FR-010**: System MUST allow multiple roles per store, where each role has a set of assigned permissions
- **FR-011**: System MUST assign exactly one role to each user
- **FR-012**: System MUST check permissions on every protected action (frontend UI disabling AND backend enforcement)
- **FR-013**: System MUST support inline supervisor approval for restricted actions (e.g., void sale, large discount)
- **FR-014**: System MUST log both the original actor and the approving supervisor to audit ledger when approval is used

**User Management**
- **FR-015**: Users with `users:manage` permission MUST be able to create new user accounts
- **FR-016**: System MUST require unique employee_id per user within a store
- **FR-017**: System MUST support setting temporary PINs that force password change on first login
- **FR-018**: System MUST allow managers to reset forgotten PINs
- **FR-019**: System MUST support user deactivation (soft delete) rather than hard deletion for audit trail preservation
- **FR-020**: System MUST allow role reassignment for existing users with immediate effect

**Session Management**
- **FR-021**: System MUST create a session record for each login, storing user_id, login timestamp, terminal identifier, and session token
- **FR-022**: System MUST allow multiple concurrent sessions per user across different terminals
- **FR-023**: System MUST log all session events (login, logout, auto-lock, failed attempts) to audit ledger
- **FR-024**: System MUST display the currently logged-in username in the application status bar at all times

### Key Entities

- **User**: Represents a system user (cashier, supervisor, manager, admin). Attributes: user_id, store_id, employee_id (unique), full_name, pin_hash, role_id, is_active, require_pin_change, failed_login_count, locked_until, created_at, updated_at
- **Role**: Represents a permission set assigned to users. Attributes: role_id, store_id, role_name (e.g., "Cashier", "Shift Supervisor", "Manager"), description, is_system_role (built-in vs. custom)
- **Permission**: Represents a granular capability. Attributes: permission_id, permission_key (e.g., "sales:void"), resource, action, description
- **RolePermission**: Many-to-many mapping between roles and permissions. Attributes: role_id, permission_id
- **UserSession**: Tracks active login sessions. Attributes: session_id, user_id, store_id, terminal_id, login_at, last_activity_at, logout_at, session_token, ip_address

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: PIN-based login completes in < 2 seconds for valid credentials (99th percentile)
- **SC-002**: 100% of protected actions enforce permission checks (no bypasses)
- **SC-003**: System auto-locks after exactly 5 minutes of inactivity with zero false triggers (verified via load testing)
- **SC-004**: Zero plaintext PINs stored in database (verified via security audit)
- **SC-005**: 100% of authentication events logged to audit ledger with timestamp, user_id, terminal_id, success/failure
- **SC-006**: Authentication succeeds offline using locally cached credentials with zero external dependencies
- **SC-007**: Account lockout (after 5 failed attempts) triggers within 100ms of the 5th failure and notifies supervisors within 5 seconds
- **SC-008**: Supervisor approval workflow (from cashier request to supervisor PIN entry to approval logged) completes in < 10 seconds
- **SC-009**: Role permission changes take effect within 1 second of save operation (checked on next user action)
- **SC-010**: Zero unauthorized access incidents in production (verified via audit log analysis)

## Out of Scope *(defer to future iterations)*

- **Biometric Authentication**: Fingerprint or facial recognition login
- **Two-Factor Authentication (2FA)**: SMS or authenticator app verification
- **Password Complexity Rules**: PINs are fixed at 4 digits, no complexity requirements
- **OAuth/SSO Integration**: Third-party authentication providers
- **Granular Permission Builder UI**: Pre-defined roles only; no custom permission assignment in MVP
- **Password Expiry Policies**: PINs do not expire automatically
- **Audit Log UI for Users**: Viewing historical login/permission events (exists in database but no UI)
- **Role Hierarchy**: Flat role structure only; no role inheritance or cascading permissions

## Dependencies

This feature depends on:
- **Audit Ledger (Feature #2)**: All authentication and authorization events must be logged immutably
- **Store Settings**: Store-level configuration for session timeout duration and lockout thresholds
- **Database Transactions**: PIN changes, role assignments, and user deactivation must be atomic
- **Terminal Identification**: Each POS terminal must have a unique identifier for session tracking

## Assumptions

1. **Employee IDs are Pre-Assigned**: Store manager provides unique employee IDs during user creation (system does not auto-generate them)
2. **PIN Format**: All PINs are exactly 4 numeric digits (no letters, no variable length)
3. **Single Store Scope**: Users are scoped to a single store_id; multi-store user accounts are out of scope for MVP
4. **No Network Dependency**: Authentication and authorization work 100% offline using local SQLite database
5. **Terminal Trust Model**: Each terminal is physically secured; no additional terminal authentication required beyond user login
6. **Role Pre-Definition**: Initial roles (Admin, Manager, Shift Supervisor, Cashier) are seeded during system setup
7. **Session Tokens**: Tokens are stored locally and not transmitted over network (local-only application)
8. **No Remote Wipe**: If a user is deactivated, active sessions on other terminals are not forcibly terminated (logout on next action)

## Compliance Notes

### BIR Audit Requirements (from `.docs/06-bir-compliance-ph.md`)

- All authentication events (login, logout, failed attempts) must be logged to audit ledger with timestamp, user_id, terminal_id for BIR audit trail compliance
- User identity must be captured for all financial transactions (sales, voids, refunds) to satisfy BIR accountability requirements
- Supervisor approval for voids/refunds must be logged with both requestor and approver identities to prevent unauthorized transaction manipulation

### Data Protection (from `.docs/08-security-and-audit.md`)

- PINs must be hashed using bcrypt (work factor ≥ 12) or Argon2 to prevent credential exposure
- User sessions must be isolated per store_id to prevent cross-store data access
- Failed login attempts must be rate-limited to prevent brute force attacks (account lockout after 5 failures)

## Clarifications

### Session 2026-01-21

**Q1: Should authentication use employee_id alone as the username, or require a combination of employee_id + store_id for login in multi-store deployments?**
→ A: Authentication uses employee_id alone as username (unique within store). Users are scoped to single store_id in Phase 1. Database enforces UNIQUE constraint on (store_id, employee_id). Login flow: cashier enters employee_id + PIN, system looks up user WHERE store_id = current_terminal_store_id AND employee_id = input. Multi-store deployments have separate user accounts per store. Phase 2 may support cross-store users with different approach.

**Q2: What is the exact bcrypt work factor (cost) and Argon2 parameters to use for PIN hashing, balancing security vs. 2-second login performance requirement?**
→ A: Use bcrypt with work factor 10 (2^10 = 1,024 rounds). This provides strong security while completing hash verification in ~100-200ms on typical POS hardware (leaving 1.8s for database lookup and session creation). For Argon2id (preferred), use: memory=64MB, iterations=3, parallelism=1. Test on target hardware to ensure < 2s total login time. Store hash algorithm identifier with hash (e.g., "$2b$10$..." for bcrypt) to support future algorithm migration.

**Q3: When auto-lock occurs with an in-progress cart (DRAFT sale), how should the system associate the cart with the re-authenticating user if a different user logs in?**
→ A: DRAFT sale is locked to original user_id. When auto-lock occurs, sale record retains cashier_user_id. If same user re-authenticates, cart is restored automatically. If DIFFERENT user logs in, cart remains hidden and marked "locked by [Original User Name]" in held sales list. Only original user (or supervisor with override permission) can recall locked cart. This prevents cart theft/confusion between cashiers sharing terminals.

**Q4: For inline supervisor approval, should the system validate that the approving user's role has BOTH the requested permission AND a "supervisor" flag, or only check for the specific permission?**
→ A: Check only for the SPECIFIC permission required by the action. No separate "supervisor" flag. Example: for sales:void action, approval flow checks if approving user has "sales:void" permission (typically assigned to Supervisor/Manager roles, not Cashier). This allows flexible RBAC - a user with "sales:void" can approve voids regardless of role name. Role names are labels; permissions are enforcement points.

**Q5: What is the maximum number of concurrent sessions allowed per user, and should there be a hard limit to prevent session exhaustion attacks?**
→ A: No hard limit on concurrent sessions per user (allows legitimate use: cashier working 2 registers, supervisor monitoring multiple terminals). Hard limit at STORE level: maximum 50 active sessions per store_id (prevents abuse). When limit reached, reject new logins with error: "Maximum active sessions reached. Please close idle sessions." Auto-lock (5min inactivity) naturally cleans up stale sessions. Session records retained in database with logout_at timestamp for audit, but inactive sessions don't count toward limit.

**Updated Functional Requirements:**

- **FR-025**: System MUST use bcrypt work factor 10 or Argon2id (memory=64MB, iterations=3, parallelism=1) for PIN hashing, ensuring < 2s login time
- **FR-026**: System MUST lock DRAFT sales to original user_id on auto-lock, preventing access by different users without supervisor override
- **FR-027**: System MUST validate inline approvals by checking if approving user has the specific required permission, not a generic "supervisor" flag
- **FR-028**: System MUST enforce maximum 50 concurrent active sessions per store_id, rejecting new logins when limit reached
- **FR-029**: System MUST scope employee_id uniqueness to store_id, using UNIQUE constraint on (store_id, employee_id) combination

**Updated Key Entities:**

- **User**: Added constraint: UNIQUE (store_id, employee_id); pin_hash format includes algorithm identifier (e.g., "$2b$10$..." for bcrypt)
- **UserSession**: Added clarification: active sessions (logout_at IS NULL) count toward store limit of 50; historical sessions retained indefinitely for audit
- **Sale (Draft)**: Added locking behavior: when auto-lock occurs, cashier_user_id preserves original user, preventing other users from modifying

## References

This specification is based on authoritative documentation in the `.docs` directory per project constitution v1.1.0:

- **`.docs/08-security-and-audit.md`** - Section 1 (Authentication & Authorization), Section 2.2 (User Session Management), Section 3 (RBAC Model)
- **`.docs/02-architecture.md`** - Section 4.7 (Security Module), Section 5 (Cross-Cutting Concerns - RBAC enforcement)
- **`.docs/03-data-model.md`** - Section 6 (Security Schema: users, roles, permissions, role_permissions, user_sessions)
- **`.docs/01-requirements.md`** - Section 3.2 (Non-Functional: Security - user authentication, role-based access)
- **`.docs/05-workflows.md`** - Section 6 (Supervisor Approval Workflows for void, refund, large discounts)
