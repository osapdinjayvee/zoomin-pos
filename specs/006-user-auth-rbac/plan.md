# Implementation Plan: User Authentication & Authorization

**Branch**: `006-user-auth-rbac` | **Date**: 2026-01-21 | **Spec**: [spec.md](./spec.md)

## Summary

Implement PIN-based authentication system with Role-Based Access Control (RBAC) for cashiers, supervisors, and managers. Offline-first authentication with < 2 second login, bcrypt-hashed PINs, permission-based UI/API guards, supervisor approval workflows, and comprehensive audit logging. Supports user lifecycle management (create, deactivate, role changes, PIN reset) and session management (auto-lock, concurrent session detection).

## Technical Context

**Language/Version**: TypeScript 5.x, Vue 3 (Composition API)
**Primary Dependencies**: Vue 3, Pinia, Vue Router, bcrypt.js (PIN hashing), shadcn-vue, Vite, better-sqlite3
**Storage**: SQLite (local database, offline-first)
**Testing**: Vitest (unit tests), Playwright (E2E tests)
**Target Platform**: Desktop (Electron) - primary, Mobile (Capacitor) - future
**Project Type**: Web application (Vue SPA with future Electron/Capacitor wrappers)
**Performance Goals**: Login < 2s, permission check < 10ms, supervisor approval prompt < 500ms
**Constraints**: Offline-capable (100% SQLite), bcrypt for PIN hashing (no plaintext storage), audit all auth events
**Scale/Scope**: Support 50+ users per store, 10+ roles, 100+ permissions

**Testing Priority**: This is a **critical security feature** requiring comprehensive test coverage:
- Unit tests for all 29 functional requirements (PIN hashing, lockout logic, permission checks, session management)
- E2E tests for 3 critical flows: login, permission enforcement, automatic lockout
- Security audit tests: no plaintext PINs stored, SQL injection resistance, timing attack protection
- Target coverage: >90% for authentication/authorization modules

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle Compliance

✅ **I. Offline-First**: All authentication works 100% offline using local SQLite with bcrypt hashing
✅ **II. Data Integrity & Auditability**: All auth events (login, logout, approval, failed attempts) logged to audit_ledger
✅ **III. Compliance-Oriented**: RBAC enforces BIR compliance permissions (supervisor approval for voids, Z-readings)
✅ **IV. Test-Driven Development**: Each user story (P1-P5) has test scenarios; tests written before implementation
✅ **V. Extensibility & Modularity**: Auth is a bounded context, can be extended with biometric auth, SSO in future

### Gates

✅ **Security**: PINs hashed with bcrypt (cost factor 10), failed login lockout, session tokens, audit logging
✅ **Performance**: bcrypt hash verification optimized for < 2s login on typical hardware
✅ **Technology**: Vue 3 + Pinia for auth state, Vue Router guards for protected routes
✅ **Compliance**: Supervisor approval workflow with dual-user audit trail
✅ **Documentation**: References `.docs/08-security-and-audit.md`, `.docs/02-architecture.md`

**GATE STATUS**: ✅ PASS - No violations. All constitution principles satisfied.

## Project Structure

### Documentation (this feature)

