/**
 * useESalesExport Composable
 *
 * Vue composable for exporting eSales Journal (BIR compliance).
 * Provides reactive state management for CSV export generation.
 *
 * @module composables
 */

import { ref } from 'vue'
import { ExportESalesJournal, type ExportESalesJournalRequest } from '@/use-cases/invoice'
import { InvoiceRepository } from '@/infrastructure/repositories'
import { AuditService } from '@/infrastructure/services/AuditService'
import { downloadESalesCSV } from '@/utils/esalesFormatter'

export interface UseESalesExportOptions {
  storeId: string
  deviceId?: string
}

export function useESalesExport(options: UseESalesExportOptions) {
  const { storeId, deviceId = 'SYSTEM' } = options

  // State
  const isExporting = ref(false)
  const error = ref<string | null>(null)
  const lastExportedCount = ref<number>(0)

  // Repository and use-case instances
  const invoiceRepository = new InvoiceRepository()
  const auditService = new AuditService(storeId, deviceId)

  const exportESalesUseCase = new ExportESalesJournal(invoiceRepository, auditService)

  /**
   * Export eSales Journal and download CSV
   */
  async function exportESales(
    startDate: string,
    endDate: string,
    includeVoided: boolean,
    exportedBy: string
  ): Promise<boolean> {
    isExporting.value = true
    error.value = null
    lastExportedCount.value = 0

    try {
      const response = await exportESalesUseCase.execute({
        storeId,
        startDate,
        endDate,
        includeVoided,
        exportedBy,
      })

      if (response.success && response.csvContent && response.filename) {
        lastExportedCount.value = response.invoiceCount || 0

        // Download CSV file
        downloadESalesCSV(response.csvContent, response.filename)

        return true
      } else {
        error.value = response.error || 'Failed to export eSales journal'
        return false
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      return false
    } finally {
      isExporting.value = false
    }
  }

  /**
   * Reset state
   */
  function reset() {
    isExporting.value = false
    error.value = null
    lastExportedCount.value = 0
  }

  return {
    // State
    isExporting,
    error,
    lastExportedCount,

    // Actions
    exportESales,
    reset,
  }
}
