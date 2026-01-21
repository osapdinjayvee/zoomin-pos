# Feature Specification: Stock Movements & Tracking

**Feature Branch**: `008-stock-movements`
**Created**: 2026-01-21
**Status**: Draft
**Input**: Stock Movements & Tracking: Core inventory engine for sales decrements, returns increments, receiving, transfers, and adjustments

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Automatic Stock Decrement on Sale (Priority: P1)

When a cashier finalizes a sale at the register, the system automatically creates stock movement records for each product sold, decrementing the available quantity from the store's inventory. For example, if a customer purchases 3 bottles of Coca-Cola 1.5L, the system creates a SALE movement of -3 qty linked to the sale transaction, and immediately updates the stock balance from 50 to 47 units. This happens atomically within the same database transaction as the payment and invoice generation, ensuring inventory accuracy.

**Why this priority**: Automatic sale decrements are the foundation of inventory tracking - without them, stock levels become inaccurate immediately after the first sale. This is P1 because every completed sale must decrement inventory to maintain data integrity.

**Independent Test**: Can be fully tested by creating a product with initial stock of 100, processing a sale of 5 units, and verifying that a stock_movement record exists with movement_type=SALE, quantity=-5, and stock_balance is updated to 95. Delivers immediate value by keeping inventory accurate as sales occur.

**Acceptance Scenarios**:

1. **Given** a product "Coca-Cola 1.5L" has stock balance of 50 units, **When** a cashier completes a sale of 3 units, **Then** the system creates a stock_movement record with movement_type=SALE, product_id, quantity=-3, reference_type=SALE_ID, reference_id=[sale_id], and updates stock_balance to 47 units
2. **Given** a sale contains multiple line items (5 units of Product A, 2 units of Product B), **When** the sale is finalized, **Then** the system creates 2 stock_movement records (one per product) with appropriate negative quantities, all within the same database transaction
3. **Given** a product has insufficient stock (current=2, sale qty=5), **When** the cashier attempts to finalize the sale, **Then** the system displays warning "Product [Name] has only 2 units available - sale will create negative stock" and allows override with supervisor approval
4. **Given** a sale finalization fails during payment processing, **When** the database transaction rolls back, **Then** the stock movements are also rolled back (not created) ensuring inventory accuracy
5. **Given** the system is offline, **When** a cashier completes a sale, **Then** stock movements are created using local database with zero network dependency

---

### User Story 2 - Automatic Stock Increment on Return (Priority: P2)

When a customer returns a product, the cashier looks up the original sale, selects the items to return, and processes the return transaction. The system automatically creates stock movement records with movement_type=RETURN, adding the returned quantity back to inventory. For example, if a customer returns 1 defective unit of "Shampoo 500ml", the system creates a RETURN movement of +1 qty, updating the stock balance from 28 to 29 units.

**Why this priority**: Return increments are essential for inventory accuracy but occur less frequently than sales. Priority P2 because returns must correctly restore inventory, but the feature can be implemented after core sales decrements are working.

**Independent Test**: Can be tested by creating a sale, then processing a return for that sale, and verifying that RETURN stock movements are created with positive quantities that restore the stock balance. Delivers value by maintaining accurate inventory through the full sales-return lifecycle.

**Acceptance Scenarios**:

1. **Given** a product "Shampoo 500ml" has stock balance of 28 units and a customer returns 1 unit from a previous sale, **When** the cashier processes the return, **Then** the system creates a stock_movement record with movement_type=RETURN, quantity=+1, reference_type=SALE_ID, reference_id=[original_sale_id], and updates stock_balance to 29 units
2. **Given** a return transaction includes multiple items (2 units Product A, 1 unit Product B), **When** the return is finalized, **Then** the system creates separate RETURN stock movements for each product and updates all stock balances atomically
3. **Given** a return is linked to the original sale, **When** stock movements are created, **Then** the reference_type and reference_id fields link the RETURN movement to the original SALE movement for audit traceability
4. **Given** a return transaction fails during refund payment processing, **When** the database transaction rolls back, **Then** the RETURN stock movements are also rolled back ensuring no false stock increase
5. **Given** a customer has no receipt but supervisor approves a "no-receipt return", **When** the return is processed, **Then** the system creates RETURN movements with reference_type=NO_RECEIPT_RETURN and reason_code="Supervisor approved - [reason]"

---

### User Story 3 - Manual Stock Receiving (Priority: P3)

