/**
 * CreateProduct Use Case
 *
 * Business logic for creating a new product.
 * Validates input data and creates product record.
 *
 * @module use-cases/catalog
 */

import { ProductRepository } from '@/infrastructure/repositories'
import type { Product, CreateProductInput } from '@/domain/models'
import { AuditService } from '@/infrastructure/services/AuditService'

export interface CreateProductRequest {
  storeId: string
  sku: string
  name: string
  description?: string
  categoryId?: string
  brandId?: string
  taxClassId: string
  unit: string
  price: number
  cost: number
  isActive?: boolean
}

export interface CreateProductResponse {
  success: boolean
  product?: Product
  error?: string
}

export class CreateProduct {
  private productRepository: ProductRepository
  private auditService?: AuditService

  constructor(productRepository: ProductRepository, auditService?: AuditService) {
    this.productRepository = productRepository
    this.auditService = auditService
  }

  async execute(request: CreateProductRequest): Promise<CreateProductResponse> {
    try {
      // Validate input
      const validationError = this.validateInput(request)
      if (validationError) {
        return {
          success: false,
          error: validationError,
        }
      }

      // Check if SKU already exists
      const existingProduct = this.productRepository.findBySku(request.storeId, request.sku)
      if (existingProduct) {
        return {
          success: false,
          error: `SKU "${request.sku}" already exists`,
        }
      }

      // Create product
      const input: CreateProductInput = {
        storeId: request.storeId,
        sku: request.sku,
        name: request.name,
        description: request.description,
        categoryId: request.categoryId,
        brandId: request.brandId,
        taxClassId: request.taxClassId,
        unit: request.unit || 'pc',
        price: request.price,
        cost: request.cost || 0,
        isActive: request.isActive !== undefined ? request.isActive : true,
      }

      const product = await this.productRepository.create(input)

      // Audit logging (T037)
      if (this.auditService) {
        await this.auditService.logEvent({
          eventType: 'PRODUCT_CREATED',
          entityType: 'product',
          entityId: product.id,
          payload: {
            sku: product.sku,
            name: product.name,
            price: product.price,
            cost: product.cost,
            taxClassId: product.taxClassId,
            categoryId: product.categoryId,
            brandId: product.brandId,
          },
        })
      }

      return {
        success: true,
        product,
      }
    } catch (error) {
      console.error('CreateProduct error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create product',
      }
    }
  }

  private validateInput(request: CreateProductRequest): string | null {
    if (!request.storeId) return 'Store ID is required'
    if (!request.sku || request.sku.trim().length === 0) return 'SKU is required'
    if (!request.name || request.name.trim().length === 0) return 'Product name is required'
    if (!request.taxClassId) return 'Tax class is required'
    if (request.price === undefined || request.price < 0) return 'Price must be non-negative'
    if (request.cost !== undefined && request.cost < 0) return 'Cost must be non-negative'

    return null
  }
}
