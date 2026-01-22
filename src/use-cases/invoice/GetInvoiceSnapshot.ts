/**
 * GetInvoiceSnapshot Use-Case
 *
 * Retrieves complete invoice snapshot with all line items.
 * Returns immutable historical record of transaction.
 *
 * @module use-cases/invoice
 */

import type { InvoiceWithLines } from '@/domain/models/invoice/Invoice'
import { InvoiceRepository } from '@/infrastructure/repositories/InvoiceRepository'

export interface GetInvoiceSnapshotRequest {
  invoiceId?: string
  invoiceNumber?: string
}

export interface GetInvoiceSnapshotResponse {
  success: boolean
  invoice?: InvoiceWithLines
  error?: string
}

export class GetInvoiceSnapshot {
  constructor(private invoiceRepository: InvoiceRepository) {}

  async execute(request: GetInvoiceSnapshotRequest): Promise<GetInvoiceSnapshotResponse> {
    try {
      // Validate request
      if (!request.invoiceId && !request.invoiceNumber) {
        return {
          success: false,
          error: 'Either invoiceId or invoiceNumber is required',
        }
      }

      // Fetch invoice with lines
      let invoice: InvoiceWithLines | null = null

      if (request.invoiceId) {
        invoice = this.invoiceRepository.findByIdWithLines(request.invoiceId)
      } else if (request.invoiceNumber) {
        const basicInvoice = this.invoiceRepository.findByInvoiceNumber(request.invoiceNumber)
        if (basicInvoice) {
          invoice = this.invoiceRepository.findByIdWithLines(basicInvoice.id)
        }
      }

      if (!invoice) {
        return {
          success: false,
          error: 'Invoice not found',
        }
      }

      return {
        success: true,
        invoice,
      }
    } catch (error) {
      console.error('[GetInvoiceSnapshot] Error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error retrieving invoice',
      }
    }
  }
}
