# Deployment and Operations

## 1. Desktop (Electron) distribution

### 1.1 Packaging
- Use a packaging tool (e.g., electron-builder)
- Produce installers:
  - Windows: NSIS/MSI
  - macOS: DMG + notarization
  - Linux: AppImage/deb

### 1.2 Auto updates (optional)
- Provide an update server
- Ensure updates do not break DB migrations
- Always back up DB before applying major migrations

### 1.3 Code signing
- Strongly recommended to reduce AV false positives and improve trust

---

## 2. Mobile (Capacitor) distribution

- Android: Play Store or private distribution
- iOS: App Store or enterprise distribution
- Use staged rollouts
- Ensure DB migrations tested on real devices

---

## 3. Data storage locations

- Desktop: app data folder (per OS)
- Mobile: app sandbox

Never store DB inside the app bundle.

---

## 4. Backup and restore

### 4.1 Backup design
- Backup includes:
  - SQLite DB
  - attachments folder (if any)
  - config snapshot
- Offer:
  - manual export to USB
  - scheduled backups (desktop)

### 4.2 Restore design
- Restore must:
  - verify integrity
  - check schema version
  - migrate if needed (or reject if incompatible)
- Always require admin permission.

---

## 5. Support tooling

- Diagnostics bundle export:
  - logs
  - printer errors
  - DB schema version
  - audit ledger integrity report

---

## 6. Monitoring (optional / opt-in)

- Crash reporting (Sentry-like)
- Usage analytics (privacy-first)
- Never collect:
  - full customer personal data
  - payment sensitive data

---

## 7. Operational runbooks (store level)

- Daily:
  - open shift
  - backup at end of day
  - generate Z-reading summary
- Weekly:
  - verify backups by test restore
- Monthly:
  - generate monthly reports and exports

