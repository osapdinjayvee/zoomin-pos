/**
 * Pricing Domain Models
 *
 * Represents wholesale pricing entities: price lists, items, quantity tiers,
 * and customer-specific prices.
 *
 * @module domain/models
 */

// ============================================================================
// PRICE LIST
// ============================================================================

export interface PriceList {
  id: string // UUID
  storeId: string
  name: string // Display name (e.g., "Wholesale", "VIP")
  description?: string
  effectiveDateStart?: string // ISO8601 date
  effectiveDateEnd?: string // ISO8601 date
  isActive: boolean
  createdAt: string // ISO8601
  updatedAt: string // ISO8601
}

export type CreatePriceListInput = Omit<PriceList, 'id' | 'createdAt' | 'updatedAt'>

export type UpdatePriceListInput = Partial<
  Omit<PriceList, 'id' | 'storeId' | 'createdAt' | 'updatedAt'>
>

// ============================================================================
// PRICE LIST ITEM
// ============================================================================

export interface PriceListItem {
  id: string // UUID
  priceListId: string
  productId: string
  price: number // Centavos (e.g., 12345 = ₱123.45)
  createdAt: string // ISO8601
  updatedAt: string // ISO8601
}

export type CreatePriceListItemInput = Omit<PriceListItem, 'id' | 'createdAt' | 'updatedAt'>

export type UpdatePriceListItemInput = Pick<PriceListItem, 'price'>

// ============================================================================
// QUANTITY PRICE TIER
// ============================================================================

export interface QuantityTier {
  id: string // UUID
  productId: string
  priceListId?: string // NULL = applies to base retail
  minQuantity: number // Minimum quantity for this tier
  maxQuantity?: number // NULL = unlimited
  price: number // Price per unit in centavos
  createdAt: string // ISO8601
  updatedAt: string // ISO8601
}

export type CreateQuantityTierInput = Omit<QuantityTier, 'id' | 'createdAt' | 'updatedAt'>

export type UpdateQuantityTierInput = Partial<
  Omit<QuantityTier, 'id' | 'productId' | 'priceListId' | 'createdAt' | 'updatedAt'>
>

// ============================================================================
// CUSTOMER SPECIFIC PRICE
// ============================================================================

export interface CustomerPrice {
  id: string // UUID
  customerId: string
  productId: string
  price: number // Centavos
  validFrom?: string // ISO8601 date
  validUntil?: string // ISO8601 date
  createdAt: string // ISO8601
  updatedAt: string // ISO8601
  createdByUserId: string // Audit trail
}

export type CreateCustomerPriceInput = Omit<CustomerPrice, 'id' | 'createdAt' | 'updatedAt'>

export type UpdateCustomerPriceInput = Partial<
  Omit<CustomerPrice, 'id' | 'customerId' | 'productId' | 'createdAt' | 'updatedAt'>
>
