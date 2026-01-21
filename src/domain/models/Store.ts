/**
 * Store Domain Model
 *
 * Represents a physical store/branch location with BIR compliance fields.
 *
 * @module domain/models
 */

export interface Store {
  id: string // UUID
  storeName: string
  businessName: string // Legal name for BIR
  tin: string // Tax Identification Number
  branchCode?: string // BIR branch code (e.g., "000", "001")
  address: string
  city: string
  postalCode?: string
  phone?: string
  email?: string
  vatRegistered: boolean // true = VAT-registered, false = non-VAT
  vatRate: number // Percentage (default 12)
  createdAt: string // ISO8601
  updatedAt: string // ISO8601
}

export type CreateStoreInput = Omit<Store, 'id' | 'createdAt' | 'updatedAt'>
