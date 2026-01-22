/**
 * ProductVariant Domain Model
 *
 * Represents a product variant (e.g., size, color, packaging variations).
 * Variants share base product data but have unique SKU, price, and barcode.
 *
 * Examples:
 * - T-Shirt: Small/Red, Medium/Blue, Large/Black
 * - Coca-Cola: 500ml, 1L, 1.5L
 * - Phone: 64GB, 128GB, 256GB
 *
 * @module domain/models/catalog
 */

export interface ProductVariant {
  id: string // UUID
  productId: string // Parent product reference
  sku: string // Variant-specific SKU (e.g., TSHIRT-S-RED)
  name: string // Variant display name (e.g., "Small / Red")

  // Variant attributes (flexible key-value pairs)
  attributes: Record<string, string> // e.g., { size: "S", color: "Red" }

  // Optional variant-specific overrides
  price?: number // Override price in centavos (uses parent price if null)
  cost?: number // Override cost in centavos (uses parent cost if null)
  barcode?: string // Variant-specific barcode

  // Inventory tracking (optional)
  trackInventory: boolean // true=track separately, false=use parent

  // Status
  isActive: boolean // true=active, false=deactivated

  // Timestamps
  createdAt: string // ISO8601
  updatedAt: string // ISO8601
}

export type CreateProductVariantInput = Omit<ProductVariant, 'id' | 'createdAt' | 'updatedAt'>

export type UpdateProductVariantInput = Partial<
  Omit<ProductVariant, 'id' | 'productId' | 'createdAt' | 'updatedAt'>
>

/**
 * ProductVariant with parent product data for display
 */
export interface ProductVariantWithProduct extends ProductVariant {
  productName: string
  productSku: string
  categoryName?: string
  brandName?: string

  // Effective price/cost (uses override or falls back to parent)
  effectivePrice: number
  effectiveCost: number
}

/**
 * Variant attribute definition for UI configuration
 * Example: { attributeName: "Size", values: ["S", "M", "L", "XL"] }
 */
export interface VariantAttributeDefinition {
  attributeName: string
  values: string[]
  displayOrder: number
}