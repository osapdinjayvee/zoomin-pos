/**
 * eSales Journal Formatter
 *
 * Formats invoice data into BIR-compliant eSales Journal CSV format.
 * Required for Philippine tax reporting and compliance.
 *
 * Format based on BIR Revenue Regulations for electronic sales reporting.
 *
 * @module utils
 */

import type { InvoiceWithLines } from '@/domain/models/invoice/Invoice'

export interface ESalesJournalRow {
  // Transaction Details
  transactionDate: string // YYYY-MM-DD
  invoiceNumber: string
  documentType: string // INVOICE or OFFICIAL_RECEIPT

  // Seller Information
  sellerTin: string
  sellerBusinessName: string
  sellerAddress: string

  // Buyer Information
  buyerName: string
  buyerTin: string
  buyerAddress: string

  // Amounts (in pesos, not centavos)
  grossSales: string // Total before VAT
  vatableSales: string // Net amount subject to VAT
  vatAmount: string // VAT amount
  vatExemptSales: string // VAT-exempt amount
  zeroRatedSales: string // Zero-rated amount
  totalSales: string // Grand total

  // Additional Info
  vatRate: string // e.g., "12%"
  status: string // ISSUED, VOIDED, REFUNDED
}

/**
 * Convert centavos to pesos string with 2 decimal places
 */
function formatPesos(centavos: number): string {
  const pesos = centavos / 100
  return pesos.toFixed(2)
}

/**
 * Format single invoice for eSales Journal
 */
export function formatInvoiceForESales(invoice: InvoiceWithLines): ESalesJournalRow {
  return {
    // Transaction Details
    transactionDate: invoice.transactionDate,
    invoiceNumber: invoice.invoiceNumber,
    documentType: invoice.documentType,

    // Seller Information
    sellerTin: invoice.sellerTin,
    sellerBusinessName: invoice.sellerBusinessName,
    sellerAddress: invoice.sellerAddress,

    // Buyer Information
    buyerName: invoice.buyerName || '',
    buyerTin: invoice.buyerTin || '',
    buyerAddress: invoice.buyerAddress || '',

    // Amounts
    grossSales: formatPesos(invoice.subtotalAmount),
    vatableSales: formatPesos(invoice.subtotalAmount),
    vatAmount: formatPesos(invoice.vatAmount),
    vatExemptSales: formatPesos(invoice.vatExemptAmount),
    zeroRatedSales: formatPesos(invoice.zeroRatedAmount),
    totalSales: formatPesos(invoice.totalAmount),

    // Additional Info
    vatRate: `${(invoice.vatRate * 100).toFixed(0)}%`,
    status: invoice.status,
  }
}

/**
 * Generate CSV header row for eSales Journal
 */
export function getESalesCSVHeader(): string {
  return [
    'Transaction Date',
    'Invoice Number',
    'Document Type',
    'Seller TIN',
    'Seller Business Name',
    'Seller Address',
    'Buyer Name',
    'Buyer TIN',
    'Buyer Address',
    'Gross Sales',
    'Vatable Sales',
    'VAT Amount',
    'VAT-Exempt Sales',
    'Zero-Rated Sales',
    'Total Sales',
    'VAT Rate',
    'Status',
  ].join(',')
}

/**
 * Convert eSales row to CSV string
 */
export function formatESalesRowToCSV(row: ESalesJournalRow): string {
  // Escape fields that may contain commas or quotes
  const escape = (value: string): string => {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`
    }
    return value
  }

  return [
    row.transactionDate,
    row.invoiceNumber,
    row.documentType,
    row.sellerTin,
    escape(row.sellerBusinessName),
    escape(row.sellerAddress),
    escape(row.buyerName),
    row.buyerTin,
    escape(row.buyerAddress),
    row.grossSales,
    row.vatableSales,
    row.vatAmount,
    row.vatExemptSales,
    row.zeroRatedSales,
    row.totalSales,
    row.vatRate,
    row.status,
  ].join(',')
}

/**
 * Generate complete eSales Journal CSV from invoices
 */
export function generateESalesCSV(invoices: InvoiceWithLines[]): string {
  const rows: string[] = []

  // Add header
  rows.push(getESalesCSVHeader())

  // Add data rows
  for (const invoice of invoices) {
    const row = formatInvoiceForESales(invoice)
    rows.push(formatESalesRowToCSV(row))
  }

  return rows.join('\n')
}

/**
 * Generate eSales Journal filename
 * Format: eSales_YYYYMMDD_YYYYMMDD.csv (start date to end date)
 */
export function generateESalesFilename(startDate: string, endDate: string): string {
  const formatDate = (dateStr: string) => dateStr.replace(/-/g, '')
  return `eSales_${formatDate(startDate)}_${formatDate(endDate)}.csv`
}

/**
 * Download eSales CSV file
 */
export function downloadESalesCSV(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')

  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', filename)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }
}
