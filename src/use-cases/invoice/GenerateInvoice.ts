/**
 * GenerateInvoice Use-Case
 *
 * Core use-case for generating BIR-compliant invoices at point of sale.
 * Handles VAT/Non-VAT detection, number allocation, snapshot logic, and validation.
 *
 * CRITICAL: All product data (price, name, tax) must be snapshotted at transaction time
 * to ensure immutability and historical accuracy.
 *
 * @module use-cases/invoice
 */

import type {
  Invoice,
  InvoiceLine,
  CreateInvoiceInput,
  DocumentType,
  VATType,
} from '@/domain/models/invoice/Invoice'
import { InvoiceRepository } from '@/infrastructure/repositories/InvoiceRepository'
import { InvoiceSeriesRepository } from '@/infrastructure/repositories/InvoiceSeriesRepository'
import { FiscalProfileRepository } from '@/infrastructure/repositories/FiscalProfileRepository'
import { AuditService } from '@/infrastructure/services/AuditService'
import { calculateVAT, calculateLineVAT } from '@/utils/vatCalculator'
import { validateInvoiceFields } from '@/utils/birFieldValidator'

export interface InvoiceLineItemInput {
  productId?: string
  productSku: string
  productName: string
  productDescription?: string
  quantity: number
  unit: string
  unitPrice: number // In centavos, VAT-inclusive
  discountAmount: number // In centavos
  taxClassId?: string
}

export interface GenerateInvoiceRequest {
  storeId: string
  documentType: DocumentType
  transactionDate: string
  transactionTime: string
  buyerName?: string
  buyerTin?: string
  buyerAddress?: string
  buyerBusinessStyle?: string
  lines: InvoiceLineItemInput[]
  saleId?: string
  createdBy: string
}

export interface GenerateInvoiceResponse {
  success: boolean
  invoice?: Invoice
  error?: string
  validationErrors?: string[]
}

export class GenerateInvoice {
  constructor(
    private invoiceRepository: InvoiceRepository,
    private seriesRepository: InvoiceSeriesRepository,
    private fiscalProfileRepository: FiscalProfileRepository,
    private auditService: AuditService
  ) {}

