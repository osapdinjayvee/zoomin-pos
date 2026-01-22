/**
 * DeleteProductVariant Use Case
 *
 * Business logic for deleting a product variant.
 * Captures variant data for audit log before deletion.
 *
 * @module use-cases/catalog
 */

import { ProductVariantRepository } from '@/infrastructure/repositories'
import { AuditService } from '@/infrastructure/services/AuditService'

export interface DeleteProductVariantRequest {
  variantId: string
  reason?: string
}

export interface DeleteProductVariantResponse {
  success: boolean
  error?: string
}

export class DeleteProductVariant {
  private variantRepository: ProductVariantRepository
  private auditService?: AuditService

  constructor(variantRepository: ProductVariantRepository, auditService?: AuditService) {
    this.variantRepository = variantRepository
    this.auditService = auditService
  }

  async execute(request: DeleteProductVariantRequest): Promise<DeleteProductVariantResponse> {
    try {
      // Validate variant exists
      const variant = this.variantRepository.findById(request.variantId)
      if (!variant) {
        return {
          success: false,
          error: 'Variant not found',
        }
      }

      // Store variant details for audit log before deletion
      const variantData = {
        id: variant.id,
        productId: variant.productId,
        sku: variant.sku,
        name: variant.name,
        attributes: variant.attributes,
        price: variant.price,
        cost: variant.cost,
        barcode: variant.barcode,
      }

      // Delete variant
      await this.variantRepository.delete(request.variantId)

      // Audit logging
      if (this.auditService) {
        await this.auditService.logEvent({
          eventType: 'VARIANT_DELETED',
          entityType: 'product_variant',
          entityId: request.variantId,
          payload: {
            ...variantData,
            reason: request.reason,
          },
        })
      }

      return {
        success: true,
      }
    } catch (error) {
      console.error('DeleteProductVariant error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete variant',
      }
    }
  }
}
