# Testing and Quality

## 1. Testing strategy

### 1.1 Unit tests
- Domain logic:
  - pricing rules
  - tax calculations
  - discount approvals
  - invoice generation
- Use Vitest.

### 1.2 Integration tests
- Use-cases + SQLite repositories:
  - finalize sale writes correct rows
  - rollback behavior on failures
  - inventory movements update balances

### 1.3 End-to-end tests (desktop/web)
- Use Playwright:
  - scan flow
  - payment modal
  - print success/failure paths
  - shift open/close

### 1.4 Manual test scripts
- For hardware:
  - printer
  - cash drawer
  - scanner
  - offline mode (disable network)

---

## 2. Fiscal / compliance test cases (critical)

### Invoice generation
- Invoice contains required fields
- Invoice number increments and never repeats
- Reprint does not change invoice content
- Void/refund creates correct audit entries

### Audit ledger integrity
- Hash chain verifies across 10,000 events
- Tampering detection triggers warning

### “Offline all day”
- Run a full day of sales with no internet:
  - shift open
  - 200 sales
  - refunds
  - end-of-day
  - backup export

---

## 3. Performance testing

- Populate DB with:
  - 20k products
  - 200k sales lines
- Measure:
  - product search latency
  - scan add latency
  - report generation time

---

## 4. Quality gates

- TypeScript strict mode
- Lint + format in CI
- DB migrations must have:
  - forward migration
  - rollback policy (or explicit “no rollback”)
- Release build must:
  - pass e2e suite
  - run audit ledger verification test

