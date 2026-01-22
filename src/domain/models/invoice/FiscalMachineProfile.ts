/**
 * FiscalMachineProfile Domain Model
 *
 * Stores BIR registration metadata: PTU/ATP/MIN, supplier accreditation, TIN.
 * Required for invoice footer display and PTU card printing.
 *
 * @module domain/models/invoice
 */

export type AuthorizationType = 'ATP' | 'ATG' | 'PTU'

export interface FiscalMachineProfile {
  id: string // UUID
  storeId: string

  // BIR Registration Info
  tin: string // TIN with branch code (e.g., "123-456-789-000")
  registeredBusinessName: string // Legal business name
  registeredAddress: string // Full business address
  vatRegistered: boolean // true=VAT-registered, false=Non-VAT
  vatRate: number // VAT rate as decimal (e.g., 0.12 for 12%)

  // PTU/ATP/ATG Information
  authorizationType: AuthorizationType // ATP, ATG, or PTU
  ptuNumber?: string // Permit to Use number
  ptuDateIssued?: string // ISO8601 date
  atpNumber?: string // Authority to Print number
  atpDateIssued?: string // ISO8601 date
  atgControlNumber?: string // Authority to Generate control number
  min?: string // Machine Identification Number

  // Supplier/Printer Accreditation (for ATP)
  supplierName?: string // Accredited printer/supplier name
  supplierTin?: string // Supplier TIN
  supplierAddress?: string // Supplier address
  accreditationNumber?: string // BIR accreditation number
  accreditationDateIssued?: string // ISO8601 date
  accreditationValidUntil?: string // ISO8601 date

  // Status
  isActive: boolean

  // Timestamps
  createdAt: string // ISO8601
  updatedAt: string // ISO8601
}

export type CreateFiscalMachineProfileInput = Omit<
  FiscalMachineProfile,
  'id' | 'createdAt' | 'updatedAt'
>

export type UpdateFiscalMachineProfileInput = Partial<
  Omit<FiscalMachineProfile, 'id' | 'storeId' | 'createdAt' | 'updatedAt'>
>

/**
 * PTU Card Display Data
 * Formatted data for printing PTU card to post at cashier station
 */
export interface PTUCardData {
  // Store Information
  storeName: string
  storeAddress: string
  tin: string

  // PTU/ATP/ATG Details
  authorizationType: AuthorizationType
  authorizationNumber: string // PTU#, ATP#, or ATG Control#
  dateIssued: string
  min?: string

  // Supplier Information (for ATP)
  supplierName?: string
  supplierAccreditation?: string

  // Series Information
  activeSeriesCount: number
  seriesRanges: string[] // e.g., ["VAT-2026-00001 to 10000", "NONVAT-2026-00001 to 5000"]
}