A store staff member receives a delivery from a supplier. They access the "Receive Stock" screen, scan or search for each product delivered, enter the quantity received and unit cost (e.g., "Coca-Cola 1.5L: 48 units @ ₱35.50 each"), and post the receiving transaction. The system creates stock movement records with movement_type=RECEIVE for each product, incrementing inventory and optionally updating the product's unit cost for margin tracking.

**Why this priority**: Receiving is critical for replenishing inventory but happens less frequently than sales/returns (typically daily or weekly). Priority P3 because stores can manually track receiving externally in MVP phase, but automated receiving improves operational efficiency.

**Independent Test**: Can be tested by creating a receiving transaction with 3 products and various quantities, verifying that RECEIVE stock movements are created with positive quantities and unit costs, and confirming stock balances increase accordingly. Delivers operational value by streamlining the receiving workflow.

**Acceptance Scenarios**:

1. **Given** a staff member is on the "Receive Stock" screen, **When** they scan product "Rice 25kg" with qty=20, unit_cost=1250.00 and click "Post Receiving", **Then** the system creates a stock_movement record with movement_type=RECEIVE, quantity=+20, unit_cost=1250.00, and updates stock_balance from 5 to 25 units
2. **Given** a receiving transaction includes 5 different products, **When** the transaction is posted, **Then** the system creates 5 RECEIVE stock movements and updates all product stock balances atomically within a single database transaction
3. **Given** a product's unit cost changed from previous receiving (was ₱35.00, now ₱38.50), **When** the new receiving is posted, **Then** the system stores the new unit_cost in the stock_movement record and optionally updates the product's master unit_cost for future margin calculations
4. **Given** a receiving is linked to a purchase order (optional feature), **When** stock movements are created, **Then** reference_type=PO_ID and reference_id=[purchase_order_id] are recorded for traceability
5. **Given** a user posts a receiving transaction, **When** the system saves the movements, **Then** an audit ledger entry is created with event_type=STOCK_RECEIVE, user_id, timestamp, and summary of products/quantities received

---

### User Story 4 - Stock Adjustments for Damage, Shrinkage, and Recount (Priority: P4)

A store manager discovers that 2 units of "Glass Bottle Product X" were broken during shelf stocking. They access the "Stock Adjustment" screen (requires `inventory:adjust` permission), select the product, enter quantity=-2, select reason code "Damage", and provide notes "Dropped during restocking". The system creates an ADJUST stock movement, decrementing inventory from 45 to 43 units and logging the adjustment to the audit ledger for shrinkage reporting.

**Why this priority**: Stock adjustments handle real-world inventory discrepancies (damage, theft, counting errors) but are less frequent than sales/returns/receiving. Priority P4 because adjustments can be deferred until core movement types are stable, though they're essential for long-term inventory accuracy.

**Independent Test**: Can be tested by creating a stock adjustment with negative quantity (damage) and positive quantity (found missing stock), verifying ADJUST movements are created, stock balances update, and audit logs capture the reason and user. Delivers value by maintaining inventory accuracy despite real-world shrinkage.

**Acceptance Scenarios**:

1. **Given** a manager with `inventory:adjust` permission accesses Stock Adjustment screen, **When** they select product "Glass Bottle X", enter quantity=-2, reason_code="Damage", notes="Dropped during restocking", **Then** the system creates a stock_movement with movement_type=ADJUST, quantity=-2, reason_code, and updates stock_balance from 45 to 43
2. **Given** a manager performs a physical recount and discovers stock balance is wrong (system shows 100, actual count is 97), **When** they create an adjustment of quantity=-3 with reason_code="Recount Variance", **Then** the system corrects the stock balance to 97 and logs the adjustment
3. **Given** a manager enters a positive adjustment (found missing stock), **When** they submit quantity=+5 with reason_code="Found in backroom", **Then** the system increases stock balance and creates ADJUST movement with positive quantity
4. **Given** a stock adjustment is large (> 10% of current stock or > 50 units), **When** the manager attempts to save, **Then** the system prompts for supervisor approval and records both manager_user_id and approved_by_user_id in the audit log
5. **Given** a manager attempts to create an adjustment that would result in negative stock balance (current=5, adjustment=-10), **When** they submit, **Then** the system displays warning "Adjustment will create negative stock (new balance: -5 units)" and requires override confirmation

---

### User Story 5 - Stock Transfers Between Locations (Priority: P5)

