/**
 * UpdateProduct Use Case
 *
 * Business logic for updating an existing product.
 * Validates input data and updates product record.
 *
 * @module use-cases/catalog
 */

import { ProductRepository } from '@/infrastructure/repositories'
import type { Product, UpdateProductInput } from '@/domain/models'
import { AuditService } from '@/infrastructure/services/AuditService'

export interface UpdateProductRequest {
  id: string
  sku?: string
  name?: string
  description?: string
  categoryId?: string
  brandId?: string
  taxClassId?: string
  unit?: string
  price?: number
  cost?: number
  isActive?: boolean
}

export interface UpdateProductResponse {
  success: boolean
  product?: Product
  error?: string
}

export class UpdateProduct {
  private productRepository: ProductRepository
  private auditService?: AuditService

  constructor(productRepository: ProductRepository, auditService?: AuditService) {
    this.productRepository = productRepository
    this.auditService = auditService
  }

  async execute(request: UpdateProductRequest): Promise<UpdateProductResponse> {
    try {
      // Check if product exists
      const existingProduct = this.productRepository.findById(request.id)
      if (!existingProduct) {
        return {
          success: false,
          error: 'Product not found',
        }
      }

      // Validate input
      const validationError = this.validateInput(request)
      if (validationError) {
        return {
          success: false,
          error: validationError,
        }
      }

      // Check SKU uniqueness if SKU is being changed
      if (request.sku && request.sku !== existingProduct.sku) {
        const skuExists = this.productRepository.findBySku(existingProduct.storeId, request.sku)
        if (skuExists) {
          return {
            success: false,
            error: `SKU "${request.sku}" already exists`,
          }
        }
      }

      // Build update input
      const input: UpdateProductInput = {}

      if (request.sku !== undefined) input.sku = request.sku
      if (request.name !== undefined) input.name = request.name
      if (request.description !== undefined) input.description = request.description
      if (request.categoryId !== undefined) input.categoryId = request.categoryId
      if (request.brandId !== undefined) input.brandId = request.brandId
      if (request.taxClassId !== undefined) input.taxClassId = request.taxClassId
      if (request.unit !== undefined) input.unit = request.unit
      if (request.price !== undefined) input.price = request.price
      if (request.cost !== undefined) input.cost = request.cost
      if (request.isActive !== undefined) input.isActive = request.isActive

      // Update product
      const product = await this.productRepository.update(request.id, input)

      // Audit logging (T038)
      if (this.auditService) {
        await this.auditService.logEvent({
          eventType: 'PRODUCT_UPDATED',
          entityType: 'product',
          entityId: product.id,
          payload: {
            before: {
              sku: existingProduct.sku,
              name: existingProduct.name,
              price: existingProduct.price,
              cost: existingProduct.cost,
            },
            after: input,
            changes: Object.keys(input),
          },
        })
      }

      return {
        success: true,
        product,
      }
    } catch (error) {
      console.error('UpdateProduct error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update product',
      }
    }
  }

  private validateInput(request: UpdateProductRequest): string | null {
    if (request.sku !== undefined && request.sku.trim().length === 0) {
      return 'SKU cannot be empty'
    }
    if (request.name !== undefined && request.name.trim().length === 0) {
      return 'Product name cannot be empty'
    }
    if (request.price !== undefined && request.price < 0) {
      return 'Price must be non-negative'
    }
    if (request.cost !== undefined && request.cost < 0) {
      return 'Cost must be non-negative'
    }

    return null
  }
}