```text
specs/006-user-auth-rbac/
├── plan.md              # This file
├── research.md          # Phase 0: bcrypt best practices, Vue Router guards, RBAC patterns
├── data-model.md        # Phase 1: users, roles, permissions, user_sessions tables
├── quickstart.md        # Phase 1: Developer setup, test accounts
├── contracts/           # Phase 1: API contracts
│   ├── composables.ts   # useAuth, usePermissions, useUserManager
│   └── use-cases.ts     # LoginUser, ValidatePermission, RequestSupervisorApproval
└── tasks.md             # Phase 2: Implementation tasks (created by /tasks command)
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── ui/                              # shadcn-vue base components (reused)
│   │   ├── data-table/                  # Reusable DataTable (for user management)
│   │   ├── dialog/
│   │   ├── form/
│   │   ├── input/
│   │   ├── button/
│   │   └── alert/
│   ├── auth/                            # Authentication components
│   │   ├── LoginForm.vue                # PIN entry form (4-digit input)
│   │   ├── PINInput.vue                 # Custom 4-digit PIN input component
│   │   ├── SupervisorApprovalDialog.vue # Inline supervisor approval overlay
│   │   ├── SessionLockScreen.vue        # Auto-lock screen (preserves session)
│   │   ├── FirstLoginPINChange.vue      # Force PIN change on first login
│   │   └── PermissionGuard.vue          # Component-level permission wrapper
│   ├── user-management/                 # User & Role management
│   │   ├── UserTable.vue                # User list (uses DataTable)
│   │   ├── UserForm.vue                 # Create/edit user
│   │   ├── RoleForm.vue                 # Create/edit role
│   │   ├── PermissionSelector.vue       # Multi-select permission checkboxes
│   │   └── UserActivityLog.vue          # User's login/activity history
│   └── shared/
│       ├── StatusBadge.vue              # Active/Inactive status indicators
│       └── AvatarIcon.vue               # User avatar with initials
│
├── composables/
│   ├── useAuth.ts                       # Login, logout, session management
│   ├── usePermissions.ts                # Check permissions, require approval
│   ├── useUserManager.ts                # CRUD for users and roles
│   ├── useSession.ts                    # Session tracking, auto-lock
│   └── useAuditLogger.ts                # Log auth events (reused)
│
├── use-cases/
│   ├── auth/
│   │   ├── LoginUser.ts                 # Authenticate with PIN (bcrypt verification)
│   │   ├── LogoutUser.ts                # End session, create audit log
│   │   ├── ValidatePermission.ts        # Check if user has permission
│   │   ├── RequestSupervisorApproval.ts # Inline supervisor approval workflow
│   │   ├── LockSession.ts               # Auto-lock after inactivity
│   │   ├── UnlockSession.ts             # Re-authenticate to unlock
│   │   ├── CreateUser.ts                # Create new user with role
│   │   ├── DeactivateUser.ts            # Soft-delete user
│   │   ├── ResetUserPIN.ts              # Admin PIN reset
│   │   └── ChangeUserRole.ts            # Reassign user role
│
├── stores/
│   ├── authStore.ts                     # Pinia store for current user, session, permissions
│   └── userManagementStore.ts           # Pinia store for user/role CRUD
│
├── db/
│   ├── schema/
│   │   ├── auth.sql                     # users, roles, permissions, role_permissions, user_sessions tables
│   │   └── migrations/
│   │       └── 006_add_auth_tables.sql
│   └── repositories/
│       ├── UserRepository.ts            # User CRUD
│       ├── RoleRepository.ts            # Role and permissions CRUD
│       └── SessionRepository.ts         # Session management
│
├── router/
│   ├── index.ts                         # Vue Router with route guards
│   └── guards/
│       ├── authGuard.ts                 # Require authentication
│       └── permissionGuard.ts           # Require specific permission
│
├── views/
│   ├── auth/
│   │   ├── LoginView.vue                # Login screen
│   │   └── SessionLockedView.vue        # Session locked screen
│   ├── user-management/
│   │   ├── UsersView.vue                # User management screen (list + create/edit)
│   │   ├── RolesView.vue                # Role management screen
│   │   └── PermissionsView.vue          # Permissions reference (read-only)
│   └── settings/
│       └── ProfileView.vue              # Current user profile (change PIN)
│
├── utils/
│   ├── pinHasher.ts                     # bcrypt PIN hashing/verification
│   ├── permissionChecker.ts             # Permission validation logic
│   └── sessionToken.ts                  # Session token generation (UUID + expiry)
│
└── types/
    ├── auth.ts                          # User, Role, Permission, Session interfaces
    └── permissions.ts                   # Permission constants (enum or const)

tests/
├── unit/
│   ├── composables/
│   │   ├── useAuth.spec.ts              # Test login, logout, session
│   │   └── usePermissions.spec.ts       # Test permission checks
│   ├── use-cases/
│   │   ├── LoginUser.spec.ts            # Test PIN verification, lockout
│   │   └── ValidatePermission.spec.ts   # Test RBAC logic
│   └── utils/
│       └── pinHasher.spec.ts            # Test bcrypt hashing
│
└── e2e/
    ├── login.spec.ts                    # PIN login, failed attempts, lockout
    ├── permissions.spec.ts              # RBAC UI guards, supervisor approval
    ├── user-management.spec.ts          # Create, edit, deactivate users
    └── session-management.spec.ts       # Auto-lock, concurrent sessions
```

**Structure Decision**: Vue 3 SPA with layered architecture. Authentication is a foundational bounded context that all other features depend on. bcrypt.js used for client-side PIN hashing (Electron/Capacitor environment). Vue Router guards enforce authentication and permissions at route level. Pinia store holds current user session and permissions for reactive permission checks throughout the app.

## Complexity Tracking

> No constitution violations. This section is not applicable.

---

## Phase 0: Research