A multi-location store moves inventory from the backroom to the sales floor. A staff member accesses "Stock Transfer" screen, selects source location="Backroom", destination location="Sales Floor", scans products and quantities to transfer (e.g., "Product A: 20 units"), and posts the transfer. The system creates two linked stock movements: TRANSFER_OUT from Backroom (-20 qty) and TRANSFER_IN to Sales Floor (+20 qty), maintaining accurate location-level stock balances.

**Why this priority**: Location-level stock tracking is valuable for larger stores with multiple inventory locations (backroom, sales floor, warehouse) but adds complexity. Priority P5 because many small stores operate with a single location and can defer this feature until multi-location tracking is needed.

**Independent Test**: Can be tested by creating a transfer of 10 units from Location A to Location B, verifying that TRANSFER_OUT movement decrements Location A stock balance and TRANSFER_IN movement increments Location B stock balance, with both movements linked by a transfer_id. Delivers value for stores managing multiple inventory locations.

**Acceptance Scenarios**:

1. **Given** a product "Product A" has 50 units in Backroom and 10 units on Sales Floor, **When** a staff member transfers 20 units from Backroom to Sales Floor, **Then** the system creates 2 stock movements: TRANSFER_OUT (Backroom, qty=-20) and TRANSFER_IN (Sales Floor, qty=+20), updating balances to Backroom=30, Sales Floor=30
2. **Given** a transfer includes multiple products (5 products, various quantities), **When** the transfer is posted, **Then** the system creates paired TRANSFER_OUT/TRANSFER_IN movements for each product atomically within one database transaction
3. **Given** two stock movements are part of the same transfer, **When** they are created, **Then** they share a common transfer_id in the reference_id field and reference_type=TRANSFER_ID for linking
4. **Given** a transfer would cause negative stock at the source location (Backroom has 15, transfer qty=20), **When** the staff member attempts to post, **Then** the system displays error "Insufficient stock in Backroom (available: 15, requested: 20)" and prevents the transfer
5. **Given** a transfer is posted successfully, **When** the system saves the movements, **Then** an audit ledger entry is created with event_type=STOCK_TRANSFER, user_id, source/destination locations, and transfer summary

---

### Edge Cases

- **Negative Stock Allowed?**: Should the system allow sales/adjustments that create negative stock balance? → Configurable per store; default=allow with warning (because backorders and timing issues are common); negative stock flagged in reports for manager review
- **Concurrent Stock Movements**: What if two cashiers simultaneously sell the last unit of a product? → Database handles concurrency; both sales succeed but stock goes negative; overnight reconciliation flags the issue
- **Voided Sale Stock Restoration**: If a sale is voided before payment (status=VOIDED), should stock movements be created? → No, only PAID sales create stock movements; VOIDED sales remain in DRAFT state and never decrement inventory
- **Return Quantity Exceeds Original Sale**: What if a customer tries to return 5 units but only bought 3? → System validates return quantity against original sale line; exceeding quantities require supervisor override with reason
- **Receiving Without Purchase Order**: Can receiving be posted without linking to a PO? → Yes, reference_type=MANUAL_RECEIVE with optional notes field; PO linking is optional for stores without formal purchasing workflow
- **Stock Movement Deletion**: Can a manager delete a stock movement if entered in error? → No, stock movements are append-only for audit integrity; corrections require creating a compensating ADJUST movement with opposite quantity
- **Location-Level vs Store-Level Stock**: If locations are not used, how are movements tracked? → Default location "MAIN" is auto-created; all movements use location_id=MAIN until multi-location is enabled
- **Zero-Quantity Movements**: Can a movement be created with quantity=0? → No, system validates quantity != 0 to prevent meaningless records

## Requirements *(mandatory)*

### Functional Requirements

**Movement Types & Rules**
- **FR-001**: System MUST support the following stock movement types: SALE (decrement on sale), RETURN (increment on return), RECEIVE (increment on receiving), TRANSFER_OUT (decrement from source location), TRANSFER_IN (increment to destination location), ADJUST (manual correction)
- **FR-002**: System MUST create SALE stock movements automatically when a sale transaction status changes from DRAFT to PAID
- **FR-003**: System MUST create RETURN stock movements automatically when a return transaction is finalized with refund
- **FR-004**: System MUST create stock movements and related transactions (sale, return, receiving) atomically within a single database transaction (all succeed or all rollback)
- **FR-005**: System MUST validate that quantity in stock movements is non-zero (positive for increments, negative for decrements)
- **FR-006**: System MUST allow negative stock balances but display warnings when stock goes below zero

