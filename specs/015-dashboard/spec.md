# Feature Specification: Dashboard

**Feature Branch**: `015-dashboard`
**Created**: 2026-01-21
**Status**: Draft
**Input**: Dashboard: Real-time business overview, today's sales summary, shift status, quick actions, alerts, low stock warnings, and key performance indicators

## User Scenarios & Testing *(mandatory)*

**Scope Note**: This feature provides **real-time operational KPIs** and today's metrics for active management. For **historical reports and exports**, see Feature 014 (Reports).

- **Dashboard (this feature)**: Today's sales summary, current shift status, low stock alerts, quick actions, real-time widgets
- **Reports (Feature 014)**: Z-readings, eSales Journal, historical analysis, compliance exports

### User Story 1 - Today's Sales Summary Widget (Priority: P1)

A store manager logs into the system at 2:00 PM and lands on the Dashboard. The "Today's Sales" widget displays: Total Sales: ₱45,320 (32 transactions); Cash: ₱28,000; Card: ₱12,320; E-Wallet: ₱5,000; Avg Transaction: ₱1,416; Discounts: ₱2,100. The manager can see at a glance how the day is progressing without navigating to the full Reports section. Clicking "View Details" navigates to the Daily Sales Report.

**Why this priority**: Today's sales summary is the most critical at-a-glance metric for managers - they need instant visibility into daily performance. This is P1 because it provides immediate operational awareness on the home screen.

**Independent Test**: Can be fully tested by creating sales for today, loading the dashboard, and verifying that the sales summary widget displays accurate totals from today's transactions. Delivers instant business intelligence.

**Acceptance Scenarios**:

1. **Given** 32 sales exist for today (current date) totaling ₱45,320, **When** dashboard loads, **Then** the "Today's Sales" widget queries sales WHERE DATE(created_at) = TODAY and displays: total_sales=₱45,320, transaction_count=32
2. **Given** today's sales include multiple payment methods, **When** widget displays, **Then** it shows breakdown: cash=₱28,000, card=₱12,320, e_wallet=₱5,000 (grouped from sale_payments)
3. **Given** today's sales include ₱2,100 in discounts, **When** widget calculates, **Then** it shows: gross_sales=₱47,420, discounts=-₱2,100, net_sales=₱45,320
4. **Given** no sales exist for today (fresh day), **When** dashboard loads, **Then** widget shows: total_sales=₱0, transaction_count=0, message="No sales yet today"
5. **Given** manager clicks "View Details" button in widget, **When** clicked, **Then** system navigates to Daily Sales Report pre-filtered for today's date

---

### User Story 2 - Shift Status Widget (Priority: P2)

A cashier opens the dashboard and sees the "Shift Status" widget showing: Shift OPEN since 08:00 AM (5h 30m elapsed); Opening Balance: ₱5,000; Expected Cash: ₱33,000 (₱5,000 opening + ₱28,000 sales); Cashier: Juan Dela Cruz. The widget displays a prominent "Close Shift" button. When the cashier clicks it, they are navigated to the shift closing workflow where they count cash and reconcile.

