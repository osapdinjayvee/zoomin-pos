/**
 * UpdateProductVariant Use Case
 *
 * Business logic for updating an existing product variant.
 * Validates changes and prevents duplicate attribute combinations.
 *
 * @module use-cases/catalog
 */

import { ProductVariantRepository } from '@/infrastructure/repositories'
import { AuditService } from '@/infrastructure/services/AuditService'
import type { ProductVariant } from '@/domain/models'

export interface UpdateProductVariantRequest {
  variantId: string
  name?: string
  attributes?: Record<string, string>
  sku?: string
  price?: number | null // null to remove override
  cost?: number | null // null to remove override
  barcode?: string | null // null to remove barcode
  trackInventory?: boolean
  isActive?: boolean
}

export interface UpdateProductVariantResponse {
  success: boolean
  variant?: ProductVariant
  error?: string
}

export class UpdateProductVariant {
  private variantRepository: ProductVariantRepository
  private auditService?: AuditService

  constructor(variantRepository: ProductVariantRepository, auditService?: AuditService) {
    this.variantRepository = variantRepository
    this.auditService = auditService
  }

  async execute(request: UpdateProductVariantRequest): Promise<UpdateProductVariantResponse> {
    try {
      // Validate variant exists
      const existingVariant = this.variantRepository.findById(request.variantId)
      if (!existingVariant) {
        return {
          success: false,
          error: 'Variant not found',
        }
      }

      // Validate name if provided
      if (request.name !== undefined && request.name.trim().length === 0) {
        return {
          success: false,
          error: 'Variant name cannot be empty',
        }
      }

      // Validate attributes if provided
      if (request.attributes !== undefined) {
        if (Object.keys(request.attributes).length === 0) {
          return {
            success: false,
            error: 'At least one variant attribute is required',
          }
        }

        // Check for duplicate attribute combination (excluding current variant)
        const existingAttrVariant = this.variantRepository.findByAttributes(
          existingVariant.productId,
          request.attributes
        )
        if (existingAttrVariant && existingAttrVariant.id !== request.variantId) {
          const attrStr = Object.entries(request.attributes)
            .map(([k, v]) => `${k}: ${v}`)
            .join(', ')
          return {
            success: false,
            error: `A variant with these attributes already exists: ${attrStr}`,
          }
        }
      }

      // Validate SKU uniqueness if provided
      if (request.sku !== undefined) {
        const existingSkuVariant = this.variantRepository.findBySku(
          existingVariant.productId,
          request.sku
        )
        if (existingSkuVariant && existingSkuVariant.id !== request.variantId) {
          return {
            success: false,
            error: `Variant SKU "${request.sku}" already exists for this product`,
          }
        }
      }

      // Validate barcode uniqueness if provided
      if (request.barcode !== undefined && request.barcode !== null) {
        const existingBarcodeVariant = this.variantRepository.findByBarcode(request.barcode)
        if (existingBarcodeVariant && existingBarcodeVariant.id !== request.variantId) {
          return {
            success: false,
            error: `Barcode "${request.barcode}" is already in use by another variant`,
          }
        }
      }

      // Validate price/cost if provided
      if (request.price !== undefined && request.price !== null && request.price < 0) {
        return {
          success: false,
          error: 'Variant price must be non-negative',
        }
      }

      if (request.cost !== undefined && request.cost !== null && request.cost < 0) {
        return {
          success: false,
          error: 'Variant cost must be non-negative',
        }
      }

      // Track changes for audit
      const changes: Record<string, any> = {}
      if (request.name !== undefined && request.name !== existingVariant.name) {
        changes.name = { from: existingVariant.name, to: request.name }
      }
      if (request.attributes !== undefined) {
        changes.attributes = { from: existingVariant.attributes, to: request.attributes }
      }
      if (request.sku !== undefined && request.sku !== existingVariant.sku) {
        changes.sku = { from: existingVariant.sku, to: request.sku }
      }
      if (request.price !== undefined && request.price !== existingVariant.price) {
        changes.price = { from: existingVariant.price, to: request.price }
      }
      if (request.cost !== undefined && request.cost !== existingVariant.cost) {
        changes.cost = { from: existingVariant.cost, to: request.cost }
      }
      if (request.barcode !== undefined && request.barcode !== existingVariant.barcode) {
        changes.barcode = { from: existingVariant.barcode, to: request.barcode }
      }

      // Update variant
      const variant = await this.variantRepository.update(request.variantId, {
        name: request.name?.trim(),
        attributes: request.attributes,
        sku: request.sku,
        price: request.price !== undefined ? request.price || undefined : undefined,
        cost: request.cost !== undefined ? request.cost || undefined : undefined,
        barcode: request.barcode !== undefined ? request.barcode || undefined : undefined,
        trackInventory: request.trackInventory,
        isActive: request.isActive,
      })

      // Audit logging
      if (this.auditService && Object.keys(changes).length > 0) {
        await this.auditService.logEvent({
          eventType: 'VARIANT_UPDATED',
          entityType: 'product_variant',
          entityId: variant.id,
          payload: {
            productId: variant.productId,
            changes,
          },
        })
      }

      return {
        success: true,
        variant,
      }
    } catch (error) {
      console.error('UpdateProductVariant error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update variant',
      }
    }
  }
}
