# Offline‑First Retail POS (Vue + Electron + Capacitor) — Project Docs

These docs are a **build guide + product specification** for a modern, offline‑first retail Point‑of‑Sale (POS) application built with:

- **Vue 3** (Composition API + TypeScript)
- **Electron** (desktop: Windows/macOS/Linux)
- **Capacitor** (mobile: Android/iOS)
- **SQLite** local database (offline‑first)
- Optional **cloud sync** (phase 2)

The documentation is written so you can implement it “with AI” (and/or with a team) with minimal ambiguity: it includes **UI/UX specs, workflows, database schema, architecture, security, sync design, and Philippines BIR compliance guidance**.

> ⚠️ **Important (BIR / legal):** These docs are **engineering guidance**, not legal advice. BIR compliance typically requires **process steps** (e.g., accreditation/registration/PTU/ATP/ATG) and often depends on taxpayer type and current BIR issuances. Use the compliance chapter as a build target, and validate details with your tax counsel and the BIR/RDO before production deployment.

---

## How to use these docs

1. Start with **Product Vision** → **Requirements** → **Architecture**.
2. Use **UI/UX** + **Workflows** to build screens and flows.
3. Implement **Data Model** and **Core Domain Modules**.
4. Implement **Printing + Fiscal module** (BIR) early (it affects data integrity).
5. Add **Sync** later without rewriting the app (offline‑first from day 1).

---

## Documentation map

- **00-product-vision.md** — target users, differentiators, plan & licensing model
- **01-requirements.md** — functional + non-functional requirements (MVP → v1 → v2)
- **02-architecture.md** — monorepo, modules, offline‑first architecture, plugin strategy
- **03-data-model.md** — SQLite schema + ERD + constraints + migrations
- **04-ui-ux.md** — POS UI layout, keyboard flows, mobile adaptations, accessibility
- **05-workflows.md** — sale/return/exchange, shift management, inventory, approvals
- **06-bir-compliance-ph.md** — BIR-ready fiscal design + printing requirements + auditability
- **07-sync-and-api.md** — future cloud sync, conflict resolution, APIs, device identity
- **08-security-and-audit.md** — roles, permissions, encryption, tamper evidence, audit logs
- **09-printing-and-peripherals.md** — ESC/POS, PDF, barcode scanners, cash drawer, etc.
- **10-licensing-and-plans.md** — base vs one-time vs monthly vs yearly plans (offline-safe)
- **11-dev-setup.md** — tooling, repo bootstrap, build commands
- **12-testing-and-quality.md** — unit/integration/e2e, fiscal test cases, performance
- **13-deployment-and-ops.md** — installers, updates, backups, telemetry (opt-in)
- **14-roadmap.md** — suggested phasing and backlog

---

## Guiding principles

- **Offline first:** A store can operate for days with no internet.
- **Fast cashier UX:** Designed for keyboard + barcode scanning.
- **Data integrity:** Financial records are append-only and tamper-evident.
- **Compliance-oriented:** Receipt/invoice generation is deterministic and auditable.
- **Extensible:** Integrations (payments, e-commerce, accounting, loyalty) are plugins.

---

## Repository structure (recommended)

See `02-architecture.md` for details, but the proposed structure is:

```
repo/
  apps/
    desktop/        # Electron app
    mobile/         # Capacitor app
    web-admin/      # optional admin portal
  packages/
    core/           # business rules, use-cases, domain models
    db/             # schema, migrations, repositories
    ui/             # shared components + design system
    fiscal-ph/      # PH BIR fiscal layer (printing, sequences, journals)
    sync/           # optional sync client
    integrations/   # printer, scanner, payments, etc.
  docs/             # (these docs)
```

---

## What “advanced” means in this POS

This spec intentionally goes beyond typical POS apps by adding:

- **Event/audit ledger** for every financial action (sale, void, refund, cash in/out)
- **Tamper-evident hashing chain** for fiscal logs
- **Offline licensing** with grace periods and device binding
- **Sync-ready change tracking** without requiring always-online architecture
- **Keyboard-first** cashier UX (rapid scanning, minimal mouse use)
- **Approval workflows** (discount overrides, void permissions, returns policy)
- **Resilient inventory** (stock movements, transfers, adjustments, shrinkage reasons)

---

## Start here

1) Read **00-product-vision.md**  
2) Then **01-requirements.md**  
3) Then implement the skeleton from **11-dev-setup.md** and **02-architecture.md**.

