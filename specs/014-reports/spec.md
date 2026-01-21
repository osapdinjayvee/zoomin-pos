# Feature Specification: Reports

**Feature Branch**: `014-reports`
**Created**: 2026-01-21
**Status**: Draft
**Input**: Reports: Daily sales reports, Z-reading, cashier performance, tender summaries, inventory valuation, top products, and export capabilities

## User Scenarios & Testing *(mandatory)*

**Scope Note**: This feature provides **historical analysis and export-focused reports** for compliance, accounting, and business intelligence. For **real-time operational KPIs** and today's metrics, see Feature 015 (Dashboard).

- **Reports (this feature)**: Z-readings, eSales Journal, historical sales reports, cashier performance analysis, inventory valuation, compliance exports
- **Dashboard (Feature 015)**: Today's sales summary, current shift status, low stock alerts, real-time metrics

### User Story 1 - Daily Sales Report (Priority: P1)

A store manager arrives in the morning and wants to review yesterday's performance. They open the Reports module, select "Daily Sales Report", choose date "2026-01-20", and click "Generate". The system displays a summary showing: Gross Sales: ₱125,450; Returns: -₱3,200; Net Sales: ₱122,250; VAT: ₱13,122; Discounts: ₱8,500; Senior/PWD Discounts: ₱2,100; Transaction Count: 87. The manager clicks "Export CSV" to save the report for their records.

**Why this priority**: Daily sales reporting is the most fundamental business intelligence need - managers need to track daily revenue and performance. This is P1 because it provides essential operational visibility.

**Independent Test**: Can be fully tested by creating sales transactions for a specific day and verifying that the daily sales report accurately aggregates gross sales, returns, net sales, tax, discounts, and transaction count. Delivers immediate business intelligence.

**Acceptance Scenarios**:

1. **Given** sales exist for 2026-01-20 (10 transactions totaling ₱50,000), **When** manager generates Daily Sales Report for that date, **Then** the system displays: gross_sales=₱50,000, transaction_count=10, calculated from sales table WHERE date='2026-01-20'
2. **Given** a day has 5 sales (₱40,000) and 1 return (-₱3,000), **When** report is generated, **Then** it shows: gross_sales=₱40,000, returns=-₱3,000, net_sales=₱37,000
3. **Given** sales include ₱5,000 in discounts (₱3,000 regular, ₱2,000 senior), **When** report displays, **Then** it breaks down: total_discounts=₱5,000, senior_pwd_discounts=₱2,000, other_discounts=₱3,000
4. **Given** sales have VAT (12% tax), **When** report calculates, **Then** it shows: subtotal_before_tax, vat_amount (12% of taxable sales), total_with_tax
5. **Given** manager selects date range "2026-01-15 to 2026-01-20", **When** report generates, **Then** it aggregates all sales within that range and displays daily breakdown plus total summary

---

### User Story 2 - Z-Reading End-of-Day Report (Priority: P2)

At the end of the business day, the shift supervisor clicks "Generate Z-Reading" for 2026-01-20. The system creates a tamper-proof snapshot showing: Opening Balance: ₱5,000; Total Sales: ₱125,450; Cash In: ₱125,450; Cash Out (expenses): ₱1,500; Expected Cash: ₱128,950; Actual Cash (counted): ₱128,900; Variance: -₱50. The Z-reading is saved to the `z_readings` table with a hash for audit integrity, and the supervisor can export it as CSV for BIR compliance records.

**Why this priority**: Z-reading is mandated by Philippine BIR for fiscal compliance and provides end-of-day reconciliation. Priority P2 because it's legally required but builds on basic sales reporting (P1).

**Independent Test**: Can be tested by processing sales throughout a day, generating Z-reading, and verifying that it captures opening balance, total sales, cash movements, and creates an immutable record with hash. Delivers BIR compliance.

**Acceptance Scenarios**:

1. **Given** shift opened with ₱5,000 and processed ₱125,450 in sales, **When** Z-reading is generated, **Then** the system creates a z_readings record with: date, opening_balance=₱5,000, total_sales=₱125,450, expected_cash=₱130,450, calculated_hash
2. **Given** cash out events exist (₱1,500 in expenses), **When** Z-reading calculates, **Then** expected_cash = opening_balance + total_sales - cash_out = ₱128,950
3. **Given** supervisor enters actual_cash=₱128,900 (after physical count), **When** Z-reading is saved, **Then** it calculates variance = actual_cash - expected_cash = -₱50 (short)
4. **Given** a Z-reading exists for 2026-01-20, **When** supervisor attempts to generate another Z-reading for the same date, **Then** the system prevents duplicate and displays "Z-reading already exists for this date. View existing record?"
5. **Given** Z-reading is finalized, **When** saved, **Then** the system generates a SHA-256 hash of (date + opening_balance + total_sales + actual_cash) and stores it in z_readings.hash for tamper detection

---

### User Story 3 - Tender Summary Report (Priority: P3)

A manager wants to reconcile payment methods for the day. They run the "Tender Summary Report" for 2026-01-20. The system displays: Cash: ₱78,500 (62 transactions); Card: ₱32,000 (18 transactions); E-Wallet (GCash): ₱12,000 (5 transactions); Store Credit: ₱2,950 (2 transactions); Total: ₱125,450 (87 transactions). The manager compares the cash amount with the Z-reading expected cash to verify reconciliation.

**Why this priority**: Payment method breakdown enables accurate cash drawer reconciliation and identifies payment trends. Priority P3 because it supports financial reconciliation after basic sales reporting.

**Independent Test**: Can be tested by creating sales with different payment methods and verifying that the tender summary correctly aggregates amounts and counts by payment type. Delivers payment reconciliation capability.

**Acceptance Scenarios**:

1. **Given** sales paid with 3 payment methods (cash, card, e-wallet), **When** Tender Summary is generated, **Then** the system groups sale_payments by payment_method and sums amount for each type
2. **Given** 62 cash transactions totaling ₱78,500, **When** displayed in report, **Then** it shows: payment_method=CASH, total_amount=₱78,500, transaction_count=62, avg_transaction=₱1,266
3. **Given** a sale has split payment (₱500 cash + ₱500 card), **When** tender summary is generated, **Then** both payment methods are counted: cash gets +₱500, card gets +₱500, both get +1 transaction
4. **Given** returns with refunds exist (₱3,000 cash refund), **When** tender summary includes refunds, **Then** cash shows gross_received=₱78,500, refunds=-₱3,000, net_cash=₱75,500
5. **Given** manager exports the tender summary, **When** they click "Export CSV", **Then** the system generates a CSV with columns: payment_method, total_amount, transaction_count, avg_amount, percentage_of_total

---

### User Story 4 - Top Products Report (Priority: P4)

A store owner wants to identify best sellers to optimize inventory. They run "Top Products Report" for the past 7 days (2026-01-14 to 2026-01-20), sorted by revenue. The system displays: 1) Product "Pancit Canton" - 450 units sold, ₱22,500 revenue; 2) Product "Lucky Me Noodles" - 380 units, ₱19,000 revenue; 3) Product "Coke 1.5L" - 320 units, ₱16,000 revenue. The owner clicks "Sort by Quantity" to see volume leaders instead, and exports the top 20 products to CSV for purchasing decisions.

**Why this priority**: Top products analysis drives inventory planning and merchandising decisions. Priority P4 because it's a strategic report that can be deferred after operational reports (sales, Z-reading, tenders).

**Independent Test**: Can be tested by creating sales with various products and verifying that the top products report ranks correctly by revenue and quantity. Delivers merchandising intelligence.

**Acceptance Scenarios**:

1. **Given** sales exist for 7 days with various products, **When** Top Products Report is generated (sorted by revenue), **Then** the system queries sale_lines, groups by product_id, sums (quantity * price) AS revenue, and orders by revenue DESC
2. **Given** "Pancit Canton" sold 450 units at ₱50 each (₱22,500 revenue), **When** displayed in report, **Then** it shows: rank=1, product_name, sku, units_sold=450, total_revenue=₱22,500, avg_price=₱50
3. **Given** manager switches sort to "Quantity", **When** re-sorted, **Then** the system orders by units_sold DESC instead of revenue
4. **Given** manager filters by category "Beverages", **When** report regenerates, **Then** it includes only products WHERE category_id='beverages'
5. **Given** manager sets limit to "Top 20", **When** report displays, **Then** it shows only the top 20 products (LIMIT 20 in query)