**Why this priority**: Shift status visibility is essential for cashier accountability and cash management. Priority P2 because it supports the shift management workflow (Feature #7) and enables quick access to shift closing.

**Independent Test**: Can be tested by opening a shift, creating sales, and verifying that the shift status widget displays accurate shift information with elapsed time. Delivers shift awareness.

**Acceptance Scenarios**:

1. **Given** a shift is open (opened at 08:00 AM with ₱5,000 opening balance), **When** dashboard loads at 13:30, **Then** the widget displays: shift_status=OPEN, opened_at=08:00 AM, elapsed_time=5h 30m, opening_balance=₱5,000
2. **Given** the shift has processed ₱28,000 in cash sales, **When** widget calculates expected cash, **Then** it shows: expected_cash = opening_balance + cash_sales = ₱33,000
3. **Given** no shift is currently open, **When** dashboard loads, **Then** the widget displays: shift_status=CLOSED, prominent "Open Shift" button, message="No active shift - please open a shift to begin sales"
4. **Given** a shift is open, **When** the cashier clicks "Close Shift" button, **Then** the system navigates to shift closing screen where they enter actual cash count
5. **Given** a shift has been open for > 12 hours, **When** widget displays, **Then** it shows a warning: "Shift open for 14h 25m - consider closing shift for accurate daily reporting"

---

### User Story 3 - Low Stock Alerts Widget (Priority: P3)

A store manager checks the dashboard in the morning and sees the "Low Stock Alerts" widget showing: 12 products below reorder point. The widget lists: "Lucky Me Instant Noodles (5 units left, reorder at 20)", "Coke 1.5L (8 units, reorder at 15)", "Pancit Canton (3 units, reorder at 10)". The manager clicks "View All Low Stock" and is navigated to the Inventory page filtered to show only low-stock items. They can then create purchase orders or stock transfers.

**Why this priority**: Proactive low stock warnings prevent stockouts and lost sales. Priority P3 because it provides operational value but requires inventory tracking to be in place first.

**Independent Test**: Can be tested by setting product reorder points, reducing stock quantities below those points, and verifying that the dashboard widget displays the correct low-stock items. Delivers inventory management alerts.

**Acceptance Scenarios**:

1. **Given** 12 products have quantity_on_hand < reorder_point, **When** dashboard loads, **Then** the "Low Stock Alerts" widget queries stock_balances and products WHERE quantity_on_hand < reorder_point and displays count=12
2. **Given** "Lucky Me Noodles" has quantity=5 and reorder_point=20, **When** widget displays low stock items, **Then** it shows: product_name="Lucky Me Instant Noodles", current_stock=5, reorder_point=20, status=LOW_STOCK (highlighted in yellow/orange)
3. **Given** a product has quantity=0 (out of stock), **When** displayed in widget, **Then** it shows status=OUT_OF_STOCK (highlighted in red) with higher priority than low stock items
4. **Given** manager clicks "View All Low Stock" link, **When** clicked, **Then** system navigates to Inventory screen with filter=LOW_STOCK applied
5. **Given** all products are adequately stocked (quantity ≥ reorder_point), **When** widget displays, **Then** it shows: message="All products adequately stocked" with green checkmark icon

---

### User Story 4 - Quick Actions Panel (Priority: P4)

A manager wants to quickly perform common tasks from the dashboard. The "Quick Actions" panel displays large buttons for: "New Sale" (navigates to Register), "Receive Stock" (navigates to stock receiving), "View Reports" (opens reports), "Close Shift" (if shift open), "Generate Z-Reading" (end-of-day). The manager clicks "Generate Z-Reading" and is taken directly to the Z-reading screen pre-populated with today's date.

**Why this priority**: Quick actions reduce navigation time for common workflows. Priority P4 because it's a UX convenience that can be added after core screens are functional.

**Independent Test**: Can be tested by clicking each quick action button and verifying correct navigation and context. Delivers workflow efficiency.

**Acceptance Scenarios**:

1. **Given** the dashboard displays the Quick Actions panel, **When** a manager clicks "New Sale", **Then** the system navigates to the Register screen (sales cart) with focus on barcode scan input
2. **Given** a shift is currently open, **When** the quick actions display, **Then** "Close Shift" button is visible and enabled
3. **Given** no shift is open, **When** quick actions display, **Then** "Close Shift" button is hidden or disabled, and "Open Shift" button is shown instead
4. **Given** manager clicks "Generate Z-Reading", **When** clicked, **Then** system navigates to Z-reading screen with date pre-filled to today and focus on actual cash count input
5. **Given** a user has role=CASHIER (no reports permission), **When** quick actions display, **Then** "View Reports" button is hidden (permission-based visibility)

---

### User Story 5 - Top Products Today Widget (Priority: P5)

A store owner opens the dashboard at the end of the day to see which products sold best today. The "Top Products Today" widget shows: 1) Pancit Canton - 45 units sold, ₱2,250 revenue; 2) Lucky Me Noodles - 38 units, ₱1,900; 3) Coke 1.5L - 32 units, ₱1,600. The widget displays the top 5 products by revenue for the current day. Clicking "View Full Report" navigates to the Top Products Report for today.

**Why this priority**: Top products visibility helps identify daily trends and popular items. Priority P5 because it's an analytics feature that provides insight but isn't critical for daily operations.

**Independent Test**: Can be tested by creating sales with various products today and verifying that the widget ranks and displays the top 5 correctly by revenue. Delivers sales intelligence.

