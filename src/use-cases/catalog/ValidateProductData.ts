/**
 * ValidateProductData Use Case
 *
 * Validates product data for creation or update.
 * Provides detailed validation feedback.
 *
 * @module use-cases/catalog
 */

import { ProductRepository, TaxClassRepository } from '@/infrastructure/repositories'

export interface ValidationRule {
  field: string
  message: string
}

export interface ValidateProductDataRequest {
  storeId: string
  sku: string
  name: string
  price: number
  cost?: number
  taxClassId: string
  existingProductId?: string // For updates - skip SKU check for this product
}

export interface ValidateProductDataResponse {
  isValid: boolean
  errors: ValidationRule[]
  warnings: ValidationRule[]
}

export class ValidateProductData {
  private productRepository: ProductRepository
  private taxClassRepository: TaxClassRepository

  constructor(
    productRepository: ProductRepository,
    taxClassRepository: TaxClassRepository
  ) {
    this.productRepository = productRepository
    this.taxClassRepository = taxClassRepository
  }

  execute(request: ValidateProductDataRequest): ValidateProductDataResponse {
    const errors: ValidationRule[] = []
    const warnings: ValidationRule[] = []

    // Required field validations
    if (!request.storeId || request.storeId.trim().length === 0) {
      errors.push({ field: 'storeId', message: 'Store ID is required' })
    }

    if (!request.sku || request.sku.trim().length === 0) {
      errors.push({ field: 'sku', message: 'SKU is required' })
    } else {
      // SKU format validation
      if (request.sku.length > 50) {
        errors.push({ field: 'sku', message: 'SKU must be 50 characters or less' })
      }

      // Check SKU uniqueness
      const existingProduct = this.productRepository.findBySku(request.storeId, request.sku)
      if (existingProduct && existingProduct.id !== request.existingProductId) {
        errors.push({
          field: 'sku',
          message: `SKU "${request.sku}" is already used by another product`,
        })
      }
    }

    if (!request.name || request.name.trim().length === 0) {
      errors.push({ field: 'name', message: 'Product name is required' })
    } else if (request.name.length > 200) {
      errors.push({ field: 'name', message: 'Product name must be 200 characters or less' })
    }

    // Price validations
    if (request.price === undefined || request.price === null) {
      errors.push({ field: 'price', message: 'Price is required' })
    } else if (request.price < 0) {
      errors.push({ field: 'price', message: 'Price must be non-negative' })
    } else if (request.price === 0) {
      warnings.push({ field: 'price', message: 'Price is set to zero' })
    }

    // Cost validations
    if (request.cost !== undefined && request.cost !== null) {
      if (request.cost < 0) {
        errors.push({ field: 'cost', message: 'Cost must be non-negative' })
      }

      // Margin warning: price < cost
      if (request.price < request.cost) {
        warnings.push({
          field: 'price',
          message: `Price (₱${(request.price / 100).toFixed(2)}) is less than cost (₱${(request.cost / 100).toFixed(2)}). This will result in a loss.`,
        })
      }
    }

    // Tax class validation
    if (!request.taxClassId || request.taxClassId.trim().length === 0) {
      errors.push({ field: 'taxClassId', message: 'Tax class is required' })
    } else {
      const taxClass = this.taxClassRepository.findById(request.taxClassId)
      if (!taxClass) {
        errors.push({ field: 'taxClassId', message: 'Invalid tax class selected' })
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    }
  }

  /**
   * Quick validation for SKU uniqueness only
   */
  validateSkuUniqueness(storeId: string, sku: string, existingProductId?: string): boolean {
    const existingProduct = this.productRepository.findBySku(storeId, sku)
    return !existingProduct || existingProduct.id === existingProductId
  }

  /**
   * Quick validation for price/cost margin
   */
  validateMargin(price: number, cost: number): { isValid: boolean; margin: number } {
    const margin = price - cost
    const marginPercent = cost > 0 ? (margin / cost) * 100 : 0

    return {
      isValid: margin >= 0,
      margin: marginPercent,
    }
  }
}
