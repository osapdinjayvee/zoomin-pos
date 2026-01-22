/**
 * useInvoiceHistory Composable
 *
 * Vue composable for managing invoice history and lifecycle operations.
 * Provides reactive state management for viewing, voiding, and filtering invoices.
 *
 * @module composables
 */

import { ref, computed } from 'vue'
import {
  CancelInvoice,
  GetInvoiceSnapshot,
  type CancelInvoiceRequest,
  type VoidReason,
} from '@/use-cases/invoice'
import {
  InvoiceRepository,
  InvoiceSeriesRepository,
} from '@/infrastructure/repositories'
import { AuditService } from '@/infrastructure/services/AuditService'
import type {
  Invoice,
  InvoiceWithLines,
  InvoiceSummary,
  InvoiceStatus,
} from '@/domain/models/invoice/Invoice'

export interface UseInvoiceHistoryOptions {
  storeId: string
  deviceId?: string
}

export interface InvoiceFilters {
  startDate?: string
  endDate?: string
  status?: InvoiceStatus
  buyerName?: string
}

export function useInvoiceHistory(options: UseInvoiceHistoryOptions) {
  const { storeId, deviceId = 'SYSTEM' } = options

  // State
  const isLoading = ref(false)
  const isVoiding = ref(false)
  const error = ref<string | null>(null)
  const invoices = ref<InvoiceSummary[]>([])
  const selectedInvoice = ref<InvoiceWithLines | null>(null)
  const filters = ref<InvoiceFilters>({
    startDate: undefined,
    endDate: undefined,
    status: undefined,
    buyerName: undefined,
  })

  // Repository and use-case instances
  const invoiceRepository = new InvoiceRepository()
  const seriesRepository = new InvoiceSeriesRepository()
  const auditService = new AuditService(storeId, deviceId)

  const cancelInvoiceUseCase = new CancelInvoice(
    invoiceRepository,
    seriesRepository,
    auditService
  )
  const getInvoiceSnapshotUseCase = new GetInvoiceSnapshot(invoiceRepository)

  // Computed
  const hasError = computed(() => error.value !== null)
  const issuedInvoices = computed(() => invoices.value.filter((i) => i.status === 'ISSUED'))
  const voidedInvoices = computed(() => invoices.value.filter((i) => i.status === 'VOIDED'))
  const refundedInvoices = computed(() => invoices.value.filter((i) => i.status === 'REFUNDED'))

  /**
   * Load invoices by date range and filters
   */
  async function loadInvoices(startDate: string, endDate: string): Promise<void> {
    isLoading.value = true
    error.value = null

    try {
      invoices.value = invoiceRepository.findByStoreAndDateRange(
        storeId,
        startDate,
        endDate,
        filters.value.status
      )

      // Apply buyer name filter if specified
      if (filters.value.buyerName && filters.value.buyerName.trim() !== '') {
        const searchTerm = filters.value.buyerName.toLowerCase()
        invoices.value = invoices.value.filter(
          (inv) => inv.buyerName?.toLowerCase().includes(searchTerm)
        )
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load invoices'
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Load specific invoice with lines
   */
  async function loadInvoiceDetail(invoiceId: string): Promise<void> {
    isLoading.value = true
    error.value = null

    try {
      const response = await getInvoiceSnapshotUseCase.execute({ invoiceId })

      if (response.success && response.invoice) {
        selectedInvoice.value = response.invoice
      } else {
        error.value = response.error || 'Failed to load invoice'
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Load invoice by invoice number
   */
  async function loadInvoiceByNumber(invoiceNumber: string): Promise<void> {
    isLoading.value = true
    error.value = null

    try {
      const response = await getInvoiceSnapshotUseCase.execute({ invoiceNumber })

      if (response.success && response.invoice) {
        selectedInvoice.value = response.invoice
      } else {
        error.value = response.error || 'Failed to load invoice'
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Void an invoice
   */
  async function voidInvoice(
    invoiceId: string,
    voidReason: VoidReason,
    voidReasonNotes: string | undefined,
    voidedBy: string,
    supervisorId: string
  ): Promise<boolean> {
    isVoiding.value = true
    error.value = null

    try {
      const response = await cancelInvoiceUseCase.execute({
        invoiceId,
        voidReason,
        voidReasonNotes,
        voidedBy,
        supervisorId,
      })

      if (response.success) {
        // Reload invoices to reflect changes
        if (filters.value.startDate && filters.value.endDate) {
          await loadInvoices(filters.value.startDate, filters.value.endDate)
        }
        return true
      } else {
        error.value = response.error || 'Failed to void invoice'
        return false
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      return false
    } finally {
      isVoiding.value = false
    }
  }

  /**
   * Update filters
   */
  function setFilters(newFilters: InvoiceFilters) {
    filters.value = { ...filters.value, ...newFilters }
  }

  /**
   * Clear filters
   */
  function clearFilters() {
    filters.value = {
      startDate: undefined,
      endDate: undefined,
      status: undefined,
      buyerName: undefined,
    }
  }

  /**
   * Reset state
   */
  function reset() {
    isLoading.value = false
    isVoiding.value = false
    error.value = null
    invoices.value = []
    selectedInvoice.value = null
    clearFilters()
  }

  return {
    // State
    isLoading,
    isVoiding,
    error,
    invoices,
    selectedInvoice,
    filters,
    hasError,
    issuedInvoices,
    voidedInvoices,
    refundedInvoices,

    // Actions
    loadInvoices,
    loadInvoiceDetail,
    loadInvoiceByNumber,
    voidInvoice,
    setFilters,
    clearFilters,
    reset,
  }
}
