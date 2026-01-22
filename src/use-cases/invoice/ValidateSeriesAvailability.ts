/**
 * ValidateSeriesAvailability Use-Case
 *
 * Validates if an invoice series is available for use.
 * Checks if series is active, has remaining numbers, and ATP is valid.
 *
 * @module use-cases/invoice
 */

import type { InvoiceSeries } from '@/domain/models/invoice/InvoiceSeries'
import { InvoiceSeriesRepository } from '@/infrastructure/repositories/InvoiceSeriesRepository'

export interface ValidateSeriesAvailabilityRequest {
  seriesId: string
}

export interface ValidateSeriesAvailabilityResponse {
  available: boolean
  series?: InvoiceSeries
  reasons: string[]
  warnings: string[]
}

export class ValidateSeriesAvailability {
  constructor(private seriesRepository: InvoiceSeriesRepository) {}

  async execute(
    request: ValidateSeriesAvailabilityRequest
  ): Promise<ValidateSeriesAvailabilityResponse> {
    const reasons: string[] = []
    const warnings: string[] = []

    // 1. Fetch series
    const series = this.seriesRepository.findById(request.seriesId)

    if (!series) {
      return {
        available: false,
        reasons: ['Series not found'],
        warnings: [],
      }
    }

    // 2. Check if series is active
    if (!series.isActive) {
      reasons.push('Series is not active')
    }

    // 3. Check if series has reached limit
    if (series.currentNumber > series.endingNumber) {
      reasons.push(`Series has reached its limit (ending number: ${series.endingNumber})`)
    }

    // 4. Check remaining numbers
    const remainingNumbers = series.endingNumber - series.currentNumber + 1
    if (remainingNumbers <= 0) {
      reasons.push('No remaining numbers available')
    } else if (remainingNumbers < 100) {
      warnings.push(`Only ${remainingNumbers} numbers remaining in series`)
    } else if (remainingNumbers < 500) {
      warnings.push(`Series is running low: ${remainingNumbers} numbers remaining`)
    }

    // 5. Check ATP validity if present
    if (series.atpValidFrom && series.atpValidUntil) {
      const now = new Date()
      const validFrom = new Date(series.atpValidFrom)
      const validUntil = new Date(series.atpValidUntil)

      if (now < validFrom) {
        reasons.push(
          `ATP is not yet valid (valid from: ${series.atpValidFrom})`
        )
      } else if (now > validUntil) {
        reasons.push(`ATP has expired (valid until: ${series.atpValidUntil})`)
      } else {
        // Check if ATP is expiring soon (within 30 days)
        const daysUntilExpiry = Math.ceil(
          (validUntil.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        )
        if (daysUntilExpiry <= 30) {
          warnings.push(`ATP expires in ${daysUntilExpiry} days`)
        }
      }
    }

    // 6. Calculate usage percentage for warning
    const totalCapacity = series.endingNumber - series.startingNumber + 1
    const usagePercentage = (series.totalIssued / totalCapacity) * 100

    if (usagePercentage >= 90) {
      warnings.push(`Series is ${usagePercentage.toFixed(1)}% used`)
    }

    return {
      available: reasons.length === 0,
      series,
      reasons,
      warnings,
    }
  }
}
