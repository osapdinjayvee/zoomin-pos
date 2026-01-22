/**
 * useInvoiceGenerator Composable
 *
 * Vue composable for generating BIR-compliant invoices.
 * Provides reactive state management and invoice generation orchestration.
 *
 * @module composables
 */

import { ref, computed } from 'vue'
import { GenerateInvoice, type GenerateInvoiceRequest } from '@/use-cases/invoice/GenerateInvoice'
import {
  InvoiceRepository,
  InvoiceSeriesRepository,
  FiscalProfileRepository,
} from '@/infrastructure/repositories'
import { AuditService } from '@/infrastructure/services/AuditService'
import type { Invoice } from '@/domain/models/invoice/Invoice'

export interface UseInvoiceGeneratorOptions {
  storeId: string
  deviceId?: string
}

export function useInvoiceGenerator(options: UseInvoiceGeneratorOptions) {
  const { storeId, deviceId = 'SYSTEM' } = options
  // State
  const isGenerating = ref(false)
  const error = ref<string | null>(null)
  const validationErrors = ref<string[]>([])
  const generatedInvoice = ref<Invoice | null>(null)

  // Use-case instances
  const invoiceRepository = new InvoiceRepository()
  const seriesRepository = new InvoiceSeriesRepository()
  const fiscalProfileRepository = new FiscalProfileRepository()
  const auditService = new AuditService(storeId, deviceId)

  const generateInvoiceUseCase = new GenerateInvoice(
    invoiceRepository,
    seriesRepository,
    fiscalProfileRepository,
    auditService
  )

  // Computed
  const hasError = computed(() => error.value !== null || validationErrors.value.length > 0)

  /**
   * Generate invoice from sale data
   */
  async function generateInvoice(request: GenerateInvoiceRequest): Promise<Invoice | null> {
    isGenerating.value = true
    error.value = null
    validationErrors.value = []
    generatedInvoice.value = null

    try {
      const response = await generateInvoiceUseCase.execute(request)

      if (response.success && response.invoice) {
        generatedInvoice.value = response.invoice
        return response.invoice
      } else {
        error.value = response.error || 'Failed to generate invoice'
        validationErrors.value = response.validationErrors || []
        return null
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      return null
    } finally {
      isGenerating.value = false
    }
  }

  /**
   * Reset state
   */
  function reset() {
    isGenerating.value = false
    error.value = null
    validationErrors.value = []
    generatedInvoice.value = null
  }

  return {
    // State
    isGenerating,
    error,
    validationErrors,
    generatedInvoice,
    hasError,

    // Actions
    generateInvoice,
    reset,
  }
}
