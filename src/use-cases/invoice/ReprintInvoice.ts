/**
 * ReprintInvoice Use-Case
 *
 * Retrieves an existing invoice for reprinting and logs the reprint event.
 * The invoice number remains the same - this is for duplicate copies only.
 *
 * @module use-cases/invoice
 */

import type { InvoiceWithLines } from '@/domain/models/invoice/Invoice'
import { InvoiceRepository } from '@/infrastructure/repositories/InvoiceRepository'
import { AuditService } from '@/infrastructure/services/AuditService'

export interface ReprintInvoiceRequest {
  invoiceId: string
  reprintedBy: string // User ID performing reprint
  reason?: string // Optional reason for reprint
}

export interface ReprintInvoiceResponse {
  success: boolean
  invoice?: InvoiceWithLines
  error?: string
}

export class ReprintInvoice {
  constructor(
    private invoiceRepository: InvoiceRepository,
    private auditService: AuditService
  ) {}

  async execute(request: ReprintInvoiceRequest): Promise<ReprintInvoiceResponse> {
    try {
      // 1. Retrieve the invoice with all line items
      const invoice = this.invoiceRepository.findByIdWithLines(request.invoiceId)

      if (!invoice) {
        return {
          success: false,
          error: 'Invoice not found',
        }
      }

      // 2. Log audit event for reprint
      await this.auditService.logEvent({
        eventType: 'INVOICE_REPRINTED',
        entityType: 'invoice',
        entityId: invoice.id,
        actorUserId: request.reprintedBy,
        payload: {
          invoiceNumber: invoice.invoiceNumber,
          documentType: invoice.documentType,
          vatType: invoice.vatType,
          totalAmount: invoice.totalAmount,
          status: invoice.status,
          reason: request.reason || 'Customer requested copy',
          reprintedAt: new Date().toISOString(),
        },
      })

      return {
        success: true,
        invoice,
      }
    } catch (error) {
      console.error('[ReprintInvoice] Error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error reprinting invoice',
      }
    }
  }
}
