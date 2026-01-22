/**
 * CreateInvoiceSeries Use-Case
 *
 * Creates a new invoice series with sequential numbering configuration.
 * Validates series parameters and ensures proper ATP/ATG association.
 *
 * @module use-cases/invoice
 */

import type {
  InvoiceSeries,
  CreateInvoiceSeriesInput,
  DocumentType,
  VATType,
} from '@/domain/models/invoice/InvoiceSeries'
import { InvoiceSeriesRepository } from '@/infrastructure/repositories/InvoiceSeriesRepository'
import { AuditService } from '@/infrastructure/services/AuditService'

export interface CreateInvoiceSeriesRequest {
  storeId: string
  fiscalProfileId?: string
  seriesName: string
  seriesPrefix: string
  documentType: DocumentType
  vatType: VATType
  startingNumber: number
  endingNumber: number
  atpNumber?: string
  atpValidFrom?: string
  atpValidUntil?: string
  isActive: boolean
  createdBy: string
}

export interface CreateInvoiceSeriesResponse {
  success: boolean
  series?: InvoiceSeries
  error?: string
  validationErrors?: string[]
}

export class CreateInvoiceSeries {
  constructor(
    private seriesRepository: InvoiceSeriesRepository,
    private auditService: AuditService
  ) {}

  async execute(request: CreateInvoiceSeriesRequest): Promise<CreateInvoiceSeriesResponse> {
    try {
      // 1. Validate series parameters
      const validationErrors = this.validateSeriesParameters(request)
      if (validationErrors.length > 0) {
        return {
          success: false,
          validationErrors,
        }
      }

      // 2. Check for duplicate prefix
      const existingSeries = this.seriesRepository.findByStoreId(request.storeId, false)
      const duplicatePrefix = existingSeries.find(
        (s) => s.seriesPrefix === request.seriesPrefix && s.documentType === request.documentType
      )

      if (duplicatePrefix) {
        return {
          success: false,
          error: `A series with prefix "${request.seriesPrefix}" already exists for ${request.documentType}`,
        }
      }

      // 3. Validate ATP dates if provided
      if (request.atpValidFrom && request.atpValidUntil) {
        const fromDate = new Date(request.atpValidFrom)
        const untilDate = new Date(request.atpValidUntil)

        if (fromDate >= untilDate) {
          return {
            success: false,
            error: 'ATP valid from date must be before valid until date',
          }
        }
      }

      // 4. Create series input
      const input: CreateInvoiceSeriesInput = {
        storeId: request.storeId,
        fiscalProfileId: request.fiscalProfileId,
        seriesName: request.seriesName,
        seriesPrefix: request.seriesPrefix,
        documentType: request.documentType,
        vatType: request.vatType,
        startingNumber: request.startingNumber,
        endingNumber: request.endingNumber,
        atpNumber: request.atpNumber,
        atpValidFrom: request.atpValidFrom,
        atpValidUntil: request.atpValidUntil,
        isActive: request.isActive,
      }

      // 5. Create series
      const series = await this.seriesRepository.create(input)

      // 6. Log audit event
      await this.auditService.logEvent({
        eventType: 'INVOICE_SERIES_CREATED',
        entityType: 'invoice_series',
        entityId: series.id,
        actorUserId: request.createdBy,
        payload: {
          seriesName: series.seriesName,
          seriesPrefix: series.seriesPrefix,
          documentType: series.documentType,
          vatType: series.vatType,
          startingNumber: series.startingNumber,
          endingNumber: series.endingNumber,
          capacity: series.endingNumber - series.startingNumber + 1,
        },
      })

      return {
        success: true,
        series,
      }
    } catch (error) {
      console.error('[CreateInvoiceSeries] Error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error creating invoice series',
      }
    }
  }

  private validateSeriesParameters(request: CreateInvoiceSeriesRequest): string[] {
    const errors: string[] = []

    // Validate series name
    if (!request.seriesName || request.seriesName.trim() === '') {
      errors.push('Series name is required')
    } else if (request.seriesName.length > 100) {
      errors.push('Series name must not exceed 100 characters')
    }

    // Validate series prefix
    if (!request.seriesPrefix || request.seriesPrefix.trim() === '') {
      errors.push('Series prefix is required')
    } else if (request.seriesPrefix.length > 20) {
      errors.push('Series prefix must not exceed 20 characters')
    }

    // Validate starting number
    if (request.startingNumber < 1) {
      errors.push('Starting number must be at least 1')
    }

    // Validate ending number
    if (request.endingNumber < 1) {
      errors.push('Ending number must be at least 1')
    }

    // Validate range
    if (request.startingNumber >= request.endingNumber) {
      errors.push('Ending number must be greater than starting number')
    }

    // Validate capacity (should be reasonable)
    const capacity = request.endingNumber - request.startingNumber + 1
    if (capacity < 100) {
      errors.push('Series capacity must be at least 100 (too few numbers)')
    } else if (capacity > 1000000) {
      errors.push('Series capacity must not exceed 1,000,000 (too many numbers)')
    }

    // Validate ATP number if provided
    if (request.atpNumber && request.atpNumber.trim() !== '') {
      if (request.atpNumber.length < 5) {
        errors.push('ATP number must be at least 5 characters')
      } else if (request.atpNumber.length > 50) {
        errors.push('ATP number must not exceed 50 characters')
      }
    }

    return errors
  }
}