---

### User Story 5 - Cashier Performance Report (Priority: P5)

A store manager wants to review cashier productivity for the month. They run "Cashier Performance Report" for January 2026. The system displays: Cashier "Juan Dela Cruz" - 320 transactions, ₱450,000 total sales, ₱1,406 avg transaction, 8.2 items/transaction, ₱12,500 discounts given (2.8% of sales), 2 voids. Cashier "Maria Santos" - 285 transactions, ₱380,000 sales, ₱1,333 avg transaction, 7.5 items/transaction, ₱8,100 discounts (2.1%), 5 voids. The manager identifies training needs based on discount usage and void frequency.

**Why this priority**: Cashier performance tracking enables workforce management and identifies training opportunities or fraud patterns. Priority P5 because it's an HR/analytics feature that can be added after core operational reports.

**Independent Test**: Can be tested by creating sales attributed to different cashiers and verifying that the performance report calculates transaction counts, revenue, averages, and discount usage correctly per cashier. Delivers workforce analytics.

**Acceptance Scenarios**:

1. **Given** sales exist for multiple cashiers in January 2026, **When** Cashier Performance Report is generated, **Then** the system groups sales by cashier_user_id and calculates: total_transactions (COUNT), total_sales (SUM), avg_transaction (AVG)
2. **Given** cashier "Juan" processed 320 transactions totaling ₱450,000, **When** displayed, **Then** it shows: cashier_name="Juan Dela Cruz", transaction_count=320, total_sales=₱450,000, avg_transaction=₱1,406
3. **Given** cashier gave ₱12,500 in discounts on ₱450,000 sales, **When** report calculates, **Then** it shows: total_discounts=₱12,500, discount_rate=2.8% (discounts/sales * 100)
4. **Given** cashier voided 2 transactions, **When** report includes void count, **Then** it queries audit_ledger WHERE event_type='SALE_VOID' AND user_id='juan_id' and displays void_count=2
5. **Given** manager exports cashier performance, **When** they click "Export CSV", **Then** the system generates CSV with: cashier_name, total_transactions, total_sales, avg_transaction, items_per_transaction, total_discounts, discount_rate, void_count

---

### User Story 6 - Inventory Valuation Report (Priority: P6)

A store accountant needs current inventory value for financial statements. They run "Inventory Valuation Report" which queries current stock_balances for all products. The system displays: Total SKUs: 450; Total Units: 12,850; Total Cost Value: ₱1,245,000; Total Retail Value: ₱1,892,500; Potential Margin: ₱647,500 (52%). The report breaks down by category: "Groceries" - ₱680,000 cost value, "Beverages" - ₱290,000, "Household" - ₱275,000. The accountant exports this to CSV for integration with accounting software.

**Why this priority**: Inventory valuation is essential for financial reporting and balance sheet preparation. Priority P6 because it's a periodic report that doesn't affect daily operations.

**Independent Test**: Can be tested by setting product costs and stock quantities, running the valuation report, and verifying that it correctly calculates total cost value, retail value, and margin. Delivers financial reporting capability.

**Acceptance Scenarios**:

1. **Given** inventory has 450 SKUs with known stock quantities and costs, **When** Inventory Valuation Report is generated, **Then** the system calculates: total_skus (COUNT DISTINCT product_id), total_units (SUM quantity_on_hand), total_cost_value (SUM quantity * cost)
2. **Given** a product has quantity=100, cost=₱50, retail_price=₱75, **When** included in valuation, **Then** it contributes: cost_value=₱5,000, retail_value=₱7,500, potential_margin=₱2,500
3. **Given** valuation is grouped by category, **When** displayed, **Then** it shows breakdown: category_name, sku_count, total_units, cost_value, retail_value, margin_pct
4. **Given** zero-stock items exist (quantity_on_hand=0), **When** report runs, **Then** they contribute ₱0 to valuation but are still counted in total_skus for completeness
5. **Given** valuation report is exported, **When** CSV is generated, **Then** it includes detail rows: sku, product_name, category, quantity_on_hand, unit_cost, total_cost_value, unit_price, total_retail_value