**Output**: `research.md`

### Research Tasks

1. **bcrypt in Electron/Node.js Context**
   - Research bcrypt cost factor for < 2s performance (likely factor 10)
   - Study bcrypt.js vs native bcrypt (compatibility with Electron/Capacitor)
   - Investigate fallback strategies if bcrypt unavailable

2. **Vue Router Authentication Guards**
   - Research beforeEach global guard patterns
   - Study per-route meta fields for permission requirements
   - Investigate redirect handling (return to intended route after login)

3. **RBAC Implementation Patterns**
   - Research role-permission matrix storage (join table vs embedded)
   - Study permission naming conventions (resource:action format)
   - Investigate hierarchical roles (role inheritance)

4. **Session Management Strategies**
   - Research session token generation (UUID + expiry timestamp)
   - Study session persistence (localStorage vs sessionStorage)
   - Investigate concurrent session detection (same user, multiple devices)

5. **Supervisor Approval UX Patterns**
   - Research inline approval dialogs (modal overlays)
   - Study approval request context (action details, requestor info)
   - Investigate approval timeout mechanisms

**Research Deliverables**:
- bcrypt cost factor decision (10 for desktop, may adjust for mobile)
- Permission naming convention (`sales:void`, `products:manage`, `users:manage`)
- Session token format (UUID v4 + expiry in SQLite)
- Supervisor approval dialog design (modal with PIN input, action context)

---

## Phase 1: Design & Contracts

**Prerequisites**: `research.md` complete

### Data Model (`data-model.md`)

**Entities**:

1. **users**
   ```sql
   CREATE TABLE users (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     employee_id TEXT NOT NULL,
     full_name TEXT NOT NULL,
     pin_hash TEXT NOT NULL,  -- bcrypt hash of 4-digit PIN
     role_id TEXT NOT NULL REFERENCES roles(id),
     is_active INTEGER NOT NULL DEFAULT 1,
     must_change_pin INTEGER NOT NULL DEFAULT 0,
     failed_login_attempts INTEGER NOT NULL DEFAULT 0,
     locked_until TEXT,  -- ISO8601 timestamp, NULL if not locked
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     UNIQUE(store_id, employee_id)
   );
   CREATE INDEX idx_users_store ON users(store_id);
   CREATE INDEX idx_users_employee ON users(employee_id);
   ```

2. **roles**
   ```sql
   CREATE TABLE roles (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     name TEXT NOT NULL,
     description TEXT,
     is_system_role INTEGER NOT NULL DEFAULT 0,  -- 1 for built-in roles (cannot delete)
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     UNIQUE(store_id, name)
   );
   CREATE INDEX idx_roles_store ON roles(store_id);
   ```

3. **permissions**
   ```sql
   CREATE TABLE permissions (
     id TEXT PRIMARY KEY,
     code TEXT NOT NULL UNIQUE,  -- e.g., 'sales:void', 'products:manage'
     description TEXT NOT NULL,
     category TEXT NOT NULL,  -- 'sales', 'inventory', 'users', 'reports', etc.
     created_at TEXT NOT NULL
   );
   -- Seed data: INSERT INTO permissions (id, code, description, category) VALUES (...);
   ```

4. **role_permissions**
   ```sql
   CREATE TABLE role_permissions (
     role_id TEXT NOT NULL REFERENCES roles(id),
     permission_id TEXT NOT NULL REFERENCES permissions(id),
     granted_at TEXT NOT NULL,
     PRIMARY KEY (role_id, permission_id)
   );
   CREATE INDEX idx_role_permissions_role ON role_permissions(role_id);
   ```

5. **user_sessions**
   ```sql
   CREATE TABLE user_sessions (
     id TEXT PRIMARY KEY,
     user_id TEXT NOT NULL REFERENCES users(id),
     token TEXT NOT NULL UNIQUE,
     device_id TEXT,  -- Optional: track device/terminal
     login_at TEXT NOT NULL,
     last_activity_at TEXT NOT NULL,
     expires_at TEXT NOT NULL,
     is_locked INTEGER NOT NULL DEFAULT 0,
     logout_at TEXT,
     created_at TEXT NOT NULL
   );
   CREATE INDEX idx_sessions_user ON user_sessions(user_id);
   CREATE INDEX idx_sessions_token ON user_sessions(token);
   ```

6. **audit_ledger** (extend existing)
   ```sql
   -- Add event types: LOGIN, LOGOUT, FAILED_LOGIN, SESSION_LOCK, SESSION_UNLOCK,
   -- SUPERVISOR_APPROVAL, USER_CREATED, USER_DEACTIVATED, ROLE_CHANGED, PIN_RESET
   ```

