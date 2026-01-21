/**
 * Category Domain Model
 *
 * Represents a hierarchical product category with unlimited depth support.
 * Categories can have parent-child relationships for organization.
 *
 * @module domain/models/catalog
 */

export interface Category {
  id: string // UUID
  storeId: string
  name: string
  parentId?: string // NULL for root categories
  createdAt: string // ISO8601
  updatedAt: string // ISO8601
}

export type CreateCategoryInput = Omit<Category, 'id' | 'createdAt' | 'updatedAt'>

export type UpdateCategoryInput = Partial<
  Omit<Category, 'id' | 'storeId' | 'createdAt' | 'updatedAt'>
>

/**
 * Category with hierarchical metadata for display
 */
export interface CategoryWithMetadata extends Category {
  parentName?: string
  level: number // Hierarchy depth: 0 for root, 1 for child, etc.
  path: string[] // Full path of category names: ["Electronics", "Computers", "Laptops"]
  productCount?: number // Number of products in this category
  children?: CategoryWithMetadata[] // Nested children for tree display
}
