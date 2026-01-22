/**
 * useProductBarcodes Composable
 *
 * Provides reactive state management for product barcodes.
 * Integrates barcode creation, deletion, and validation.
 *
 * @module composables
 */

import { ref, computed, type Ref } from 'vue'
import type { ProductBarcode } from '@/domain/models'
import { ProductBarcodeRepository, ProductRepository } from '@/infrastructure/repositories'
import {
  AddProductBarcode,
  RemoveProductBarcode,
  FindProductByBarcode,
} from '@/use-cases/catalog'
import { AuditService } from '@/infrastructure/services/AuditService'

export interface UseProductBarcodesOptions {
  productId: string
  storeId: string
}

export interface BarcodeFormData {
  barcode: string
  barcodeType: 'EAN13' | 'UPC' | 'CODE128' | 'QR' | 'INTERNAL'
  isPrimary: boolean
}

export function useProductBarcodes(options: UseProductBarcodesOptions) {
  // Repositories
  const productRepository = new ProductRepository()
  const barcodeRepository = new ProductBarcodeRepository()
  const auditService = new AuditService(options.storeId)

  // Use-cases
  const addBarcodeUseCase = new AddProductBarcode(
    productRepository,
    barcodeRepository,
    auditService
  )
  const removeBarcodeUseCase = new RemoveProductBarcode(barcodeRepository, auditService)
  const findByBarcodeUseCase = new FindProductByBarcode(productRepository, barcodeRepository)

  // State
  const barcodes: Ref<ProductBarcode[]> = ref([])
  const isLoading = ref(false)
  const isSaving = ref(false)
  const error: Ref<string | null> = ref(null)

  // Computed
  const primaryBarcode = computed(() => barcodes.value.find((b) => b.isPrimary))
  const hasBarcodes = computed(() => barcodes.value.length > 0)
  const barcodeCount = computed(() => barcodes.value.length)

  /**
   * Load barcodes for the product
   */
  function loadBarcodes(): void {
    try {
      barcodes.value = barcodeRepository.findByProductId(options.productId)
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load barcodes'
      console.error('Load barcodes error:', err)
    }
  }

  /**
   * Add a new barcode
   */
  async function addBarcode(formData: BarcodeFormData): Promise<{ success: boolean }> {
    isSaving.value = true
    error.value = null

    try {
      const response = await addBarcodeUseCase.execute({
        productId: options.productId,
        barcode: formData.barcode,
        barcodeType: formData.barcodeType,
        isPrimary: formData.isPrimary,
      })

      if (!response.success) {
        error.value = response.error || 'Failed to add barcode'
        return { success: false }
      }

      // Reload barcodes
      loadBarcodes()

      return { success: true }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to add barcode'
      console.error('Add barcode error:', err)
      return { success: false }
    } finally {
      isSaving.value = false
    }
  }

  /**
   * Remove a barcode
   */
  async function removeBarcode(barcodeId: string, reason?: string): Promise<{ success: boolean }> {
    isSaving.value = true
    error.value = null

    try {
      const response = await removeBarcodeUseCase.execute({
        barcodeId,
        reason,
      })

      if (!response.success) {
        error.value = response.error || 'Failed to remove barcode'
        return { success: false }
      }

      // Reload barcodes
      loadBarcodes()

      return { success: true }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to remove barcode'
      console.error('Remove barcode error:', err)
      return { success: false }
    } finally {
      isSaving.value = false
    }
  }

  /**
   * Set a barcode as primary
   */
  async function setPrimaryBarcode(barcodeId: string): Promise<{ success: boolean }> {
    isSaving.value = true
    error.value = null

    try {
      await barcodeRepository.setPrimary(barcodeId)

      // Reload barcodes
      loadBarcodes()

      return { success: true }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to set primary barcode'
      console.error('Set primary barcode error:', err)
      return { success: false }
    } finally {
      isSaving.value = false
    }
  }

  /**
   * Validate barcode format
   */
  function validateBarcode(barcode: string, barcodeType: string): string | null {
    if (!barcode || barcode.trim().length === 0) {
      return 'Barcode is required'
    }

    // EAN13 validation
    if (barcodeType === 'EAN13') {
      if (!/^\d{13}$/.test(barcode)) {
        return 'EAN13 barcode must be exactly 13 digits'
      }
    }

    // UPC validation
    if (barcodeType === 'UPC') {
      if (!/^\d{12}$/.test(barcode)) {
        return 'UPC barcode must be exactly 12 digits'
      }
    }

    // Check uniqueness
    const existing = barcodeRepository.findByBarcode(barcode)
    if (existing && existing.productId !== options.productId) {
      return 'This barcode is already used by another product'
    }

    return null
  }

  // Load barcodes on initialization
  loadBarcodes()

  return {
    // State
    barcodes,
    isLoading,
    isSaving,
    error,

    // Computed
    primaryBarcode,
    hasBarcodes,
    barcodeCount,

    // Methods
    loadBarcodes,
    addBarcode,
    removeBarcode,
    setPrimaryBarcode,
    validateBarcode,
  }
}
