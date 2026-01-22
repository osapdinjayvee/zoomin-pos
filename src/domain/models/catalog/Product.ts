/**
 * Product Domain Model
 *
 * Represents a product in the catalog with SKU, pricing, cost, and tax classification.
 * Products are the core sellable items in the POS system.
 *
 * @module domain/models/catalog
 */

export interface Product {
  id: string // UUID
  storeId: string
  sku: string // Store-unique identifier
  name: string
  description?: string
  categoryId?: string
  brandId?: string
  taxClassId: string // Required for tax calculation
  unit: string // Unit of measure: pc, kg, liter, box, etc.
  price: number // Selling price in centavos (₱100.50 = 10050)
  cost: number // Purchase cost in centavos
  isActive: boolean // true=active, false=deactivated
  deactivatedAt?: string // ISO8601 timestamp when deactivated (T095)
  deactivationReason?: string // Reason: discontinued, out_of_stock, recall, other (T094)
  createdAt: string // ISO8601
  updatedAt: string // ISO8601
}

export type CreateProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>

export type UpdateProductInput = Partial<
  Omit<Product, 'id' | 'storeId' | 'createdAt' | 'updatedAt'>
>

/**
 * Product with related data for display purposes
 */
export interface ProductWithRelations extends Product {
  categoryName?: string
  brandName?: string
  taxClassName?: string
  taxRate?: number
  barcodes?: string[] // List of associated barcodes
}