**Stock Movement Data**
- **FR-007**: System MUST record the following for each stock movement: movement_id, store_id, product_id, location_id, movement_type, quantity (signed), unit_cost (optional for SALE/RETURN), reference_type, reference_id (linking to sale/return/PO/transfer), reason_code (required for ADJUST), created_by_user_id, created_at timestamp
- **FR-008**: System MUST link stock movements to originating transactions via reference_type (SALE_ID, RETURN_ID, PO_ID, TRANSFER_ID, MANUAL_RECEIVE, NO_RECEIPT_RETURN) and reference_id
- **FR-009**: System MUST capture unit_cost for RECEIVE movements to enable cost tracking and margin analysis
- **FR-010**: System MUST require reason_code and notes for ADJUST movements (e.g., "Damage", "Theft", "Recount Variance", "Expired")

**Stock Balances**
- **FR-011**: System MUST maintain a stock_balances table as a denormalized snapshot for fast stock-on-hand queries (store_id, product_id, location_id, quantity, updated_at)
- **FR-012**: System MUST update stock_balances atomically whenever a stock movement is created (increment or decrement based on movement quantity)
- **FR-013**: System MUST support querying stock balance by store, product, and optionally location
- **FR-014**: System MUST recalculate stock_balances from stock_movements history if balance drift is detected (reconciliation function)

**Receiving Workflow**
- **FR-015**: Users with `inventory:receive` permission MUST be able to create receiving transactions with multiple products, quantities, and unit costs
- **FR-016**: System MUST validate that products exist before allowing receiving (cannot receive unknown product_id)
- **FR-017**: System MUST display current stock balance when creating receiving transactions to provide context to users
- **FR-018**: System MUST support optional linking of receiving to purchase orders via reference_type=PO_ID and reference_id

**Stock Adjustments**
- **FR-019**: Users with `inventory:adjust` permission MUST be able to create stock adjustment movements with positive or negative quantities
- **FR-020**: System MUST require reason_code selection from predefined list (Damage, Theft, Expired, Recount Variance, Found Stock, Other) for all adjustments
- **FR-021**: System MUST require supervisor approval for large adjustments (configurable threshold: default > 10% of current stock OR > 50 units absolute)
- **FR-022**: System MUST display warning when adjustment will result in negative stock balance and require confirmation

**Stock Transfers**
- **FR-023**: System MUST support multi-location stock tracking with inventory_locations table (location_id, store_id, name, kind: FLOOR/BACKROOM/WAREHOUSE)
- **FR-024**: System MUST create paired TRANSFER_OUT and TRANSFER_IN movements for each product transferred between locations, linked by common transfer_id
- **FR-025**: System MUST validate that source location has sufficient stock before allowing transfer (prevent negative stock at source)
- **FR-026**: System MUST create transfer movements atomically (both OUT and IN succeed together or both rollback)

**Audit & Reporting**
- **FR-027**: System MUST log all manual stock operations (receiving, adjustments, transfers) to audit ledger with event type, user_id, timestamp, and summary details
- **FR-028**: System MUST provide stock movement history view with filters: date range, product, movement type, location, user
- **FR-029**: System MUST calculate shrinkage report by summing ADJUST movements with negative quantities over a date range
- **FR-030**: System MUST support exporting stock movement history to CSV for external analysis

### Key Entities

- **Stock Movement**: Represents a single inventory transaction. Attributes: movement_id, store_id, product_id, location_id, movement_type (SALE, RETURN, RECEIVE, TRANSFER_OUT, TRANSFER_IN, ADJUST), quantity (signed), unit_cost, reference_type, reference_id, reason_code, notes, created_by_user_id, created_at
- **Stock Balance**: Denormalized snapshot of current stock on hand. Attributes: store_id, product_id, location_id, quantity, updated_at
- **Inventory Location**: Physical location within a store. Attributes: location_id, store_id, name, kind (FLOOR, BACKROOM, WAREHOUSE), is_active
- **Receiving Transaction**: Groups multiple product receipts. Attributes: receiving_id, store_id, user_id, po_id (optional), posted_at, notes
- **Transfer Transaction**: Groups multiple product transfers between locations. Attributes: transfer_id, store_id, source_location_id, destination_location_id, user_id, posted_at, notes

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: SALE stock movements are created in < 100ms during sale finalization transaction (imperceptible to cashier)
- **SC-002**: 100% of PAID sales have corresponding SALE stock movements (one movement per sale line item)
- **SC-003**: Stock balance updates complete in < 50ms for single-product movements, < 200ms for transactions with 10+ products
- **SC-004**: Stock balance queries (check product availability) return in < 100ms for catalogs with up to 10,000 products
- **SC-005**: Zero stock balance drift (stock_balances always matches SUM(stock_movements.quantity) per product/location when reconciled)
- **SC-006**: 100% of manual stock operations (receiving, adjustments, transfers) are logged to audit ledger with user_id and timestamp
- **SC-007**: Receiving transactions with 20 products complete in < 3 seconds from post to stock movements created and balances updated
- **SC-008**: Stock adjustment supervisor approval workflow completes in < 10 seconds (from manager request to supervisor PIN to approval logged)
- **SC-009**: Stock movement history view loads in < 2 seconds for queries spanning 30 days with up to 10,000 movements
- **SC-010**: Zero data loss for stock movements during power failure (all operations use atomic database transactions)