---

### Edge Cases

- **Empty Date Range**: What if no sales exist for the selected date? → Report displays "No data for selected period" with zero totals instead of error
- **Z-Reading for Today**: Can Z-reading be generated for the current day while sales are still happening? → System allows but warns "Day not yet closed - Z-reading is preliminary" (final Z-reading generated at day close)
- **Report Performance with Large Data**: How fast should reports run with 100,000 transactions? → Implement pagination/limits (default 1000 rows, use OFFSET for next page) and database indexes on frequently queried columns (sale_date, cashier_user_id, product_id)
- **Timezone Handling**: If a sale is created at 11:59 PM and finalized at 12:01 AM, which day does it belong to? → Use `created_at` date (when cart was started) for consistency, or allow configurable "business day cutoff" time
- **Deleted Products in Reports**: If a product is deleted but appears in historical sales, how is it shown in Top Products? → Display product name from sale_lines snapshot (not from products table), mark as "(Deleted)" if product_id no longer exists
- **Returns Impact on Reports**: Do returns decrease gross sales or show as separate line? → Display separately: gross_sales (positive), returns (negative), net_sales (gross - returns) for transparency
- **Multi-Store Reporting**: If store has multiple branches, can reports aggregate across stores? → MVP: reports scoped to single store_id; multi-store aggregation deferred to V1
- **Negative Inventory Valuation**: What if stock_balances shows negative quantities due to overselling? → Highlight as "Negative Stock Alert" section, treat as 0 for valuation calculation

## Requirements *(mandatory)*

### Functional Requirements

**Daily Sales Report**
- **FR-001**: System MUST generate Daily Sales Report for any date or date range showing: gross_sales, returns, net_sales, vat_amount, total_discounts, senior_pwd_discounts, transaction_count
- **FR-002**: System MUST allow date range selection with presets (Today, Yesterday, This Week, Last Week, This Month, Custom Range)
- **FR-003**: System MUST calculate net_sales = gross_sales - returns - discounts for accuracy
- **FR-004**: System MUST break down discounts by type (LINE_ITEM, CART, SENIOR, PWD, PROMO, LOYALTY)
- **FR-005**: System MUST display payment method breakdown within Daily Sales Report (optional detailed view)

**Z-Reading**
- **FR-006**: System MUST generate Z-Reading end-of-day report capturing: date, opening_balance, total_sales, cash_in, cash_out, expected_cash, actual_cash, variance
- **FR-007**: System MUST create immutable z_readings record with calculated hash (SHA-256 of key fields) for tamper detection
- **FR-008**: System MUST prevent duplicate Z-readings for the same date (UNIQUE constraint on date per store)
- **FR-009**: System MUST allow viewing historical Z-readings but prevent editing finalized records
- **FR-010**: System MUST export Z-reading to CSV format compatible with BIR eSales Journal requirements

**Tender Summary**
- **FR-011**: System MUST generate Tender Summary showing total amount and transaction count per payment method (CASH, CARD, E_WALLET, STORE_CREDIT, etc.)
- **FR-012**: System MUST calculate percentage of total sales per payment method
- **FR-013**: System MUST separate gross received vs refunds per payment method (e.g., cash_received vs cash_refunded)
- **FR-014**: System MUST support filtering by date range and cashier

**Top Products Report**
- **FR-015**: System MUST generate Top Products Report showing: product_name, sku, units_sold, total_revenue, avg_price
- **FR-016**: System MUST allow sorting by: total_revenue (default), units_sold, or avg_price
- **FR-017**: System MUST support filtering by category, brand, or date range
- **FR-018**: System MUST support limit parameter (e.g., Top 10, Top 20, Top 50)
- **FR-019**: System MUST include products from sale_lines even if product is deleted (use snapshot data)

