/**
 * useProductVariants Composable
 *
 * Provides reactive state management for product variant operations.
 * Integrates variant creation, updates, deletion, and listing.
 *
 * @module composables
 */

import { ref, computed, type Ref } from 'vue'
import type { ProductVariant, ProductVariantWithProduct } from '@/domain/models'
import { ProductRepository, ProductVariantRepository } from '@/infrastructure/repositories'
import {
  CreateProductVariant,
  UpdateProductVariant,
  DeleteProductVariant,
} from '@/use-cases/catalog'
import { AuditService } from '@/infrastructure/services/AuditService'

export interface UseProductVariantsOptions {
  productId: string
  storeId: string
}

export interface VariantFormData {
  name: string
  attributes: Record<string, string>
  sku?: string
  price?: number | null
  cost?: number | null
  barcode?: string
  trackInventory?: boolean
}

export function useProductVariants(options: UseProductVariantsOptions) {
  // Repositories
  const productRepository = new ProductRepository()
  const variantRepository = new ProductVariantRepository()
  const auditService = new AuditService(options.storeId)

  // Use-cases
  const createVariantUseCase = new CreateProductVariant(
    productRepository,
    variantRepository,
    auditService
  )
  const updateVariantUseCase = new UpdateProductVariant(variantRepository, auditService)
  const deleteVariantUseCase = new DeleteProductVariant(variantRepository, auditService)

  // State
  const variants: Ref<ProductVariantWithProduct[]> = ref([])
  const isLoading = ref(false)
  const isSaving = ref(false)
  const error: Ref<string | null> = ref(null)

  // Computed
  const hasVariants = computed(() => variants.value.length > 0)
  const variantCount = computed(() => variants.value.length)
  const activeVariants = computed(() => variants.value.filter((v) => v.isActive))

  /**
   * Load variants for the product
   */
  function loadVariants(activeOnly: boolean = false): void {
    isLoading.value = true
    error.value = null

    try {
      variants.value = variantRepository.findByProductIdWithProduct(
        options.productId,
        activeOnly
      )
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load variants'
      console.error('Load variants error:', err)
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Create a new variant
   */
  async function createVariant(formData: VariantFormData): Promise<{ success: boolean; variant?: ProductVariant }> {
    isSaving.value = true
    error.value = null

    try {
      const response = await createVariantUseCase.execute({
        productId: options.productId,
        name: formData.name,
        attributes: formData.attributes,
        sku: formData.sku,
        price: formData.price ?? undefined,
        cost: formData.cost ?? undefined,
        barcode: formData.barcode,
        trackInventory: formData.trackInventory ?? false,
      })

      if (!response.success) {
        error.value = response.error || 'Failed to create variant'
        return { success: false }
      }

      // Reload variants
      loadVariants()

      return { success: true, variant: response.variant }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to create variant'
      console.error('Create variant error:', err)
      return { success: false }
    } finally {
      isSaving.value = false
    }
  }

  /**
   * Update a variant
   */
  async function updateVariant(
    variantId: string,
    formData: Partial<VariantFormData>
  ): Promise<{ success: boolean; variant?: ProductVariant }> {
    isSaving.value = true
    error.value = null

    try {
      const response = await updateVariantUseCase.execute({
        variantId,
        name: formData.name,
        attributes: formData.attributes,
        sku: formData.sku,
        price: formData.price !== undefined ? formData.price : undefined,
        cost: formData.cost !== undefined ? formData.cost : undefined,
        barcode: formData.barcode !== undefined ? formData.barcode : undefined,
        trackInventory: formData.trackInventory,
      })

      if (!response.success) {
        error.value = response.error || 'Failed to update variant'
        return { success: false }
      }

      // Reload variants
      loadVariants()

      return { success: true, variant: response.variant }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to update variant'
      console.error('Update variant error:', err)
      return { success: false }
    } finally {
      isSaving.value = false
    }
  }

  /**
   * Delete a variant
   */
  async function deleteVariant(variantId: string, reason?: string): Promise<{ success: boolean }> {
    isSaving.value = true
    error.value = null

    try {
      const response = await deleteVariantUseCase.execute({
        variantId,
        reason,
      })

      if (!response.success) {
        error.value = response.error || 'Failed to delete variant'
        return { success: false }
      }

      // Reload variants
      loadVariants()

      return { success: true }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to delete variant'
      console.error('Delete variant error:', err)
      return { success: false }
    } finally {
      isSaving.value = false
    }
  }

  /**
   * Toggle variant active status
   */
  async function toggleActive(variantId: string): Promise<{ success: boolean }> {
    const variant = variants.value.find((v) => v.id === variantId)
    if (!variant) {
      error.value = 'Variant not found'
      return { success: false }
    }

    return updateVariant(variantId, {
      isActive: !variant.isActive,
    })
  }

  /**
   * Get variant by ID
   */
  function getVariantById(variantId: string): ProductVariantWithProduct | null {
    return variants.value.find((v) => v.id === variantId) || null
  }

  // Load variants on initialization
  loadVariants()

  return {
    // State
    variants,
    isLoading,
    isSaving,
    error,

    // Computed
    hasVariants,
    variantCount,
    activeVariants,

    // Methods
    loadVariants,
    createVariant,
    updateVariant,
    deleteVariant,
    toggleActive,
    getVariantById,
  }
}
