/**
 * Price Resolution Domain Models
 *
 * Represents the result of price resolution logic and pricing types.
 * Used by the pricing engine to determine final prices with precedence.
 *
 * @module domain/models
 */

// ============================================================================
// PRICING TYPE ENUM
// ============================================================================

/**
 * Indicates which pricing rule was applied to determine the final price.
 * Precedence order (highest to lowest):
 * 1. CUSTOMER_SPECIFIC - Customer-specific pricing agreement
 * 2. QUANTITY_BREAK - Quantity-based tier pricing
 * 3. PRICE_LIST - Customer's assigned price list
 * 4. RETAIL - Base retail price from product
 */
export enum PricingType {
  RETAIL = 'RETAIL',
  PRICE_LIST = 'PRICE_LIST',
  QUANTITY_BREAK = 'QUANTITY_BREAK',
  CUSTOMER_SPECIFIC = 'CUSTOMER_SPECIFIC',
}

// ============================================================================
// PRICE RESOLUTION RESULT
// ============================================================================

/**
 * Result of price resolution with breakdown and metadata.
 * Shows which pricing rule was applied and provides full transparency
 * for display, auditing, and reporting purposes.
 */
export interface PriceResolutionResult {
  /**
   * The final price to be charged (in centavos)
   */
  finalPrice: number

  /**
   * Which pricing rule was applied
   */
  pricingType: PricingType

  /**
   * Price list ID if PRICE_LIST or QUANTITY_BREAK pricing was applied
   */
  priceListId?: string

  /**
   * Price list name for display purposes
   */
  priceListName?: string

  /**
   * Quantity tier ID if QUANTITY_BREAK pricing was applied
   */
  quantityTierId?: string

  /**
   * Base retail price from product (for comparison)
   */
  basePrice: number

  /**
   * Detailed breakdown showing all pricing levels checked
   */
  breakdown: {
    /**
     * Base retail price from product catalog
     */
    base: number

    /**
     * Price list price (if customer has assigned price list)
     */
    priceListPrice?: number

    /**
     * Quantity tier price (if quantity meets tier threshold)
     */
    quantityPrice?: number

    /**
     * Customer-specific price (if custom agreement exists)
     */
    customerPrice?: number
  }
}

// ============================================================================
// PRICE RESOLUTION OPTIONS
// ============================================================================

/**
 * Input parameters for price resolution.
 * Determines which pricing rules to check and apply.
 */
export interface PriceResolutionOptions {
  /**
   * Product ID to resolve price for
   */
  productId: string

  /**
   * Customer ID (optional - if provided, checks customer-specific pricing and price lists)
   */
  customerId?: string

  /**
   * Quantity being purchased (used for quantity tier pricing)
   */
  quantity?: number

  /**
   * Price list ID (optional override - bypasses customer's default price list)
   */
  priceListId?: string

  /**
   * Effective date for price resolution (defaults to today)
   * Used to respect price list effective dates and customer price validity
   */
  effectiveDate?: Date
}
