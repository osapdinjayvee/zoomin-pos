/**
 * useProductActivation Composable
 *
 * Provides reactive state management for product activation/deactivation operations.
 * Integrates with DeactivateProduct and ReactivateProduct use-cases.
 *
 * @module composables
 */

import { ref, type Ref } from 'vue'
import type { Product } from '@/domain/models'
import { ProductRepository } from '@/infrastructure/repositories'
import { DeactivateProduct, ReactivateProduct } from '@/use-cases/catalog'
import type { DeactivationReason } from '@/use-cases/catalog/DeactivateProduct'
import { AuditService } from '@/infrastructure/services/AuditService'

export interface UseProductActivationOptions {
  storeId: string
}

export function useProductActivation(options: UseProductActivationOptions) {
  // Repositories
  const productRepository = new ProductRepository()
  const auditService = new AuditService(options.storeId)

  // Use-cases
  const deactivateUseCase = new DeactivateProduct(productRepository, auditService)
  const reactivateUseCase = new ReactivateProduct(productRepository, auditService)

  // State
  const isProcessing = ref(false)
  const error: Ref<string | null> = ref(null)

  /**
   * Deactivate a product
   */
  async function deactivateProduct(
    productId: string,
    reason: DeactivationReason,
    notes?: string
  ): Promise<{ success: boolean; product?: Product }> {
    isProcessing.value = true
    error.value = null

    try {
      const response = await deactivateUseCase.execute({
        productId,
        reason,
        notes,
      })

      if (!response.success) {
        error.value = response.error || 'Failed to deactivate product'
        return { success: false }
      }

      return { success: true, product: response.product }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to deactivate product'
      console.error('Deactivate product error:', err)
      return { success: false }
    } finally {
      isProcessing.value = false
    }
  }

  /**
   * Reactivate a product
   */
  async function reactivateProduct(
    productId: string,
    notes?: string
  ): Promise<{ success: boolean; product?: Product }> {
    isProcessing.value = true
    error.value = null

    try {
      const response = await reactivateUseCase.execute({
        productId,
        notes,
      })

      if (!response.success) {
        error.value = response.error || 'Failed to reactivate product'
        return { success: false }
      }

      return { success: true, product: response.product }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to reactivate product'
      console.error('Reactivate product error:', err)
      return { success: false }
    } finally {
      isProcessing.value = false
    }
  }

  /**
   * Toggle product active status
   */
  async function toggleProductActive(
    product: Product,
    deactivationReason?: DeactivationReason,
    notes?: string
  ): Promise<{ success: boolean; product?: Product }> {
    if (product.isActive) {
      // Deactivate
      const reason = deactivationReason || 'other'
      return deactivateProduct(product.id, reason, notes)
    } else {
      // Reactivate
      return reactivateProduct(product.id, notes)
    }
  }

  /**
   * Bulk deactivate products (T097)
   */
  async function bulkDeactivate(
    productIds: string[],
    reason: DeactivationReason,
    notes?: string
  ): Promise<{ success: boolean; successCount: number; failedCount: number }> {
    isProcessing.value = true
    error.value = null

    let successCount = 0
    let failedCount = 0

    try {
      for (const productId of productIds) {
        const result = await deactivateProduct(productId, reason, notes)
        if (result.success) {
          successCount++
        } else {
          failedCount++
        }
      }

      return {
        success: failedCount === 0,
        successCount,
        failedCount,
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Bulk deactivation failed'
      console.error('Bulk deactivate error:', err)
      return {
        success: false,
        successCount,
        failedCount: productIds.length - successCount,
      }
    } finally {
      isProcessing.value = false
    }
  }

  return {
    // State
    isProcessing,
    error,

    // Methods
    deactivateProduct,
    reactivateProduct,
    toggleProductActive,
    bulkDeactivate,
  }
}
