/**
 * DeactivateProduct Use Case
 *
 * Business logic for deactivating a product (soft delete).
 * Implements:
 * - T094: Deactivation reason capture (discontinued, out_of_stock, recall, other)
 * - T095: Deactivation timestamp tracking
 * - T096: Audit logging for deactivation (PRODUCT_DEACTIVATED event)
 * - T093: Validation to prevent selling inactive products (enforced at sales register)
 *
 * @module use-cases/catalog
 */

import { ProductRepository } from '@/infrastructure/repositories'
import { AuditService } from '@/infrastructure/services/AuditService'
import type { Product } from '@/domain/models'

export type DeactivationReason = 'discontinued' | 'out_of_stock' | 'recall' | 'expired' | 'other'

export interface DeactivateProductRequest {
  productId: string
  reason: DeactivationReason
  notes?: string // Additional context for 'other' or any reason
}

export interface DeactivateProductResponse {
  success: boolean
  product?: Product
  error?: string
}

export class DeactivateProduct {
  private productRepository: ProductRepository
  private auditService?: AuditService

  constructor(productRepository: ProductRepository, auditService?: AuditService) {
    this.productRepository = productRepository
    this.auditService = auditService
  }

  async execute(request: DeactivateProductRequest): Promise<DeactivateProductResponse> {
    try {
      // Validate product exists
      const product = this.productRepository.findById(request.productId)
      if (!product) {
        return {
          success: false,
          error: 'Product not found',
        }
      }

      // Check if already inactive
      if (!product.isActive) {
        return {
          success: false,
          error: 'Product is already inactive',
        }
      }

      // T095: Set deactivation timestamp
      const now = new Date().toISOString()

      // Deactivate product with reason tracking (T094, T095)
      const deactivatedProduct = await this.productRepository.update(request.productId, {
        isActive: false,
        deactivatedAt: now,
        deactivationReason: request.reason,
      })

      // T096: Audit logging
      if (this.auditService) {
        await this.auditService.logEvent({
          eventType: 'PRODUCT_DEACTIVATED',
          entityType: 'product',
          entityId: product.id,
          payload: {
            sku: product.sku,
            name: product.name,
            reason: request.reason,
            notes: request.notes,
            deactivatedAt: now,
          },
        })
      }

      return {
        success: true,
        product: deactivatedProduct,
      }
    } catch (error) {
      console.error('DeactivateProduct error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to deactivate product',
      }
    }
  }
}