**Cashier Performance Report**
- **FR-020**: System MUST generate Cashier Performance Report showing per cashier: transaction_count, total_sales, avg_transaction, items_per_transaction, total_discounts, discount_rate, void_count
- **FR-021**: System MUST calculate void_count from audit_ledger WHERE event_type='SALE_VOID'
- **FR-022**: System MUST support filtering by date range and cashier
- **FR-023**: System MUST rank cashiers by total_sales or transaction_count (sortable)

**Inventory Valuation Report**
- **FR-024**: System MUST generate Inventory Valuation Report showing: total_skus, total_units, total_cost_value, total_retail_value, potential_margin
- **FR-025**: System MUST calculate cost_value = SUM(quantity_on_hand * cost) and retail_value = SUM(quantity_on_hand * price)
- **FR-026**: System MUST support grouping by category or brand
- **FR-027**: System MUST highlight negative stock quantities as "Stock Alert" section

**Export Capabilities**
- **FR-028**: System MUST support export to CSV for all reports
- **FR-029**: System MUST generate CSV with proper headers, UTF-8 encoding, and comma delimiters
- **FR-030**: System MUST include timestamp and date range in exported filename (e.g., daily_sales_2026-01-20_exported_at_2026-01-21T09-30.csv)
- **FR-031**: System MUST support export to PDF (deferred to Phase 2)
- **FR-032**: System MUST support export to JSON for API integration (deferred to Phase 2)

**Performance & UX**
- **FR-033**: System MUST generate reports in < 3 seconds for date ranges up to 30 days and < 1000 transactions
- **FR-034**: System MUST implement pagination for large result sets (default 100 rows per page)
- **FR-035**: System MUST display loading indicator while report is generating
- **FR-036**: System MUST cache report results for 5 minutes to avoid redundant queries (invalidate on new sales)

### Key Entities

