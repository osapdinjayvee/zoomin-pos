/**
 * Invoice Domain Model
 *
 * Represents a BIR-compliant invoice or official receipt.
 * All invoices are IMMUTABLE after issuance - no updates allowed.
 * Contains all legally required fields for Philippine tax compliance.
 *
 * @module domain/models/invoice
 */

export type DocumentType = 'INVOICE' | 'OFFICIAL_RECEIPT'
export type VATType = 'VAT' | 'NON_VAT' | 'ZERO_RATED' | 'VAT_EXEMPT'
export type InvoiceStatus = 'ISSUED' | 'VOIDED' | 'REFUNDED'

/**
 * Main Invoice Entity
 * IMMUTABLE - cannot be modified after issuance
 */
export interface Invoice {
  id: string // UUID
  storeId: string
  seriesId: string

  // Invoice Identification
  invoiceNumber: string // Full formatted number (e.g., "VAT-2026-00001")
  documentType: DocumentType
  vatType: VATType

  // Transaction Date & Time
  transactionDate: string // ISO8601 date
  transactionTime: string // ISO8601 time

  // Seller Information (snapshotted from fiscal profile)
  sellerTin: string // TIN with branch code
  sellerBusinessName: string
  sellerAddress: string

  // Buyer Information (optional for B2B sales)
  buyerName?: string
  buyerTin?: string
  buyerAddress?: string
  buyerBusinessStyle?: string

  // PTU/ATP/MIN Snapshot
  ptuNumber?: string
  ptuDateIssued?: string
  min?: string
  atpNumber?: string

  // Supplier/Accreditation Snapshot
  supplierName?: string
  supplierTin?: string
  supplierAddress?: string
  accreditationNumber?: string

  // Amounts (all in centavos)
  subtotalAmount: number // Before tax
  vatAmount: number // VAT amount
  vatExemptAmount: number // VAT-exempt sales
  zeroRatedAmount: number // Zero-rated sales
  totalAmount: number // Grand total

  // VAT Rate Snapshot
  vatRate: number // e.g., 0.12 for 12%

  // Status & Lifecycle
  status: InvoiceStatus
  voidedAt?: string // ISO8601 timestamp
  voidedBy?: string // User ID
  voidReason?: string

  // References
  saleId?: string // Reference to sale transaction
  refundOfInvoiceId?: string // If refund, reference to original

  // Metadata
  createdAt: string // ISO8601
  createdBy: string // User ID
}

/**
 * Invoice Line Item
 * Product snapshot at transaction time (immutable)
 */
export interface InvoiceLine {
  id: string // UUID
  invoiceId: string

  // Line Item Identification
  lineNumber: number // Sequential: 1, 2, 3, ...

  // Product Snapshot (captured at transaction time)
  productId?: string // Reference (may be null if product deleted)
  productSku: string // Snapshot
  productName: string // Snapshot
  productDescription?: string

  // Quantity & Unit
  quantity: number
  unit: string // pc, kg, liter, etc.

  // Pricing (all in centavos, snapshotted)
  unitPrice: number // Before tax
  lineSubtotal: number // quantity * unitPrice
  discountAmount: number
  lineTotal: number // After discount

  // Tax Information (snapshotted)
  taxClassId?: string
  taxRate: number // e.g., 0.12
  vatAmount: number
  vatType: VATType

  // Timestamp
  createdAt: string // ISO8601
}

/**
 * Input for creating an invoice
 */
export type CreateInvoiceInput = Omit<
  Invoice,
  'id' | 'invoiceNumber' | 'status' | 'createdAt'
> & {
  lines: Omit<InvoiceLine, 'id' | 'invoiceId' | 'createdAt'>[]
}

/**
 * Invoice with lines for display
 */
export interface InvoiceWithLines extends Invoice {
  lines: InvoiceLine[]
}

/**
 * Invoice summary for list views
 */
export interface InvoiceSummary {
  id: string
  invoiceNumber: string
  documentType: DocumentType
  vatType: VATType
  transactionDate: string
  buyerName?: string
  totalAmount: number
  status: InvoiceStatus
  createdBy: string
}