**Validation Rules**:
- Users: PIN must be 4 digits, employee_id unique per store, role_id must exist
- Roles: name unique per store, system roles cannot be deleted
- Sessions: expires_at must be > login_at, auto-expire after 12 hours

**State Transitions**:
- Users: active → locked (5 failed attempts) → unlocked (after 15 min or admin reset)
- Sessions: active → locked (inactivity timeout) → unlocked (re-authenticate) → logged_out

### API Contracts (`contracts/`)

**Composables Interface** (`composables.ts`):

```typescript
// composables/useAuth.ts
interface LoginInput {
  pin: string
  deviceId?: string
}

interface LoginResult {
  success: boolean
  user?: User
  session?: Session
  error?: string
}

export function useAuth() {
  const currentUser: Ref<User | null>
  const isAuthenticated: Ref<boolean>
  const isSessionLocked: Ref<boolean>

  const login: (input: LoginInput) => Promise<LoginResult>
  const logout: () => Promise<void>
  const lockSession: () => Promise<void>
  const unlockSession: (pin: string) => Promise<LoginResult>
  const changePIN: (oldPin: string, newPin: string) => Promise<void>

  return { currentUser, isAuthenticated, isSessionLocked, login, logout, lockSession, unlockSession, changePIN }
}

// composables/usePermissions.ts
export function usePermissions() {
  const hasPermission: (permission: string) => boolean
  const hasAnyPermission: (permissions: string[]) => boolean
  const hasAllPermissions: (permissions: string[]) => boolean
  const requireSupervisorApproval: (action: string, context?: any) => Promise<{ approved: boolean; supervisorId?: string }>

  return { hasPermission, hasAnyPermission, hasAllPermissions, requireSupervisorApproval }
}

// composables/useUserManager.ts
export function useUserManager() {
  const users: Ref<User[]>
  const roles: Ref<Role[]>

  const fetchUsers: () => Promise<void>
  const fetchRoles: () => Promise<void>
  const createUser: (data: CreateUserInput) => Promise<User>
  const updateUser: (id: string, data: UpdateUserInput) => Promise<User>
  const deactivateUser: (id: string) => Promise<void>
  const resetUserPIN: (userId: string, newPIN: string) => Promise<void>
  const changeUserRole: (userId: string, roleId: string) => Promise<void>

  return { users, roles, fetchUsers, fetchRoles, createUser, updateUser, deactivateUser, resetUserPIN, changeUserRole }
}
```

**Use-Case Signatures** (`use-cases.ts`):

```typescript
// use-cases/auth/LoginUser.ts
interface LoginUserInput {
  pin: string
  storeId: string
  deviceId?: string
}

interface LoginUserOutput {
  success: boolean
  user?: User
  session?: Session
  error?: string  // 'INVALID_PIN' | 'ACCOUNT_LOCKED' | 'ACCOUNT_INACTIVE'
}

export class LoginUser {
  async execute(input: LoginUserInput): Promise<LoginUserOutput>
}

// use-cases/auth/ValidatePermission.ts
interface ValidatePermissionInput {
  userId: string
  permission: string
}

export class ValidatePermission {
  async execute(input: ValidatePermissionInput): Promise<boolean>
}

// use-cases/auth/RequestSupervisorApproval.ts
interface RequestSupervisorApprovalInput {
  action: string  // e.g., 'VOID_SALE'
  requiredPermission: string  // e.g., 'sales:void'
  requestorUserId: string
  contextData?: any  // Action-specific data (sale_id, amount, etc.)
}

interface RequestSupervisorApprovalOutput {
  approved: boolean
  supervisorUserId?: string
  reason?: string
}

export class RequestSupervisorApproval {
  async execute(input: RequestSupervisorApprovalInput): Promise<RequestSupervisorApprovalOutput>
}
```

### Quickstart Guide (`quickstart.md`)

**Developer Setup**:

1. Database migration: Run `006_add_auth_tables.sql`
2. Seed data: Run seed script to create default roles and permissions
3. Create test users:
   - Admin: employee_id="ADMIN", pin="0000", role="Owner"
   - Cashier: employee_id="CASH01", pin="1111", role="Cashier"
   - Supervisor: employee_id="SUP01", pin="2222", role="Supervisor"
4. Run tests: `npm run test:unit -- --grep "auth"`
5. Start dev server: `npm run dev`
6. Navigate to `/login` to test authentication