  async execute(request: GenerateInvoiceRequest): Promise<GenerateInvoiceResponse> {
    try {
      // 1. Fetch active fiscal profile for store
      const fiscalProfile = this.fiscalProfileRepository.findActiveByStoreId(request.storeId)

      if (!fiscalProfile) {
        return {
          success: false,
          error: 'No active fiscal profile found for store. Please configure BIR registration details.',
        }
      }

      // 2. Determine VAT type based on fiscal profile
      const vatType: VATType = fiscalProfile.vatRegistered ? 'VAT' : 'NON_VAT'
      const vatRate = vatType === 'VAT' ? fiscalProfile.vatRate : 0 // Use configured VAT rate

      // 3. Find or allocate invoice series
      const series = this.seriesRepository.findActiveByType(
        request.storeId,
        request.documentType,
        vatType
      )

      if (!series) {
        return {
          success: false,
          error: `No active invoice series found for ${request.documentType} / ${vatType}. Please configure invoice series.`,
        }
      }

      // 4. Allocate next invoice number (ATOMIC)
      let invoiceNumber: string
      let fullNumber: string

      try {
        const allocation = await this.seriesRepository.allocateNextNumber(series.id)
        invoiceNumber = allocation.invoiceNumber
        fullNumber = allocation.fullNumber
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Failed to allocate invoice number',
        }
      }

      // 5. Calculate line items with VAT breakdown (snapshot product data)
      const invoiceLines: Omit<InvoiceLine, 'id' | 'invoiceId' | 'createdAt'>[] = []
      let totalSubtotal = 0
      let totalVatAmount = 0
      let totalVatExempt = 0
      let totalZeroRated = 0
      let grandTotal = 0

      for (let i = 0; i < request.lines.length; i++) {
        const lineInput = request.lines[i]

        // Calculate line subtotal (before discount)
        const lineSubtotal = lineInput.unitPrice * lineInput.quantity

        // Calculate line total (after discount)
        const lineTotal = lineSubtotal - lineInput.discountAmount

        // Calculate VAT for this line
        const lineVAT = calculateLineVAT(lineTotal, vatRate, vatType)

        // Create invoice line (snapshot all data)
        invoiceLines.push({
          lineNumber: i + 1,
          productId: lineInput.productId,
          productSku: lineInput.productSku,
          productName: lineInput.productName,
          productDescription: lineInput.productDescription,
          quantity: lineInput.quantity,
          unit: lineInput.unit,
          unitPrice: lineInput.unitPrice,
          lineSubtotal,
          discountAmount: lineInput.discountAmount,
          lineTotal,
          taxClassId: lineInput.taxClassId,
          taxRate: vatRate,
          vatAmount: lineVAT.vatAmount,
          vatType,
        })

        // Accumulate totals
        totalSubtotal += lineVAT.vatableAmount
        totalVatAmount += lineVAT.vatAmount
        grandTotal += lineTotal

        if (vatType === 'VAT_EXEMPT') {
          totalVatExempt += lineTotal
        } else if (vatType === 'ZERO_RATED') {
          totalZeroRated += lineTotal
        }
      }

      // 6. Prepare invoice input (snapshot fiscal profile data)
      const invoiceInput: CreateInvoiceInput = {
        storeId: request.storeId,
        seriesId: series.id,
        documentType: request.documentType,
        vatType,
        transactionDate: request.transactionDate,
        transactionTime: request.transactionTime,

        // Seller info (snapshot from fiscal profile)
        sellerTin: fiscalProfile.tin,
        sellerBusinessName: fiscalProfile.registeredBusinessName,
        sellerAddress: fiscalProfile.registeredAddress,

        // Buyer info
        buyerName: request.buyerName,
        buyerTin: request.buyerTin,
        buyerAddress: request.buyerAddress,
        buyerBusinessStyle: request.buyerBusinessStyle,

        // PTU/ATP/MIN snapshot
        ptuNumber: fiscalProfile.ptuNumber,
        ptuDateIssued: fiscalProfile.ptuDateIssued,
        min: fiscalProfile.min,
        atpNumber: fiscalProfile.atpNumber,

        // Supplier/Accreditation snapshot
        supplierName: fiscalProfile.supplierName,
        supplierTin: fiscalProfile.supplierTin,
        supplierAddress: fiscalProfile.supplierAddress,
        accreditationNumber: fiscalProfile.accreditationNumber,

        // Amounts
        subtotalAmount: totalSubtotal,
        vatAmount: totalVatAmount,
        vatExemptAmount: totalVatExempt,
        zeroRatedAmount: totalZeroRated,
        totalAmount: grandTotal,
        vatRate,

        // References
        saleId: request.saleId,
        refundOfInvoiceId: undefined,

        // Metadata
        createdBy: request.createdBy,
        voidedAt: undefined,
        voidedBy: undefined,
        voidReason: undefined,

        // Lines
        lines: invoiceLines,
      }

      // 7. Validate all BIR-required fields
      const validation = validateInvoiceFields({
        sellerTin: invoiceInput.sellerTin,
        sellerBusinessName: invoiceInput.sellerBusinessName,
        sellerAddress: invoiceInput.sellerAddress,
        transactionDate: invoiceInput.transactionDate,
        transactionTime: invoiceInput.transactionTime,
        totalAmount: invoiceInput.totalAmount,
        invoiceNumber: fullNumber,
        buyerTin: invoiceInput.buyerTin,
        ptuNumber: invoiceInput.ptuNumber,
        atpNumber: invoiceInput.atpNumber,
        min: invoiceInput.min,
      })

      if (!validation.valid) {
        return {
          success: false,
          error: 'Invoice validation failed',
          validationErrors: validation.errors,
        }
      }

      // 8. Create invoice (immutable after this point)
      const invoice = await this.invoiceRepository.create(invoiceInput, fullNumber)

      // 9. Log audit event for invoice issuance
      await this.auditService.logEvent({
        eventType: 'INVOICE_ISSUED',
        entityType: 'invoice',
        entityId: invoice.id,
        actorUserId: request.createdBy,
        payload: {
          invoiceNumber: invoice.invoiceNumber,
          documentType: invoice.documentType,
          vatType: invoice.vatType,
          totalAmount: invoice.totalAmount,
          buyerName: invoice.buyerName,
          transactionDate: invoice.transactionDate,
          seriesId: invoice.seriesId,
        },
      })

      return {
        success: true,
        invoice,
      }
    } catch (error) {
      console.error('[GenerateInvoice] Error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error during invoice generation',
      }
    }
  }
}
