/**
 * FindProductByBarcode Use Case
 *
 * Business logic for finding a product by scanning its barcode.
 * Used in sales register workflow for quick product lookup.
 *
 * @module use-cases/catalog
 */

import { ProductRepository, ProductBarcodeRepository } from '@/infrastructure/repositories'
import type { ProductWithRelations } from '@/domain/models'

export interface FindProductByBarcodeRequest {
  barcode: string
  storeId: string
  includeInactive?: boolean
}

export interface FindProductByBarcodeResponse {
  success: boolean
  product?: ProductWithRelations
  error?: string
  warning?: string
}

export class FindProductByBarcode {
  private productRepository: ProductRepository
  private barcodeRepository: ProductBarcodeRepository

  constructor(productRepository: ProductRepository, barcodeRepository: ProductBarcodeRepository) {
    this.productRepository = productRepository
    this.barcodeRepository = barcodeRepository
  }

  async execute(request: FindProductByBarcodeRequest): Promise<FindProductByBarcodeResponse> {
    try {
      // Find barcode entry
      const barcodeEntry = this.barcodeRepository.findByBarcode(request.barcode)

      if (!barcodeEntry) {
        return {
          success: false,
          error: `No product found with barcode "${request.barcode}"`,
        }
      }

      // Find product
      const product = this.productRepository.findByIdWithRelations(barcodeEntry.productId)

      if (!product) {
        return {
          success: false,
          error: 'Product not found',
        }
      }

      // Verify product belongs to correct store
      if (product.storeId !== request.storeId) {
        return {
          success: false,
          error: 'Product belongs to a different store',
        }
      }

      // Check if product is inactive (T093)
      if (!product.isActive && !request.includeInactive) {
        return {
          success: false,
          error: `Product "${product.name}" is inactive and cannot be sold`,
          warning: 'This product has been deactivated',
        }
      }

      return {
        success: true,
        product,
        warning: !product.isActive ? 'This product is currently inactive' : undefined,
      }
    } catch (error) {
      console.error('FindProductByBarcode error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to find product',
      }
    }
  }

  /**
   * Quick barcode lookup for autocomplete/search
   */
  async searchByBarcode(barcode: string, storeId: string): Promise<ProductWithRelations[]> {
    try {
      const barcodes = this.barcodeRepository.searchBarcodes(barcode, 10)

      const products: ProductWithRelations[] = []
      for (const bc of barcodes) {
        const product = this.productRepository.findByIdWithRelations(bc.productId)
        if (product && product.storeId === storeId && product.isActive) {
          products.push(product)
        }
      }

      return products
    } catch (error) {
      console.error('SearchByBarcode error:', error)
      return []
    }
  }
}
