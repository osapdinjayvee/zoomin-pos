/**
 * ExportESalesJournal Use-Case
 *
 * Exports invoice data in BIR-compliant eSales Journal CSV format.
 * Generates reports for specified date ranges for tax compliance.
 *
 * @module use-cases/invoice
 */

import type { InvoiceWithLines, InvoiceStatus } from '@/domain/models/invoice/Invoice'
import { InvoiceRepository } from '@/infrastructure/repositories/InvoiceRepository'
import { AuditService } from '@/infrastructure/services/AuditService'
import { generateESalesCSV, generateESalesFilename } from '@/utils/esalesFormatter'

export interface ExportESalesJournalRequest {
  storeId: string
  startDate: string // YYYY-MM-DD
  endDate: string // YYYY-MM-DD
  includeVoided?: boolean // Include voided invoices (default: true for compliance)
  exportedBy: string // User ID performing export
}

export interface ExportESalesJournalResponse {
  success: boolean
  csvContent?: string
  filename?: string
  invoiceCount?: number
  error?: string
}

export class ExportESalesJournal {
  constructor(
    private invoiceRepository: InvoiceRepository,
    private auditService: AuditService
  ) {}

  async execute(request: ExportESalesJournalRequest): Promise<ExportESalesJournalResponse> {
    try {
      // Default: include voided invoices for BIR compliance (they must be reported)
      const includeVoided = request.includeVoided !== false

      // 1. Fetch all invoices in date range
      const invoiceSummaries = this.invoiceRepository.findByStoreAndDateRange(
        request.storeId,
        request.startDate,
        request.endDate
      )

      // Filter out voided if requested (not recommended for BIR compliance)
      const filteredSummaries = includeVoided
        ? invoiceSummaries
        : invoiceSummaries.filter((inv) => inv.status !== 'VOIDED')

      if (filteredSummaries.length === 0) {
        return {
          success: false,
          error: 'No invoices found in the specified date range',
        }
      }

      // 2. Fetch full invoice data with lines
      const invoices: InvoiceWithLines[] = []
      for (const summary of filteredSummaries) {
        const invoice = this.invoiceRepository.findByIdWithLines(summary.id)
        if (invoice) {
          invoices.push(invoice)
        }
      }

      // 3. Generate CSV content
      const csvContent = generateESalesCSV(invoices)

      // 4. Generate filename
      const filename = generateESalesFilename(request.startDate, request.endDate)

      // 5. Log audit event
      await this.auditService.logEvent({
        eventType: 'ESALES_JOURNAL_EXPORTED',
        entityType: 'invoice',
        actorUserId: request.exportedBy,
        payload: {
          startDate: request.startDate,
          endDate: request.endDate,
          invoiceCount: invoices.length,
          includeVoided,
          filename,
        },
      })

      return {
        success: true,
        csvContent,
        filename,
        invoiceCount: invoices.length,
      }
    } catch (error) {
      console.error('[ExportESalesJournal] Error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error exporting eSales journal',
      }
    }
  }
}
