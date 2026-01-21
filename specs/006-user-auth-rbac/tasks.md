# Tasks: User Authentication & Authorization

**Input**: Design documents from `/specs/006-user-auth-rbac/`
**Prerequisites**: plan.md (required), spec.md (required for user stories)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create authentication module directory structure at `src/use-cases/auth/`, `src/components/auth/`, `src/composables/`, `src/stores/`, `src/db/repositories/`
- [ ] T002 Install bcrypt.js dependency via `npm install bcrypt @types/bcrypt`
- [ ] T003 [P] Configure ESLint rules for authentication patterns in `.eslintrc.cjs`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Create authentication database schema migration at `src/db/schema/migrations/006_add_auth_tables.sql` with users, roles, permissions, role_permissions, user_sessions tables
- [ ] T005 [P] Create TypeScript interfaces for User, Role, Permission, Session in `src/types/auth.ts`
- [ ] T006 [P] Create permission constants enum in `src/types/permissions.ts` (sales:void, products:manage, users:manage, etc.)
- [ ] T007 Create UserRepository in `src/db/repositories/UserRepository.ts` with CRUD operations
- [ ] T008 [P] Create RoleRepository in `src/db/repositories/RoleRepository.ts` with permission queries
- [ ] T009 [P] Create SessionRepository in `src/db/repositories/SessionRepository.ts` with session management
- [ ] T010 Create bcrypt PIN hashing utility in `src/utils/pinHasher.ts` with hash() and verify() functions (cost factor 10)
- [ ] T011 [P] Create permission checker utility in `src/utils/permissionChecker.ts` with hasPermission() and hasAllPermissions()
- [ ] T012 Seed default roles in database: Owner, Manager, Supervisor, Cashier with permission assignments
- [ ] T013 Seed default permissions in database: sales:*, products:*, users:*, inventory:*, reports:*, shifts:*

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Fast PIN-Based Login (Priority: P1) 🎯 MVP

**Goal**: Enable cashiers to authenticate using 4-digit PIN in < 2 seconds for immediate system access

**Independent Test**: Create test user with PIN, log in, verify session establishment and Sales Register access

### Implementation for User Story 1

- [ ] T014 [P] [US1] Create LoginUser use-case in `src/use-cases/auth/LoginUser.ts` with PIN verification and session creation
- [ ] T015 [P] [US1] Create LogoutUser use-case in `src/use-cases/auth/LogoutUser.ts` with session termination
- [ ] T016 [US1] Create useAuth composable in `src/composables/useAuth.ts` with login(), logout(), currentUser, isAuthenticated
- [ ] T017 [US1] Create authStore in `src/stores/authStore.ts` with Pinia state for current user and session
- [ ] T018 [P] [US1] Create PINInput component in `src/components/auth/PINInput.vue` with 4-digit masked input
- [ ] T019 [P] [US1] Create LoginForm component in `src/components/auth/LoginForm.vue` with PIN input and submit
- [ ] T020 [US1] Create LoginView in `src/views/auth/LoginView.vue` integrating LoginForm with authentication logic
- [ ] T021 [US1] Add authentication route guard in `src/router/guards/authGuard.ts` to protect Sales Register routes
- [ ] T022 [US1] Implement failed login attempt counter and account lockout logic in LoginUser use-case (5 attempts → 15 min lock)
- [ ] T023 [P] [US1] Create SessionLockScreen component in `src/components/auth/SessionLockScreen.vue` for auto-lock after inactivity
- [ ] T024 [US1] Implement auto-lock timer (5 min inactivity) in useSession composable at `src/composables/useSession.ts`
- [ ] T025 [US1] Create audit ledger entries for LOGIN, LOGOUT, FAILED_LOGIN events in LoginUser and LogoutUser use-cases

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Permission-Based Access Control (Priority: P2)

**Goal**: Enforce role-based permissions on UI and API to prevent unauthorized actions with supervisor approval workflow

**Independent Test**: Create Cashier and Supervisor roles, log in with each, verify menu visibility and supervisor approval for restricted actions

### Implementation for User Story 2