**Acceptance Scenarios**:

1. **Given** sales exist for today with multiple products, **When** the widget loads, **Then** it queries sale_lines WHERE DATE(created_at) = TODAY, groups by product_id, calculates SUM(quantity * price) AS revenue, and orders by revenue DESC LIMIT 5
2. **Given** "Pancit Canton" sold 45 units at ₱50 each (₱2,250 revenue), **When** displayed in widget, **Then** it shows: rank=1, product_name="Pancit Canton", units_sold=45, revenue=₱2,250
3. **Given** fewer than 5 products were sold today (e.g., only 3 products), **When** widget displays, **Then** it shows all 3 products without blank/placeholder entries
4. **Given** no sales exist for today, **When** widget loads, **Then** it displays message="No products sold yet today" instead of empty list
5. **Given** manager clicks "View Full Report" link, **When** clicked, **Then** system navigates to Top Products Report pre-filtered for today's date

---

### User Story 6 - System Alerts and Notifications (Priority: P6)

A manager opens the dashboard and sees the "Alerts" section showing: 1 critical alert: "Z-reading not generated for yesterday (2026-01-19) - please generate now"; 1 warning: "Printer connection lost - check hardware"; 1 info: "New stock received - 15 items updated". The manager clicks the Z-reading alert and is navigated to the Z-reading screen for yesterday. After generating it, the alert disappears from the dashboard.

**Why this priority**: System alerts keep users informed of important issues and pending tasks. Priority P6 because it's a notification feature that can be added incrementally.

**Independent Test**: Can be tested by creating conditions that trigger alerts (missing Z-reading, printer disconnect) and verifying they appear on the dashboard. Delivers system health visibility.

**Acceptance Scenarios**:

1. **Given** yesterday's Z-reading was not generated (no record in z_readings for yesterday), **When** dashboard loads today, **Then** the Alerts section displays: severity=CRITICAL, message="Z-reading not generated for 2026-01-19 - please generate now"
2. **Given** printer status is DISCONNECTED, **When** dashboard displays alerts, **Then** it shows: severity=WARNING, message="Printer connection lost - check hardware", icon=printer_alert
3. **Given** manager clicks an alert, **When** the alert is actionable (e.g., Z-reading alert), **Then** the system navigates to the relevant screen (Z-reading for yesterday) to resolve the issue
4. **Given** the Z-reading is generated, **When** dashboard reloads, **Then** the critical alert is removed from the alerts list (alert condition resolved)
5. **Given** multiple alerts exist, **When** displayed, **Then** they are ordered by severity: CRITICAL → WARNING → INFO, with most recent first within each severity

---

### Edge Cases

- **Dashboard Load Time**: If the dashboard queries are slow (> 3 seconds), how is this handled? → Implement widget lazy loading (skeleton loaders while data fetches), cache recent dashboard data for 30 seconds
- **Concurrent Users**: If two users view the dashboard simultaneously, do they see the same data? → Yes, dashboard displays snapshot of current state; no real-time sync in MVP (use periodic refresh every 60 seconds)
- **Date Boundary**: At midnight, when does "Today's Sales" switch from yesterday to today? → Immediately at 00:00:00 local time, queries use DATE(created_at) = CURRENT_DATE
- **Multi-Store Dashboard**: If user has access to multiple stores, which store's data is shown? → Dashboard scoped to currently selected store_id (store selector in top bar)
- **Permission-Based Widgets**: If a cashier doesn't have Reports permission, what do they see on dashboard? → Widgets are permission-filtered: cashiers see Shift Status, Quick Actions (limited), Alerts; managers see all widgets
- **Empty Dashboard**: If it's the first day with no data, is the dashboard blank? → Show welcome message with quick start guide: "Welcome to ZoomIn POS - Open a shift to begin sales"
- **Widget Customization**: Can users rearrange or hide widgets? → MVP: fixed layout; widget customization deferred to V1
- **Real-Time Updates**: Do widgets update in real-time as sales happen? → No, widgets show snapshot on load; user can manually refresh (F5) or implement auto-refresh every 60 seconds

## Requirements *(mandatory)*

### Functional Requirements

