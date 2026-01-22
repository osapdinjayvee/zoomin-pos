/**
 * ReactivateProduct Use Case
 *
 * Business logic for reactivating a previously deactivated product.
 * Clears deactivation tracking fields and logs the reactivation event.
 *
 * @module use-cases/catalog
 */

import { ProductRepository } from '@/infrastructure/repositories'
import { AuditService } from '@/infrastructure/services/AuditService'
import type { Product } from '@/domain/models'

export interface ReactivateProductRequest {
  productId: string
  notes?: string // Optional notes about why product was reactivated
}

export interface ReactivateProductResponse {
  success: boolean
  product?: Product
  error?: string
}

export class ReactivateProduct {
  private productRepository: ProductRepository
  private auditService?: AuditService

  constructor(productRepository: ProductRepository, auditService?: AuditService) {
    this.productRepository = productRepository
    this.auditService = auditService
  }

  async execute(request: ReactivateProductRequest): Promise<ReactivateProductResponse> {
    try {
      // Validate product exists
      const product = this.productRepository.findById(request.productId)
      if (!product) {
        return {
          success: false,
          error: 'Product not found',
        }
      }

      // Check if already active
      if (product.isActive) {
        return {
          success: false,
          error: 'Product is already active',
        }
      }

      // Store previous deactivation info for audit
      const previousDeactivation = {
        deactivatedAt: product.deactivatedAt,
        deactivationReason: product.deactivationReason,
      }

      // Reactivate product and clear deactivation tracking
      const reactivatedProduct = await this.productRepository.update(request.productId, {
        isActive: true,
        deactivatedAt: undefined,
        deactivationReason: undefined,
      })

      // Audit logging
      if (this.auditService) {
        await this.auditService.logEvent({
          eventType: 'PRODUCT_REACTIVATED',
          entityType: 'product',
          entityId: product.id,
          payload: {
            sku: product.sku,
            name: product.name,
            notes: request.notes,
            previousDeactivation,
            reactivatedAt: new Date().toISOString(),
          },
        })
      }

      return {
        success: true,
        product: reactivatedProduct,
      }
    } catch (error) {
      console.error('ReactivateProduct error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to reactivate product',
      }
    }
  }
}
