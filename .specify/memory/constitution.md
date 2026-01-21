<!--
Sync Impact Report
Version change: 1.0.0 → 1.1.0
Modified principles: None
Added sections: Documentation Source constraint in Constraints & Standards
Removed sections: None
Templates requiring updates:
- .specify/templates/plan-template.md ✅ updated
- .specify/templates/spec-template.md ✅ updated
- .specify/templates/tasks-template.md ✅ updated
- .claude/commands/*.md ⚠ should reference .docs directory
Follow-up TODOs:
- TODO(RATIFICATION_DATE): original adoption date unknown
- Verify all .claude/commands/*.md files reference .docs directory appropriately
-->

# ZoomIn POS App Constitution

## Core Principles

### I. Offline-First

Store must operate for days without internet. All core flows, including sales, inventory, and compliance, MUST function offline.
Rationale: Ensures business continuity and compliance in unreliable network environments.

### II. Data Integrity & Auditability

Financial records are append-only and tamper-evident. Immutable invoices, audit logs, and hash chains are required for compliance.
Rationale: Protects against tampering and supports regulatory audits.

### III. Compliance-Oriented (NON-NEGOTIABLE)

Receipt/invoice generation MUST be deterministic and auditable. All BIR requirements (see compliance checklist) are mandatory.
Rationale: Legal and fiscal compliance is required for operation in the Philippines.

### IV. Test-Driven Development

Features MUST be covered by tests before implementation. Definition of Done includes test coverage and user approval.
Rationale: Prevents regressions and ensures reliability.

### V. Extensibility & Modularity

Integrations (payments, e-commerce, accounting, loyalty) MUST be implemented as plugins. Modules are bounded contexts (see architecture).
Rationale: Enables future growth and maintainability.

## Constraints & Standards

- Security: Role-based access control, encryption of sensitive data, proper key management.
- Performance: Fast cashier UX, optimized for keyboard and barcode scanning.
- Technology: Vue 3, Vite, SQLite, Electron/Capacitor.
- Compliance: BIR rules, audit logging, export/backup, permission model.
- Documentation Source: All commands, workflows, and implementations MUST reference `.docs` directory as the authoritative source for architecture, compliance, data models, and implementation guidance.

## Development Workflow

- Code review is required for all changes.
- All features MUST pass Definition of Done (DoD): UI, domain logic, persistence, audit, tests, offline, permissions, export/backup.
- Testing gates: All features MUST pass tests before merge.
- Deployment approval is required for compliance features.

## Governance

- This constitution supersedes all other practices.
- Amendments require documentation, approval, and a migration plan.
- All PRs/reviews MUST verify compliance with principles.
- Versioning follows MAJOR.MINOR.PATCH (semantic versioning).
- Compliance review is required at each release.
- All commands in `.claude/commands/` MUST reference documentation in `.docs` directory for context and implementation guidance.
- For runtime development guidance, refer to `.docs/06-bir-compliance-ph.md` and `.docs/12-testing-and-quality.md`.

**Version**: 1.1.0 | **Ratified**: TODO(RATIFICATION_DATE): original adoption date unknown | **Last Amended**: 2026-01-20
