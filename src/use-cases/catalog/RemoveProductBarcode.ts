/**
 * RemoveProductBarcode Use Case
 *
 * Business logic for removing a barcode from a product.
 * Prevents removal of the last barcode if product has multiple.
 *
 * @module use-cases/catalog
 */

import { ProductBarcodeRepository } from '@/infrastructure/repositories'
import { AuditService } from '@/infrastructure/services/AuditService'

export interface RemoveProductBarcodeRequest {
  barcodeId: string
  reason?: string
}

export interface RemoveProductBarcodeResponse {
  success: boolean
  error?: string
}

export class RemoveProductBarcode {
  private barcodeRepository: ProductBarcodeRepository
  private auditService?: AuditService

  constructor(barcodeRepository: ProductBarcodeRepository, auditService?: AuditService) {
    this.barcodeRepository = barcodeRepository
    this.auditService = auditService
  }

  async execute(request: RemoveProductBarcodeRequest): Promise<RemoveProductBarcodeResponse> {
    try {
      // Validate barcode exists
      const barcode = this.barcodeRepository.findById(request.barcodeId)
      if (!barcode) {
        return {
          success: false,
          error: 'Barcode not found',
        }
      }

      // Get all barcodes for this product
      const productBarcodes = this.barcodeRepository.findByProductId(barcode.productId)

      // Prevent removal of last barcode (optional business rule)
      if (productBarcodes.length === 1) {
        return {
          success: false,
          error: 'Cannot remove the last barcode from a product',
        }
      }

      // Store barcode details for audit log before deletion
      const barcodeData = {
        id: barcode.id,
        productId: barcode.productId,
        barcode: barcode.barcode,
        barcodeType: barcode.barcodeType,
        isPrimary: barcode.isPrimary,
      }

      // If removing primary barcode, set another one as primary
      if (barcode.isPrimary && productBarcodes.length > 1) {
        const newPrimary = productBarcodes.find((bc) => bc.id !== request.barcodeId)
        if (newPrimary) {
          await this.barcodeRepository.update(newPrimary.id, { isPrimary: true })
        }
      }

      // Remove barcode
      await this.barcodeRepository.delete(request.barcodeId)

      // Audit logging (T054)
      if (this.auditService) {
        await this.auditService.logEvent({
          eventType: 'BARCODE_REMOVED',
          entityType: 'product_barcode',
          entityId: request.barcodeId,
          payload: {
            ...barcodeData,
            reason: request.reason,
          },
        })
      }

      return {
        success: true,
      }
    } catch (error) {
      console.error('RemoveProductBarcode error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to remove barcode',
      }
    }
  }
}
