/**
 * AddProductBarcode Use Case
 *
 * Business logic for adding a barcode to a product.
 * Validates barcode uniqueness and format.
 *
 * @module use-cases/catalog
 */

import { ProductRepository, ProductBarcodeRepository } from '@/infrastructure/repositories'
import type { ProductBarcode } from '@/domain/models'
import { AuditService } from '@/infrastructure/services/AuditService'

export interface AddProductBarcodeRequest {
  productId: string
  barcode: string
  barcodeType?: 'EAN13' | 'UPC' | 'CODE128' | 'QR' | 'INTERNAL'
  isPrimary?: boolean
}

export interface AddProductBarcodeResponse {
  success: boolean
  productBarcode?: ProductBarcode
  error?: string
}

export class AddProductBarcode {
  private productRepository: ProductRepository
  private barcodeRepository: ProductBarcodeRepository
  private auditService?: AuditService

  constructor(
    productRepository: ProductRepository,
    barcodeRepository: ProductBarcodeRepository,
    auditService?: AuditService
  ) {
    this.productRepository = productRepository
    this.barcodeRepository = barcodeRepository
    this.auditService = auditService
  }

  async execute(request: AddProductBarcodeRequest): Promise<AddProductBarcodeResponse> {
    try {
      // Validate product exists
      const product = this.productRepository.findById(request.productId)
      if (!product) {
        return {
          success: false,
          error: 'Product not found',
        }
      }

      // Validate barcode format
      const formatError = this.validateBarcodeFormat(request.barcode, request.barcodeType)
      if (formatError) {
        return {
          success: false,
          error: formatError,
        }
      }

      // Check barcode uniqueness (T048)
      const existingBarcode = this.barcodeRepository.findByBarcode(request.barcode)
      if (existingBarcode) {
        return {
          success: false,
          error: `Barcode "${request.barcode}" is already assigned to another product`,
        }
      }

      // If this is set as primary, unset other primary barcodes (T049)
      if (request.isPrimary) {
        const productBarcodes = this.barcodeRepository.findByProductId(request.productId)
        for (const existingBC of productBarcodes) {
          if (existingBC.isPrimary) {
            await this.barcodeRepository.update(existingBC.id, { isPrimary: false })
          }
        }
      }

      // Add barcode
      const productBarcode = await this.barcodeRepository.create({
        productId: request.productId,
        barcode: request.barcode,
        barcodeType: request.barcodeType || 'INTERNAL',
        isPrimary: request.isPrimary || false,
      })

      // Audit logging (T054)
      if (this.auditService) {
        await this.auditService.logEvent({
          eventType: 'BARCODE_ADDED',
          entityType: 'product_barcode',
          entityId: productBarcode.id,
          payload: {
            productId: request.productId,
            barcode: request.barcode,
            barcodeType: request.barcodeType,
            isPrimary: request.isPrimary,
          },
        })
      }

      return {
        success: true,
        productBarcode,
      }
    } catch (error) {
      console.error('AddProductBarcode error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add barcode',
      }
    }
  }

  /**
   * Validate barcode format based on type (T051)
   */
  private validateBarcodeFormat(
    barcode: string,
    barcodeType?: string
  ): string | null {
    if (!barcode || barcode.trim().length === 0) {
      return 'Barcode is required'
    }

    // EAN13 validation
    if (barcodeType === 'EAN13') {
      if (!/^\d{13}$/.test(barcode)) {
        return 'EAN13 barcode must be exactly 13 digits'
      }
      // EAN13 checksum validation
      if (!this.validateEAN13Checksum(barcode)) {
        return 'Invalid EAN13 checksum'
      }
    }

    // UPC validation
    if (barcodeType === 'UPC') {
      if (!/^\d{12}$/.test(barcode)) {
        return 'UPC barcode must be exactly 12 digits'
      }
    }

    // CODE128 validation (alphanumeric)
    if (barcodeType === 'CODE128') {
      if (barcode.length > 48) {
        return 'CODE128 barcode must be 48 characters or less'
      }
    }

    return null
  }

  /**
   * Validate EAN13 checksum
   */
  private validateEAN13Checksum(barcode: string): boolean {
    const digits = barcode.split('').map(Number)
    const checkDigit = digits[12]!

    let sum = 0
    for (let i = 0; i < 12; i++) {
      sum += digits[i]! * (i % 2 === 0 ? 1 : 3)
    }

    const calculatedCheck = (10 - (sum % 10)) % 10
    return calculatedCheck === checkDigit
  }
}
