/**
 * TaxClass Domain Model
 *
 * Represents a tax classification for products to support BIR tax compliance.
 * Examples: VAT 12%, VAT-Exempt, Zero-Rated, Non-VAT
 *
 * @module domain/models/catalog
 */

export type TaxClassCode = 'VAT' | 'VAT_EXEMPT' | 'ZERO_RATED' | 'NON_VAT'

export interface TaxClass {
  id: string // UUID
  storeId: string
  code: TaxClassCode // Machine-readable identifier
  rate: number // Tax rate as decimal: 0.12 for 12% VAT
  displayName: string // Human-readable: "VAT 12%", "VAT Exempt"
  createdAt: string // ISO8601
  updatedAt: string // ISO8601
}

export type CreateTaxClassInput = Omit<TaxClass, 'id' | 'createdAt' | 'updatedAt'>

export type UpdateTaxClassInput = Partial<
  Omit<TaxClass, 'id' | 'storeId' | 'code' | 'createdAt' | 'updatedAt'>
>

/**
 * Helper to calculate tax amount from a price
 */
export function calculateTaxAmount(price: number, taxClass: TaxClass): number {
  return Math.round(price * taxClass.rate)
}

/**
 * Helper to get price including tax
 */
export function getPriceWithTax(price: number, taxClass: TaxClass): number {
  return price + calculateTaxAmount(price, taxClass)
}