**Dashboard Layout**
- **FR-001**: System MUST display Dashboard as the default landing screen after login
- **FR-002**: System MUST organize Dashboard into widget cards with clear visual hierarchy
- **FR-003**: System MUST support responsive layout adapting to screen size (desktop and tablet)
- **FR-004**: System MUST implement widget lazy loading to prevent slow initial page load
- **FR-005**: System MUST provide manual refresh capability (refresh button or F5) to reload dashboard data

**Today's Sales Widget**
- **FR-006**: System MUST display Today's Sales widget showing: total_sales, transaction_count, payment_method_breakdown, discounts, avg_transaction
- **FR-007**: System MUST calculate sales WHERE DATE(created_at) = CURRENT_DATE for accuracy
- **FR-008**: System MUST provide "View Details" link navigating to Daily Sales Report for today
- **FR-009**: System MUST update widget on manual refresh (not real-time)

**Shift Status Widget**
- **FR-010**: System MUST display Shift Status widget showing: shift_status (OPEN/CLOSED), opened_at, elapsed_time, opening_balance, expected_cash
- **FR-011**: System MUST calculate expected_cash = opening_balance + cash_sales - cash_out
- **FR-012**: System MUST display "Open Shift" button when no shift active, "Close Shift" when shift open
- **FR-013**: System MUST warn if shift has been open > 12 hours

**Low Stock Alerts Widget**
- **FR-014**: System MUST display Low Stock Alerts widget showing products WHERE quantity_on_hand < reorder_point
- **FR-015**: System MUST differentiate between LOW_STOCK (qty < reorder_point) and OUT_OF_STOCK (qty = 0) with visual indicators
- **FR-016**: System MUST display top 5 low stock items with: product_name, current_stock, reorder_point
- **FR-017**: System MUST provide "View All Low Stock" link navigating to Inventory with LOW_STOCK filter

