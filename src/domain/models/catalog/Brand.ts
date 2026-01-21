/**
 * Brand Domain Model
 *
 * Represents a product brand/manufacturer for organization and filtering.
 *
 * @module domain/models/catalog
 */

export interface Brand {
  id: string // UUID
  storeId: string
  name: string // Brand name (e.g., "Coca-Cola", "Nike")
  createdAt: string // ISO8601
  updatedAt: string // ISO8601
}

export type CreateBrandInput = Omit<Brand, 'id' | 'createdAt' | 'updatedAt'>

export type UpdateBrandInput = Partial<Omit<Brand, 'id' | 'storeId' | 'createdAt' | 'updatedAt'>>

/**
 * Brand with product count for display
 */
export interface BrandWithMetadata extends Brand {
  productCount?: number // Number of products with this brand
}
