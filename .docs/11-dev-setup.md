# Developer Setup & Build Guide

This chapter is a practical guide to bootstrap the repo and build:
- Electron desktop app
- Capacitor mobile app
- Shared core packages

> Notes:
> - Use TypeScript everywhere.
> - Keep platform-specific code behind interfaces.

---

## 1. Prerequisites

- Node.js LTS
- pnpm (recommended)
- Git
- For Electron builds:
  - Windows: Visual Studio Build Tools if required
  - macOS: Xcode for signing/notarization
- For mobile:
  - Android Studio + SDK
  - Xcode (iOS)

---

## 2. Create monorepo

### 2.1 Initialize
- Create repo root
- Initialize pnpm workspace

Example `pnpm-workspace.yaml`:
```yaml
packages:
  - "apps/*"
  - "packages/*"
  - "docs"
```

---

## 3. Create shared packages

### 3.1 packages/core
Contains:
- domain models
- use cases
- interfaces (repositories, printers, etc.)
- validation

### 3.2 packages/db
Contains:
- SQLite migrations
- repository implementations
- DB connection abstractions per platform

### 3.3 packages/ui
Contains:
- shared components
- design tokens

### 3.4 packages/fiscal-ph
Contains:
- invoice generator
- numbering/series rules
- fiscal exports (journal/Z-reading)
- receipt/invoice templates

---

## 4. Desktop app (Electron)

### 4.1 Create Vue app
- Use Vite + Vue + TS for the renderer.

### 4.2 Add Electron main process
Key files:
- `apps/desktop/electron/main.ts`
- `apps/desktop/electron/preload.ts`

Security defaults:
- `contextIsolation: true`
- `nodeIntegration: false`

### 4.3 IPC bridge
Expose a limited API:
- printing
- open cash drawer
- file system export (backups)
- device info for licensing

Example surface:
- `window.posApi.printInvoice(invoiceId)`
- `window.posApi.exportBackup(path)`

---

## 5. Mobile app (Capacitor)

### 5.1 Create Vue app shell
- You can share the same Vue UI build output used by Electron.

### 5.2 Add Capacitor
High level steps:
- initialize Capacitor in `apps/mobile`
- configure `capacitor.config.ts`
- add platforms:
  - Android
  - iOS

### 5.3 SQLite on mobile
Use a Capacitor SQLite plugin and implement the same repository interfaces as desktop.

---

## 6. Shared build outputs (recommended)

Approach:
- `packages/ui` builds shared components
- `apps/desktop` and `apps/mobile` import from shared packages
- Vite build targets produce:
  - `dist/` for Electron renderer
  - `dist/` for Capacitor web assets

---

## 7. Local dev commands (example)

- Run desktop:
  - `pnpm -C apps/desktop dev`
- Run mobile web:
  - `pnpm -C apps/mobile dev`
- Build packages:
  - `pnpm -r build`
- Run tests:
  - `pnpm -r test`

---

## 8. Environment config

Use `.env` files per app:
- `VITE_APP_NAME`
- `VITE_SYNC_BASE_URL` (phase 2)
- `VITE_FEATURE_FLAGS` (dev)

Never commit secrets.

---

## 9. Implementation checklist (first week)

- [ ] Monorepo boots
- [ ] Shared core package compiles
- [ ] Desktop app launches
- [ ] Local SQLite created and migrations run
- [ ] Register screen shows products from DB
- [ ] Dummy “print test” works
- [ ] Mobile app launches (even without DB integration yet)