**Quick Actions Panel**
- **FR-018**: System MUST display Quick Actions panel with buttons for: New Sale, Receive Stock, View Reports, Close Shift, Generate Z-Reading
- **FR-019**: System MUST filter quick actions based on user permissions (e.g., cashiers don't see Reports)
- **FR-020**: System MUST dynamically show/hide "Open Shift" vs "Close Shift" based on current shift status
- **FR-021**: System MUST navigate to appropriate screen with context when quick action is clicked

**Top Products Widget**
- **FR-022**: System MUST display Top Products Today widget showing top 5 products by revenue for current date
- **FR-023**: System MUST calculate revenue = SUM(quantity * price) from sale_lines WHERE DATE(created_at) = TODAY
- **FR-024**: System MUST display: product_name, units_sold, revenue for each top product
- **FR-025**: System MUST provide "View Full Report" link navigating to Top Products Report for today

**Alerts and Notifications**
- **FR-026**: System MUST display System Alerts section with: missing Z-reading, printer issues, low stock warnings, sync errors (when applicable)
- **FR-027**: System MUST categorize alerts by severity: CRITICAL (red), WARNING (yellow), INFO (blue)
- **FR-028**: System MUST order alerts by: severity first, then timestamp (most recent first)
- **FR-029**: System MUST remove alerts when condition is resolved (e.g., Z-reading generated)
- **FR-030**: System MUST make alerts actionable with click-to-navigate where appropriate

**Performance**
- **FR-031**: System MUST load Dashboard with all widgets in < 2 seconds for typical data sets (90 days of sales)
- **FR-032**: System MUST implement widget caching (30-60 second TTL) to prevent redundant queries
- **FR-033**: System MUST use database indexes on frequently queried columns (created_at, date, store_id)

### Key Entities

- **Dashboard Widget Config**: (optional future) User widget preferences. Attributes: user_id, widget_id, is_visible, position, size
- **Alert**: System notifications. Attributes: alert_id, type (Z_READING_MISSING/PRINTER_ERROR/LOW_STOCK/SYNC_ERROR), severity (CRITICAL/WARNING/INFO), message, created_at, resolved_at, is_resolved, link_to (URL for navigation)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Dashboard loads with all widgets in < 2 seconds for 95% of page loads
- **SC-002**: Today's Sales widget displays accurate totals matching Daily Sales Report for 100% of comparisons
- **SC-003**: Shift Status widget calculates expected cash correctly (opening + cash sales - cash out) for 100% of open shifts
- **SC-004**: Low Stock Alerts widget identifies all products with quantity < reorder_point with 100% accuracy
- **SC-005**: Quick Actions navigate to correct screens with proper context for 100% of button clicks
- **SC-006**: Top Products widget ranks correctly by revenue for 100% of test scenarios
- **SC-007**: Critical alerts (missing Z-reading) display for 100% of conditions and disappear when resolved
- **SC-008**: Dashboard is responsive and usable on screen sizes from 1024px to 1920px width
- **SC-009**: Widget refresh (F5) reloads all data within < 1 second
- **SC-010**: Permission-based widget filtering hides restricted widgets for 100% of non-authorized users

## Out of Scope *(defer to future iterations)*

- **Real-Time Updates**: Live websocket updates as sales happen (polling or manual refresh only in MVP)
- **Customizable Widgets**: User ability to rearrange, resize, or hide widgets (fixed layout in MVP)
- **Advanced Charts**: Graphs, pie charts, sparklines (numeric/text data only in MVP)
- **Date Range Selection**: Dashboard always shows "Today" data (historical dashboard views out of scope)
- **Mobile Dashboard**: Optimized mobile layout (desktop-first in MVP)
- **Widget Drill-Down**: Click on chart segments to filter data (simple navigation links only)
- **Multi-Store Dashboard**: Aggregate view across multiple branches (single store only)
- **Scheduled Alerts**: Email/SMS notifications for critical events (in-app alerts only)
- **Dashboard Export**: PDF or image export of dashboard snapshot
- **Comparison Widgets**: Today vs yesterday, this week vs last week comparisons
- **Predictive Insights**: AI-powered recommendations ("Likely to run out of Product X by Thursday")
- **Custom Widgets**: User-created widgets with SQL or report builder

## Dependencies

This feature depends on:
- **Sales Register (Feature #4)**: Today's sales data source
- **Shift Management (Feature #7)**: Shift status and cash management data
- **Inventory Management (Feature #8)**: Stock balances for low stock alerts
- **Reports (Feature #14)**: Dashboard widgets link to full reports
- **User Authentication (Feature #6)**: Permission-based widget visibility
- **BIR Compliance (Feature #1)**: Z-reading alerts and compliance notifications
- **Product Catalog (Feature #3)**: Product data for top products widget

## Assumptions

1. **Dashboard = Landing Screen**: Dashboard is the default home screen after login for all users
2. **Static Refresh**: Widgets load data on page load and refresh; no real-time updates via websockets
3. **Today = Current Date**: All "Today" widgets use local system date (DATE(CURRENT_TIMESTAMP))
4. **Single Store View**: Dashboard shows data for currently selected store only (no multi-store aggregation)
5. **Fixed Widget Layout**: Widget arrangement is hardcoded in MVP; customization deferred
6. **Desktop-First**: Dashboard optimized for desktop (1024px+); mobile responsive but not optimized
7. **Permission Filtering**: Widgets that require permissions (e.g., Reports) are hidden for unauthorized users
8. **No Historical Dashboard**: Dashboard always shows current day data; historical snapshots out of scope
9. **Alert Auto-Resolution**: Alerts disappear when condition is resolved (e.g., Z-reading generated); no manual dismissal needed in MVP
10. **Cache TTL**: Dashboard widget data cached for 30-60 seconds to balance freshness and performance

## Compliance Notes

### BIR Requirements

- Z-reading alert is critical for BIR compliance; must prominently display if missing for previous day
- Dashboard must not provide "training mode" toggle or any mechanism to bypass fiscal recording
- Alerts for missing fiscal documents should persist until resolved

### Audit Requirements (from `.docs/08-security-and-audit.md`)

- Dashboard should not allow direct modification of data; all actions navigate to appropriate data entry screens
- Low stock alerts and Z-reading notifications support operational compliance and inventory accountability
- System alerts should be logged to audit_ledger when generated (optional for traceability)

## Clarifications

### Session 2026-01-21

**Q1: For "Today's Sales" widget showing total sales amount, should it include returns (negative amounts) or only positive sales transactions?**
→ A: Display GROSS sales and NET sales separately for clarity. Widget shows: "Today's Sales: ₱45,000 (Gross), ₱43,500 (Net)". Gross = SUM(total WHERE status=PAID AND completed_at >= today AND total > 0). Net = Gross - Returns (where total < 0). Transaction count shows only positive sales (returns counted separately). This gives accurate picture: "45 sales, 2 returns". VOIDED sales excluded entirely from calculations.

**Q2: Should dashboard widgets cache their data or query database fresh on every page load/refresh?**
→ A: Query fresh on every load (no caching in MVP). When dashboard screen loads or user presses refresh button (F5), all widgets re-query database. Queries are optimized (indexed, aggregated) to complete in < 500ms total. Widget shows loading spinner during fetch. No automatic background refresh (user must manually refresh). Cache layer deferred to Phase 2. This ensures data is always current and implementation is simpler.

**Q3: For "Low Stock" alert widget, should the stock level threshold be a fixed number (e.g., < 10 units) or percentage of reorder point?**
→ A: Use product-specific min_stock_level field (configurable per product). Low stock defined as: quantity_on_hand <= min_stock_level. Products table has min_stock_level column (nullable, default=10). Widget query: `SELECT product_id, product_name, quantity_on_hand, min_stock_level FROM products JOIN stock_balances WHERE quantity_on_hand <= min_stock_level AND is_active=true ORDER BY quantity_on_hand ASC LIMIT 10`. Widget shows: "15 products low on stock (click to view)". This allows flexible thresholds per product category.

**Q4: Should "Shift Status" widget display the current shift for logged-in user only, or all open shifts for all terminals in the store?**
→ A: Display CURRENT TERMINAL shift only (user-focused). Widget shows: "Shift: OPEN since 08:15 AM (5h 45m), Opening Cash: ₱5,000, Expected: ₱23,450". If no shift open on terminal, display: "No active shift - Please open shift to begin sales". Widget action button: "Close Shift" (if user has permission). Manager dashboard (separate view) can show all store shifts. This keeps cashier focused on their own accountability.

**Q5: For "Top Products Today" widget, should ranking be by quantity sold or revenue generated?**
→ A: Rank by REVENUE generated (total sales amount), not quantity. Query: `SELECT product_id, MAX(product_name_snapshot), SUM(quantity) as units_sold, SUM(line_total) as revenue FROM sale_lines WHERE sale_id IN (today's PAID sales) GROUP BY product_id ORDER BY revenue DESC LIMIT 5`. Widget displays: "1. Product A: 23 units, ₱12,500". Revenue ranking is more valuable for business (identifies most profitable items). Optional toggle to sort by quantity (Phase 2 enhancement).

**Updated Functional Requirements:**

- **FR-026**: Dashboard widgets MUST query database fresh on every page load without caching, completing all queries in < 500ms total
- **FR-027**: "Today's Sales" widget MUST display both gross sales (SUM positive totals) and net sales (gross - returns), excluding VOIDED sales
- **FR-028**: "Low Stock" alert widget MUST use per-product min_stock_level threshold, querying products WHERE quantity_on_hand <= min_stock_level
- **FR-029**: "Shift Status" widget MUST display current terminal shift only (not store-wide), showing shift duration, opening cash, expected cash
- **FR-030**: "Top Products" widget MUST rank by revenue generated (SUM line_total), not quantity sold, showing top 5 products with units and revenue

**Updated Key Entities:**

- **Dashboard Widget**: Added query specification: no caching, fresh data on load, < 500ms response time target
- **Product**: Added field reference: min_stock_level (configurable threshold for low stock alerts)
- **Widget Data Model**: Added clarification: gross vs net sales distinction, revenue-based ranking for top products

## References

This specification is based on authoritative documentation in the `.docs` directory per project constitution v1.1.0:

- **`.docs/04-ui-ux.md`** - Section 2 (Navigation model: main areas including overview/home)
- **`.docs/00-product-vision.md`** - Section on business goals (daily/weekly profitability and inventory visibility)
- **`.docs/01-requirements.md`** - Section 1.8 (Reporting: daily sales, cashier totals, end-of-day summary)
- **`.docs/05-workflows.md`** - Section 9 (End-of-day workflow and Z-reading warnings)
- **`.docs/02-architecture.md`** - UI layer principles and data presentation patterns