## Out of Scope *(defer to future iterations)*

- **Advanced Costing Methods**: FIFO, LIFO, or weighted average cost calculation (basic unit_cost tracking only in MVP)
- **Lot/Batch Tracking**: Serial numbers, batch numbers, expiry date tracking per unit
- **Stock Reservations**: Reserving stock for pending orders or layaways
- **Automated Reorder Points**: Low stock alerts and automatic purchase order generation
- **Stock Take/Physical Count Workflow**: Dedicated UI for cycle counts and variance resolution (basic ADJUST movements only)
- **Inter-Store Transfers**: Transferring stock between different stores (only intra-store location transfers in MVP)
- **Consignment Inventory**: Tracking stock owned by suppliers but held in store
- **Bill of Materials (BOM)**: Kit/bundle component explosion for stock decrement
- **Stock Aging Reports**: Identifying slow-moving or obsolete inventory

## Dependencies

This feature depends on:
- **Product Catalog (Feature #3)**: Stock movements reference product_id; products must exist
- **Sales Register (Feature #4)**: SALE movements are created when sales are finalized
- **Payment Processing (Feature #5)**: Stock movements occur only when sale status changes to PAID (transaction committed)
- **Returns & Refunds (Feature #9)**: RETURN movements are created when returns are processed
- **User Authentication & Authorization (Feature #6)**: Permission checks for receiving (`inventory:receive`), adjustments (`inventory:adjust`), transfers (`inventory:transfer`)
- **Audit Ledger (Feature #2)**: All manual stock operations logged immutably
- **Database Transactions**: All stock movements and balance updates must be atomic

## Assumptions

1. **Store-Level Inventory**: Stock is tracked per store_id; multi-store inventory is out of scope for MVP
2. **Single Default Location**: Stores without multi-location tracking use a default location "MAIN" for all movements
3. **Unit of Measure Consistency**: All stock quantities use the product's base unit of measure; UOM conversions are out of scope
4. **Negative Stock Allowed**: System allows negative stock balances to handle backorders and timing issues; reconciliation reports flag negative balances for manager review
5. **Manual Unit Cost Entry**: Unit costs for receiving are entered manually; automatic cost updates from purchase orders are out of scope
6. **Append-Only Movements**: Stock movements are immutable once created; corrections require compensating ADJUST movements
7. **No Real-Time Stock Sync**: Stock balances are local to each store; multi-store stock visibility requires future sync feature
8. **Sales Always Decrement Stock**: All PAID sales automatically decrement inventory; "non-inventory" products (services) are out of scope
9. **Return Increments Stock**: All finalized returns automatically increment inventory; damaged/unsaleable returns still increment (manager adjusts later if needed)
10. **Offline Operation**: All stock movements (sales, returns, receiving, adjustments, transfers) function 100% offline using local SQLite database

## Compliance Notes

### BIR Audit Requirements (from `.docs/06-bir-compliance-ph.md`)

- Stock movements provide audit trail for inventory valuation and cost of goods sold (COGS) calculations required for tax reporting
- Adjustment movements (shrinkage, damage) must be logged with reason codes for BIR examination if inventory discrepancies are questioned
- Stock balance accuracy affects reported COGS and taxable income; audit trail from stock_movements defends inventory valuations

### Data Integrity (from `.docs/08-security-and-audit.md`)

- Stock movements are append-only; deletion is prohibited to maintain audit trail integrity
- All manual stock operations (receiving, adjustments, transfers) must be logged to audit_ledger with user accountability
- Stock balances must be reconcilable from stock_movements history at any point in time (no balance drift)

## Clarifications

### Session 2026-01-21

**Q1: When a sale is paid with multiple line items for the same product, should the system create a single aggregated stock movement or separate movements per line?**
→ A: Create ONE stock movement per product per sale (aggregated). If sale has 3 lines with Product A (qty 2, 5, 3), system creates single movement: product_id=A, quantity=-10, movement_type=SALE, reference_id=sale_id. This reduces stock_movements record count and simplifies balance calculation. Movement stores aggregated quantity and weighted-average unit_cost across lines. Sale_line records preserve individual line details; stock movements are summary records.

**Q2: Should stock_balances table be updated in real-time with every stock movement, or recalculated on-demand from stock_movements history?**
→ A: Update stock_balances in real-time (eagerly maintained). Every stock movement triggers immediate balance update via SQL: `UPDATE stock_balances SET quantity_on_hand = quantity_on_hand + movement.quantity WHERE product_id = ? AND location_id = ?`. Balance table provides O(1) lookup for stock checks without scanning movement history. Reconciliation reports compare balance to SUM(stock_movements) to detect drift (should always match). Transaction ensures movement insert + balance update are atomic.

**Q3: When creating stock adjustments for shrinkage or damage, should the system require photographic evidence upload or only text reason codes?**
→ A: Text reason code mandatory, photo optional (Phase 1). Adjustments require: reason_code (dropdown: "Shrinkage", "Damage", "Expiry", "Count correction", "Other"), reason_notes (free text, required if > configured threshold like ₱5,000 value), supervisor_approval (if threshold exceeded). Photo upload field exists but optional - attachments stored as file_path reference. Phase 2 may add camera integration for mandatory photos. This balances fraud prevention with operational simplicity.

**Q4: How should the system handle cost of goods sold (COGS) calculation when multiple receiving batches exist with different unit costs (FIFO vs weighted average)?**
→ A: Use weighted-average cost method (simplified). When sale occurs, movement records unit_cost = current average cost from stock_balances.weighted_avg_cost. On receiving, update weighted_avg_cost = ((current_qty * current_avg_cost) + (new_qty * new_unit_cost)) / (current_qty + new_qty). Store per product per location. No batch/lot tracking in Phase 1. FIFO requires lot tracking (Phase 2). Weighted average is simpler, BIR-compliant, and sufficient for most retail.

**Q5: When transfer-in movement is received at destination location, should it automatically match and link to the transfer-out movement from source location?**
→ A: Yes, link via reference_id. Transfer workflow: 1) Source location creates TRANSFER_OUT movement (quantity=-10, reference_type=TRANSFER, reference_id=transfer_doc_id). 2) Destination location creates TRANSFER_IN movement (quantity=+10, same reference_id). Both movements share transfer_doc_id for traceability. Transfer document (separate table) tracks: from_location, to_location, status (PENDING, IN_TRANSIT, RECEIVED), items. Movements only created when transfer status changes to finalized states. This ensures audit trail linkage.

**Updated Functional Requirements:**

- **FR-031**: System MUST aggregate stock movements per product per transaction, creating single movement record for products with multiple lines
- **FR-032**: System MUST update stock_balances in real-time atomically with every stock movement within same transaction
- **FR-033**: System MUST require reason_code and reason_notes for stock adjustments, with optional photo_path field for evidence
- **FR-034**: System MUST use weighted-average cost method for COGS calculation, updating weighted_avg_cost in stock_balances on each receiving
- **FR-035**: System MUST link transfer movements via shared reference_id pointing to transfer document for audit trail

**Updated Key Entities:**

- **Stock Movement**: Added clarification: movements are aggregated per product per transaction; unit_cost uses weighted average from stock_balances
- **Stock Balance**: Added field: weighted_avg_cost DECIMAL(12,2) for COGS calculation; updated eagerly with every movement
- **Stock Adjustment**: Added fields: reason_code (enum), reason_notes (text), photo_path (optional), supervisor_approval_user_id

## References

This specification is based on authoritative documentation in the `.docs` directory per project constitution v1.1.0:

- **`.docs/05-workflows.md`** - Section 1.2 (Transaction boundaries: sale finalization creates stock_movements), Section 3 (Return workflow: RETURN movements), Section 7 (Receiving inventory workflow), Section 8 (Stock transfer workflow)
- **`.docs/03-data-model.md`** - Section 3.3 (Inventory: inventory_locations, stock_movements, stock_balances schema), Section 5.5 (Stock movements and balances DDL)
- **`.docs/01-requirements.md`** - Section 1.3 (Inventory: stock movements types, stock counts, low stock alerts)
- **`.docs/02-architecture.md`** - Section 4.2 (Inventory module: stock movements as source of truth)