- [ ] T026 [P] [US2] Create ValidatePermission use-case in `src/use-cases/auth/ValidatePermission.ts` checking user role permissions
- [ ] T027 [P] [US2] Create RequestSupervisorApproval use-case in `src/use-cases/auth/RequestSupervisorApproval.ts` with PIN validation
- [ ] T028 [US2] Create usePermissions composable in `src/composables/usePermissions.ts` with hasPermission(), requireSupervisorApproval()
- [ ] T029 [P] [US2] Create PermissionGuard component in `src/components/auth/PermissionGuard.vue` to hide/disable UI elements
- [ ] T030 [P] [US2] Create SupervisorApprovalDialog component in `src/components/auth/SupervisorApprovalDialog.vue` with PIN input and context display
- [ ] T031 [US2] Add permission route guard in `src/router/guards/permissionGuard.ts` for routes requiring specific permissions
- [ ] T032 [US2] Implement dual-user audit logging (requestor + approver) in RequestSupervisorApproval use-case
- [ ] T033 [P] [US2] Add per-route permission metadata in `src/router/index.ts` (meta: { requiresPermission: 'users:manage' })
- [ ] T034 [US2] Integrate PermissionGuard in Sales Register for void sale button (requires sales:void)
- [ ] T035 [US2] Implement permission-based menu filtering in main navigation component

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - User and Role Management (Priority: P3)

**Goal**: Enable managers to create users, assign roles, reset PINs for operational staff management

**Independent Test**: Log in as manager, create new user with role, log in as new user, verify permissions

### Implementation for User Story 3

- [ ] T036 [P] [US3] Create CreateUser use-case in `src/use-cases/auth/CreateUser.ts` with PIN hashing and role assignment
- [ ] T037 [P] [US3] Create DeactivateUser use-case in `src/use-cases/auth/DeactivateUser.ts` with soft-delete
- [ ] T038 [P] [US3] Create ResetUserPIN use-case in `src/use-cases/auth/ResetUserPIN.ts` with temporary PIN flag
- [ ] T039 [P] [US3] Create ChangeUserRole use-case in `src/use-cases/auth/ChangeUserRole.ts` with immediate effect
- [ ] T040 [US3] Create useUserManager composable in `src/composables/useUserManager.ts` with user/role CRUD operations
- [ ] T041 [US3] Create userManagementStore in `src/stores/userManagementStore.ts` with users and roles state
- [ ] T042 [P] [US3] Create UserTable component in `src/components/user-management/UserTable.vue` using DataTable component
- [ ] T043 [P] [US3] Create UserForm component in `src/components/user-management/UserForm.vue` for create/edit user
- [ ] T044 [P] [US3] Create RoleForm component in `src/components/user-management/RoleForm.vue` for role management
- [ ] T045 [P] [US3] Create PermissionSelector component in `src/components/user-management/PermissionSelector.vue` with multi-select checkboxes
- [ ] T046 [US3] Create UsersView in `src/views/user-management/UsersView.vue` with user table and create/edit dialogs
- [ ] T047 [P] [US3] Create RolesView in `src/views/user-management/RolesView.vue` for role management
- [ ] T048 [US3] Create FirstLoginPINChange component in `src/components/auth/FirstLoginPINChange.vue` for temporary PIN change on first login
- [ ] T049 [US3] Implement PIN change workflow in LoginUser use-case checking must_change_pin flag
- [ ] T050 [US3] Add audit logging for USER_CREATED, USER_DEACTIVATED, ROLE_CHANGED, PIN_RESET events

**Checkpoint**: All user stories should now be independently functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T051 [P] Add error handling and user-friendly error messages in authentication components
- [ ] T052 [P] Add loading states and spinners in login form and user management screens
- [ ] T053 Create session token generator utility in `src/utils/sessionToken.ts` with UUID generation
- [ ] T054 [P] Add accessibility attributes (aria-labels, keyboard navigation) to authentication components
- [ ] T055 [P] Create user avatar component in `src/components/shared/AvatarIcon.vue` with initials
- [ ] T056 [P] Add status badge component in `src/components/shared/StatusBadge.vue` for active/inactive users
- [ ] T057 Implement concurrent session handling (allow multiple logins, track by device_id)
- [ ] T058 Add session persistence to localStorage for "remember me" functionality
- [ ] T059 [P] Create UserActivityLog component in `src/components/user-management/UserActivityLog.vue` showing login history
- [ ] T060 Performance optimization: cache user permissions in authStore for fast permission checks

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-5)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3)
- **Polish (Phase 6)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - Integrates with US1 authentication but independently testable
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - Uses US1 authentication and US2 permissions but independently testable

### Within Each User Story

- Models/interfaces before composables
- Composables before components
- Components before views
- Use-cases can run in parallel with composables (different concerns)
- Core implementation before integration

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows)
- All tasks within a user story marked [P] can run in parallel

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- bcrypt cost factor 10 for ~200ms hash time (< 2s login target)
