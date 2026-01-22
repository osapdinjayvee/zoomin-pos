/**
 * InvoiceSeries Domain Model
 *
 * Represents an invoice series with sequential numbering configuration.
 * Each series is associated with an ATP/ATG authorization and has a defined range.
 *
 * @module domain/models/invoice
 */

import type { DocumentType, VATType } from './Invoice'

export interface InvoiceSeries {
  id: string // UUID
  storeId: string
  fiscalProfileId?: string

  // Series Configuration
  seriesName: string // Human-readable name
  seriesPrefix: string // Invoice number prefix (e.g., "VAT-2026-")
  documentType: DocumentType // INVOICE or OFFICIAL_RECEIPT
  vatType: VATType // VAT, NON_VAT, ZERO_RATED, VAT_EXEMPT

  // Numbering Range (from ATP/ATG authorization)
  startingNumber: number // First number in series (e.g., 1)
  endingNumber: number // Last authorized number (e.g., 10000)
  currentNumber: number // Next number to allocate

  // ATP/ATG Details
  atpNumber?: string // ATP authorization this series is under
  atpValidFrom?: string // ISO8601 date
  atpValidUntil?: string // ISO8601 date

  // Status & Stats
  isActive: boolean
  totalIssued: number // Count of issued invoices
  totalVoided: number // Count of voided invoices

  // Timestamps
  createdAt: string // ISO8601
  updatedAt: string // ISO8601
}

export type CreateInvoiceSeriesInput = Omit<
  InvoiceSeries,
  'id' | 'currentNumber' | 'totalIssued' | 'totalVoided' | 'createdAt' | 'updatedAt'
>

export type UpdateInvoiceSeriesInput = Partial<
  Omit<InvoiceSeries, 'id' | 'storeId' | 'currentNumber' | 'totalIssued' | 'totalVoided' | 'createdAt' | 'updatedAt'>
>

/**
 * Series with usage statistics for display
 */
export interface InvoiceSeriesWithStats extends InvoiceSeries {
  remainingNumbers: number // endingNumber - currentNumber + 1
  usagePercentage: number // (totalIssued / (endingNumber - startingNumber + 1)) * 100
  isNearingEnd: boolean // remainingNumbers < 100
}