- **Z Reading**: End-of-day summary. Attributes: z_reading_id, store_id, date, opening_balance, total_sales, cash_in, cash_out, expected_cash, actual_cash, variance, hash, created_at, created_by_user_id
- **Report Cache**: (optional) Cached report results. Attributes: cache_key (hash of report type + params + date range), result_json, generated_at, expires_at
- **Fiscal Journal Entry**: (extends Feature #1) Export record for BIR. Attributes: entry_id, z_reading_id, export_date, export_format (CSV/JSON), file_path, hash

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Daily Sales Report generates in < 2 seconds for date ranges up to 7 days
- **SC-002**: 100% of Z-readings have calculated hash stored for tamper detection (verified via z_readings.hash IS NOT NULL)
- **SC-003**: Tender Summary accurately reconciles with Daily Sales total (tender summary total = daily sales total for 100% of reports)
- **SC-004**: Top Products Report ranks correctly by revenue and quantity for 100% of test scenarios
- **SC-005**: Cashier Performance Report calculates discount rates and averages accurately (verified via manual calculation for sample data)
- **SC-006**: Inventory Valuation Report matches manual stock count value (< 1% variance for sample products)
- **SC-007**: CSV exports open correctly in Excel and LibreOffice without encoding issues (UTF-8 BOM for compatibility)
- **SC-008**: Zero duplicate Z-readings per date (enforced by UNIQUE constraint on date + store_id)
- **SC-009**: Reports load within 3 seconds for 95% of queries spanning 30 days
- **SC-010**: Export filenames include date range and timestamp for 100% of exports (enables easy file management)

## Out of Scope *(defer to future iterations)*

- **Multi-Store Aggregation**: Reports combining data from multiple branches (single store only in MVP)
- **Real-Time Dashboards**: Live updating reports with websockets (static reports only)
- **Custom Report Builder**: User-defined report templates with drag-and-drop fields
- **Advanced Analytics**: Cohort analysis, customer lifetime value, basket analysis
- **Scheduled Reports**: Automatic report generation and email delivery
- **PDF Export**: Formatted PDF reports with charts (CSV export only in MVP)
- **Charts and Visualizations**: Graphs, pie charts, trend lines (table/CSV data only)
- **Margin and Profit Analysis**: Detailed cost vs revenue breakdowns (basic inventory valuation only)
- **Shrinkage Reporting**: Variance between expected and actual inventory
- **Promotion Effectiveness**: ROI analysis for discounts and promotional campaigns
- **Mobile-Optimized Reports**: Responsive report UI for mobile devices (desktop-first)
- **API for Reports**: External systems pulling report data via REST API

## Dependencies

This feature depends on:
- **Sales Register (Feature #4)**: Sales data is the source for all sales-related reports
- **Shift Management (Feature #7)**: Opening balance and cash movements feed into Z-reading
- **Payment Processing (Feature #5)**: Payment methods data for tender summary
- **Product Catalog (Feature #3)**: Product names, categories, costs for Top Products and Inventory Valuation
- **Inventory Management (Feature #8)**: Stock balances for Inventory Valuation Report
- **User Authentication (Feature #6)**: Cashier attribution for Cashier Performance Report
- **Discount Management (Feature #12)**: Discount breakdown for Daily Sales and Cashier Performance
- **BIR Compliance (Feature #1)**: Z-reading format must comply with BIR eSales Journal requirements

## Assumptions

1. **Single Store Reporting**: All reports scoped to single store_id; multi-store aggregation out of scope
2. **Offline Report Generation**: Reports run locally against SQLite database; no cloud analytics in MVP
3. **CSV Export Primary**: CSV is the primary export format; PDF deferred to Phase 2
4. **Date Range Limits**: Reports optimized for date ranges up to 90 days; longer ranges may require pagination or export
5. **Report Caching Optional**: Caching is optional optimization; fresh query is acceptable for MVP
6. **Manual Z-Reading Trigger**: Z-reading is manually triggered by supervisor; automatic daily generation deferred
7. **No Scheduled Reports**: Reports are run on-demand by users; automatic scheduling out of scope
8. **Sale Date = Created Date**: Sales are attributed to the date they were created (cart started), not finalized
9. **Historical Data Immutability**: Reports rely on snapshot data in sale_lines for products/prices; current product table may differ
10. **Timezone = Local**: All dates interpreted as local store timezone (no UTC conversion in MVP)

## Compliance Notes

### BIR Requirements (Z-Reading and Journals)

- Z-reading format must be exportable in CSV format compatible with BIR eSales Journal requirements
- Z-reading must capture: date, opening balance, total sales, total tax, discounts, net sales, transaction count
- Z-reading records must be immutable and tamper-evident (hash-based integrity check)
- Monthly machine reports may be required for BIR-accredited POS systems (export capability must exist)

### Audit Requirements (from `.docs/08-security-and-audit.md`)

- Z-reading hash must use SHA-256 of key fields (date + opening + sales + actual_cash) for tamper detection
- Any attempt to modify z_readings table must be prevented at application layer (read-only after creation)
- Audit ledger integrity report should verify hash chain continuity for all Z-readings
- Export files (CSV/JSON) should include timestamp and hash for non-repudiation

## Clarifications

### Session 2026-01-21

**Q1: For date range reports (e.g., Sales Summary), should the date filter use sale created_at or completed_at timestamp, and should it include or exclude the end date?**
→ A: Use completed_at timestamp (when payment finalized) for all sales reports. Date range is INCLUSIVE of both start and end dates. SQL filter: `WHERE DATE(completed_at) >= start_date AND DATE(completed_at) <= end_date`. Example: "2026-01-15 to 2026-01-20" includes all sales finalized on Jan 20 up to 23:59:59 local time. DRAFT/HELD sales excluded (only PAID status). Returns (negative amounts) included in calculations but may be subtracted from gross sales to show net sales.

**Q2: When calculating Z-reading hash for tamper detection, which specific fields should be included in the hash input, and what order?**
→ A: Hash calculation uses SHA-256 of concatenated fields in this exact order: `store_id || business_date || opening_cash || gross_sales || total_tax || total_discounts || net_sales || transaction_count || previous_z_reading_hash`. Format as string with pipe delimiters: "STORE001|2026-01-20|5000.00|45000.00|5400.00|1000.00|44000.00|123|abc123...". This creates tamper-evident hash chain. Z-reading table has: z_reading_id, business_date, hash, previous_hash. Integrity check validates hash matches recomputed value and previous_hash links form unbroken chain.

**Q3: Should product sales reports aggregate by product_id (grouping variants together) or by product_name_snapshot (showing each price point separately)?**
→ A: Aggregate by product_id (group variants/price changes together). Query: `SELECT product_id, MAX(product_name_snapshot) as product_name, SUM(quantity) as total_qty, SUM(line_total) as total_revenue FROM sale_lines WHERE sale_id IN (PAID sales) GROUP BY product_id ORDER BY total_revenue DESC`. This handles price changes gracefully (same product, different historical prices aggregated). Report shows: "Product A: 150 units, ₱15,000 revenue". Use product_name_snapshot from most recent sale for display name.

**Q4: For cashier performance reports showing sales per cashier, should voided sales count toward their transaction count and total, or be excluded?**
→ A: Exclude voided sales from performance metrics. Cashier performance calculates: transaction_count = COUNT(sales WHERE status=PAID), total_sales = SUM(total WHERE status=PAID), avg_transaction = total_sales / transaction_count. VOIDED status sales are filtered out. Optional advanced report shows voids separately: "Cashier A: 45 completed sales (₱50,000), 3 voids (₱2,500)". This measures productive work, not error correction. Voids tracked in audit ledger for fraud detection but don't penalize performance.

**Q5: When exporting reports to CSV, should monetary amounts use locale-specific formatting (commas, currency symbols) or plain decimal numbers for accountant compatibility?**
→ A: Use plain decimal numbers (no formatting) for CSV exports. Format: "45000.00" (not "₱45,000.00" or "45,000"). No thousands separators, no currency symbols. Always 2 decimal places. Headers included in row 1. This ensures Excel/accounting software imports correctly without parsing errors. PDF reports use formatted display ("₱45,000.00"). Export filename includes timestamp: "sales_summary_2026-01-20_143052.csv". UI preview shows formatted numbers, but export uses raw decimals.

**Updated Functional Requirements:**

- **FR-031**: System MUST filter sales reports by completed_at timestamp with inclusive date range (start_date <= DATE(completed_at) <= end_date), excluding DRAFT/HELD/VOIDED sales
- **FR-032**: System MUST calculate Z-reading hash using SHA-256(store_id||business_date||opening_cash||gross_sales||total_tax||total_discounts||net_sales||transaction_count||previous_hash)
- **FR-033**: System MUST aggregate product sales reports by product_id, using MAX(product_name_snapshot) for display and SUM for quantities/revenue
- **FR-034**: System MUST exclude VOIDED sales from cashier performance metrics (transaction count, total sales, averages)
- **FR-035**: System MUST export CSV reports with plain decimal numbers (no formatting, no currency symbols), 2 decimal places, headers in row 1

**Updated Key Entities:**

- **Z-Reading**: Added fields: hash (SHA-256), previous_hash (for chain linkage), immutable after creation (no UPDATE allowed)
- **Report Filters**: Added clarification: date ranges use completed_at with inclusive boundaries; status filter defaults to PAID only
- **Export Format**: Added specification: CSV uses plain decimals (45000.00), PDF uses formatted display (₱45,000.00)

## References

This specification is based on authoritative documentation in the `.docs` directory per project constitution v1.1.0:

- **`.docs/01-requirements.md`** - Section 1.8 (Reporting: daily sales, tender summary, top products, inventory valuation, cashier performance)
- **`.docs/05-workflows.md`** - Section 9 (End-of-day Z-reading workflow and daily totals snapshot)
- **`.docs/06-bir-compliance-ph.md`** - Section 5.3 (Z-reading and eSales Journal export requirements)
- **`.docs/04-ui-ux.md`** - Section 8 (Reports UI: presets, export options, categories)
- **`.docs/03-data-model.md`** - Section 3.6 (Fiscal layer: z_readings, fiscal_journal_entries tables)