/**
 * CancelInvoice Use-Case
 *
 * Voids an issued invoice with supervisor approval and audit trail.
 * Enforces immutability - voided invoices cannot be modified.
 *
 * CRITICAL: Invoice numbers are NEVER reused. Voided numbers remain gaps in sequence.
 *
 * @module use-cases/invoice
 */

import type { Invoice, InvoiceStatus } from '@/domain/models/invoice/Invoice'
import { InvoiceRepository } from '@/infrastructure/repositories/InvoiceRepository'
import { InvoiceSeriesRepository } from '@/infrastructure/repositories/InvoiceSeriesRepository'
import { AuditService } from '@/infrastructure/services/AuditService'

export type VoidReason =
  | 'CUSTOMER_REQUEST'
  | 'PRICING_ERROR'
  | 'DUPLICATE_TRANSACTION'
  | 'SYSTEM_ERROR'
  | 'CANCELLED_SALE'
  | 'OTHER'

export interface CancelInvoiceRequest {
  invoiceId: string
  voidReason: VoidReason
  voidReasonNotes?: string
  voidedBy: string
  supervisorId: string // Supervisor who approved the void
  supervisorApprovalCode?: string // Optional approval code/PIN
}

export interface CancelInvoiceResponse {
  success: boolean
  invoice?: Invoice
  error?: string
}

export class CancelInvoice {
  constructor(
    private invoiceRepository: InvoiceRepository,
    private seriesRepository: InvoiceSeriesRepository,
    private auditService: AuditService
  ) {}

  async execute(request: CancelInvoiceRequest): Promise<CancelInvoiceResponse> {
    try {
      // 1. Fetch invoice
      const invoice = this.invoiceRepository.findById(request.invoiceId)
      if (!invoice) {
        return {
          success: false,
          error: 'Invoice not found',
        }
      }

      // 2. Validate invoice can be voided
      if (invoice.status !== 'ISSUED') {
        return {
          success: false,
          error: `Cannot void invoice with status: ${invoice.status}. Only ISSUED invoices can be voided.`,
        }
      }

      // 3. Validate supervisor authorization
      if (!request.supervisorId || request.supervisorId.trim() === '') {
        return {
          success: false,
          error: 'Supervisor approval is required to void an invoice',
        }
      }

      // 4. Build void reason text
      const voidReasonText = this.formatVoidReason(request.voidReason, request.voidReasonNotes)

      // 5. Update invoice status to VOIDED
      const voidedInvoice = await this.invoiceRepository.updateStatus(
        request.invoiceId,
        'VOIDED',
        request.voidedBy,
        voidReasonText
      )

      // 6. Increment series voided count
      await this.seriesRepository.incrementVoidedCount(invoice.seriesId)

      // 7. Log audit event
      await this.auditService.logEvent({
        eventType: 'INVOICE_VOIDED',
        entityType: 'invoice',
        entityId: invoice.id,
        actorUserId: request.voidedBy,
        payload: {
          invoiceNumber: invoice.invoiceNumber,
          originalTotalAmount: invoice.totalAmount,
          voidReason: request.voidReason,
          voidReasonNotes: request.voidReasonNotes,
          supervisorId: request.supervisorId,
          voidedAt: voidedInvoice.voidedAt,
        },
      })

      return {
        success: true,
        invoice: voidedInvoice,
      }
    } catch (error) {
      console.error('[CancelInvoice] Error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error voiding invoice',
      }
    }
  }

  private formatVoidReason(reason: VoidReason, notes?: string): string {
    const reasonLabels: Record<VoidReason, string> = {
      CUSTOMER_REQUEST: 'Customer Request',
      PRICING_ERROR: 'Pricing Error',
      DUPLICATE_TRANSACTION: 'Duplicate Transaction',
      SYSTEM_ERROR: 'System Error',
      CANCELLED_SALE: 'Cancelled Sale',
      OTHER: 'Other',
    }

    const label = reasonLabels[reason]
    if (notes && notes.trim() !== '') {
      return `${label}: ${notes}`
    }
    return label
  }
}