**Testing**:
- Unit tests: `npm run test:unit -- src/use-cases/auth`
- E2E tests: `npm run test:e2e -- tests/e2e/login.spec.ts`

**Key Workflows**:
1. Login → Verify permissions → Access protected routes
2. Attempt privileged action → Supervisor approval prompt → Dual-user audit log
3. Create user → Assign role → Test login with new user
4. Auto-lock after inactivity → Unlock with PIN

---

## Phase 2: Tasks (Not Created by /plan)

Phase 2 tasks will be generated by the `/tasks` command. Expected task categories:
- P1: PIN-based login with bcrypt hashing
- P2: RBAC with permission checks and route guards
- P3: User and role management UI
- P4: Session management (auto-lock, concurrent sessions)
- P5: Audit logging and login history
- Testing: Unit tests, E2E tests for each priority

---

## Implementation Notes

### PIN Hashing with bcrypt

**Hash Generation** (during user creation or PIN change):
```typescript
import bcrypt from 'bcrypt'
const pinHash = await bcrypt.hash(pin, 10)  // Cost factor 10 for ~200ms on typical hardware
```

**PIN Verification** (during login):
```typescript
const isValid = await bcrypt.compare(enteredPIN, user.pin_hash)
```

**Performance**: bcrypt cost factor 10 provides ~200ms hash time, acceptable for < 2s login target.

### Permission Naming Convention

Format: `resource:action`
Examples:
- `sales:create`, `sales:void`, `sales:refund`
- `products:manage`, `products:view`
- `users:manage`, `users:view`
- `inventory:adjust`, `inventory:transfer`
- `reports:view`, `reports:export`
- `shifts:open`, `shifts:close`

### Supervisor Approval Workflow

1. Cashier attempts privileged action (e.g., void sale)
2. System checks `hasPermission('sales:void')` → false for cashier role
3. System displays `SupervisorApprovalDialog` with:
   - Action description: "Void Sale #SI-2026-00123 (₱5,000)"
   - Requestor: "Cashier: Juan Dela Cruz"
   - PIN input field for supervisor
4. Supervisor enters PIN
5. System validates PIN and checks supervisor has required permission
6. If approved: action executes, audit log records both user IDs
7. If denied: action cancelled, audit log records denial

### Session Management

**Auto-Lock**: After 5 minutes of inactivity (configurable)
- Timer resets on any user interaction (mouse, keyboard, barcode scan)
- On timeout: Set `user_sessions.is_locked = 1`, navigate to `/session-locked`
- Locked screen shows current user name, requires PIN to unlock
- Preserves in-progress carts (DRAFT sales remain in database)

**Session Expiry**: 12 hours maximum (configurable)
- `expires_at` set to `login_at + 12 hours`
- On app startup: Check if session expired, force re-login if expired

**Concurrent Sessions**: Allow multiple sessions per user (e.g., mobile + desktop)
- Track `device_id` to distinguish sessions
- Optional: Implement "force logout other sessions" feature

### Reusable Components

**PINInput Component**:
- Custom 4-digit input (4 separate input boxes or masked single input)
- Auto-focus, auto-advance between digits
- Numeric keypad support (mobile)
- Accessibility: screen reader friendly

**PermissionGuard Component**:
```vue
<PermissionGuard permission="sales:void">
  <Button @click="voidSale">Void Sale</Button>
</PermissionGuard>
```
Hides or disables child content if user lacks permission.

---

## Deployment Checklist

- [ ] Database migration 006 applied
- [ ] Default roles seeded (Owner, Manager, Supervisor, Cashier)
- [ ] Default permissions seeded (100+ permission entries)
- [ ] bcrypt cost factor tested on target hardware (< 2s login)
- [ ] Failed login lockout tested (5 attempts → 15 min lock)
- [ ] Supervisor approval workflow tested with dual-user audit trail
- [ ] Auto-lock tested (5 min inactivity → session lock)
- [ ] Session expiry tested (12 hour max session)
- [ ] Route guards tested (protected routes require auth/permission)
- [ ] Audit logging verified (all auth events logged)

---

## References

- **Spec**: [spec.md](./spec.md) - Feature requirements and user stories
- **Constitution**: `.specify/memory/constitution.md` - Core principles
- **Architecture**: `.docs/02-architecture.md` - Security module
- **Security**: `.docs/08-security-and-audit.md` - Authentication, encryption, audit requirements
- **Data Model**: `.docs/03-data-model.md` - Users, roles, permissions tables