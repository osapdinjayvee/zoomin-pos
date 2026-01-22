/**
 * CreateProductVariant Use Case
 *
 * Business logic for creating a new product variant.
 * Implements:
 * - T080: Variant combination validation (no duplicate size+color combos)
 * - T081: Variant SKU generation (base SKU + variant suffix)
 * - T082: Variant price override (default to base price, allow override)
 * - T083: Variant barcode assignment
 * - T086: Audit logging for variant operations
 *
 * @module use-cases/catalog
 */

import { ProductRepository, ProductVariantRepository } from '@/infrastructure/repositories'
import { AuditService } from '@/infrastructure/services/AuditService'
import type { ProductVariant } from '@/domain/models'

export interface CreateProductVariantRequest {
  productId: string
  name: string
  attributes: Record<string, string> // e.g., { size: "S", color: "Red" }
  sku?: string // Optional manual SKU, otherwise auto-generated
  price?: number // Optional price override (centavos)
  cost?: number // Optional cost override (centavos)
  barcode?: string // Optional variant barcode
  trackInventory?: boolean
}

export interface CreateProductVariantResponse {
  success: boolean
  variant?: ProductVariant
  error?: string
}

export class CreateProductVariant {
  private productRepository: ProductRepository
  private variantRepository: ProductVariantRepository
  private auditService?: AuditService

  constructor(
    productRepository: ProductRepository,
    variantRepository: ProductVariantRepository,
    auditService?: AuditService
  ) {
    this.productRepository = productRepository
    this.variantRepository = variantRepository
    this.auditService = auditService
  }

  async execute(request: CreateProductVariantRequest): Promise<CreateProductVariantResponse> {
    try {
      // Validate parent product exists
      const product = this.productRepository.findById(request.productId)
      if (!product) {
        return {
          success: false,
          error: 'Parent product not found',
        }
      }

      // Validate variant name
      if (!request.name || request.name.trim().length === 0) {
        return {
          success: false,
          error: 'Variant name is required',
        }
      }

      // Validate attributes
      if (!request.attributes || Object.keys(request.attributes).length === 0) {
        return {
          success: false,
          error: 'At least one variant attribute is required (e.g., size, color)',
        }
      }

      // T080: Check for duplicate attribute combination
      const existingVariant = this.variantRepository.findByAttributes(
        request.productId,
        request.attributes
      )
      if (existingVariant) {
        const attrStr = Object.entries(request.attributes)
          .map(([k, v]) => `${k}: ${v}`)
          .join(', ')
        return {
          success: false,
          error: `A variant with these attributes already exists: ${attrStr}`,
        }
      }

      // T081: Generate SKU if not provided (base SKU + variant suffix)
      const variantSku = request.sku || this.generateVariantSku(product.sku, request.attributes)

      // Check SKU uniqueness within product
      const existingSkuVariant = this.variantRepository.findBySku(request.productId, variantSku)
      if (existingSkuVariant) {
        return {
          success: false,
          error: `Variant SKU "${variantSku}" already exists for this product`,
        }
      }

      // T083: Validate barcode uniqueness if provided
      if (request.barcode) {
        const existingBarcodeVariant = this.variantRepository.findByBarcode(request.barcode)
        if (existingBarcodeVariant) {
          return {
            success: false,
            error: `Barcode "${request.barcode}" is already in use by another variant`,
          }
        }
      }

      // T082: Price override validation (must be >= 0 if provided)
      if (request.price !== undefined && request.price < 0) {
        return {
          success: false,
          error: 'Variant price must be non-negative',
        }
      }

      if (request.cost !== undefined && request.cost < 0) {
        return {
          success: false,
          error: 'Variant cost must be non-negative',
        }
      }

      // Create variant
      const variant = await this.variantRepository.create({
        productId: request.productId,
        sku: variantSku,
        name: request.name.trim(),
        attributes: request.attributes,
        price: request.price,
        cost: request.cost,
        barcode: request.barcode,
        trackInventory: request.trackInventory ?? false,
        isActive: true,
      })

      // T086: Audit logging
      if (this.auditService) {
        await this.auditService.logEvent({
          eventType: 'VARIANT_CREATED',
          entityType: 'product_variant',
          entityId: variant.id,
          payload: {
            productId: variant.productId,
            sku: variant.sku,
            name: variant.name,
            attributes: variant.attributes,
            price: variant.price,
            cost: variant.cost,
            barcode: variant.barcode,
          },
        })
      }

      return {
        success: true,
        variant,
      }
    } catch (error) {
      console.error('CreateProductVariant error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create variant',
      }
    }
  }

  /**
   * T081: Generate variant SKU from base SKU and attributes
   * Example: "TSHIRT" + { size: "S", color: "Red" } = "TSHIRT-S-RED"
   */
  private generateVariantSku(baseSku: string, attributes: Record<string, string>): string {
    const suffix = Object.values(attributes)
      .map((value) => value.toUpperCase().replace(/\s+/g, '-'))
      .join('-')

    return `${baseSku}-${suffix}`
  }
}
