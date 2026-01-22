/**
 * useInvoiceSeries Composable
 *
 * Vue composable for managing invoice series.
 * Provides reactive state management for series CRUD operations and validation.
 *
 * @module composables
 */

import { ref, computed } from 'vue'
import {
  CreateInvoiceSeries,
  ValidateSeriesAvailability,
  type CreateInvoiceSeriesRequest,
} from '@/use-cases/invoice'
import {
  InvoiceSeriesRepository,
  type UpdateInvoiceSeriesInput,
} from '@/infrastructure/repositories/InvoiceSeriesRepository'
import { AuditService } from '@/infrastructure/services/AuditService'
import type { InvoiceSeries, InvoiceSeriesWithStats } from '@/domain/models/invoice/InvoiceSeries'

export interface UseInvoiceSeriesOptions {
  storeId: string
  deviceId?: string
}

export function useInvoiceSeries(options: UseInvoiceSeriesOptions) {
  const { storeId, deviceId = 'SYSTEM' } = options

  // State
  const isLoading = ref(false)
  const isSaving = ref(false)
  const error = ref<string | null>(null)
  const validationErrors = ref<string[]>([])
  const allSeries = ref<InvoiceSeriesWithStats[]>([])
  const currentSeries = ref<InvoiceSeriesWithStats | null>(null)

  // Repository and use-case instances
  const seriesRepository = new InvoiceSeriesRepository()
  const auditService = new AuditService(storeId, deviceId)

  const createSeriesUseCase = new CreateInvoiceSeries(seriesRepository, auditService)
  const validateAvailabilityUseCase = new ValidateSeriesAvailability(seriesRepository)

  // Computed
  const activeSeries = computed(() => allSeries.value.filter((s) => s.isActive))
  const inactiveSeries = computed(() => allSeries.value.filter((s) => !s.isActive))
  const seriesNearingEnd = computed(() => allSeries.value.filter((s) => s.isNearingEnd && s.isActive))
  const hasError = computed(() => error.value !== null || validationErrors.value.length > 0)

  /**
   * Load all series for the store
   */
  async function loadSeries(activeOnly: boolean = false): Promise<void> {
    isLoading.value = true
    error.value = null

    try {
      allSeries.value = seriesRepository.findByStoreIdWithStats(storeId, activeOnly)
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load series'
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Load a specific series by ID
   */
  async function loadSeriesById(seriesId: string): Promise<void> {
    isLoading.value = true
    error.value = null

    try {
      const series = seriesRepository.findByIdWithStats(seriesId)
      if (series) {
        currentSeries.value = series
      } else {
        error.value = 'Series not found'
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load series'
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Create a new series
   */
  async function createSeries(request: CreateInvoiceSeriesRequest): Promise<InvoiceSeries | null> {
    isSaving.value = true
    error.value = null
    validationErrors.value = []

    try {
      const response = await createSeriesUseCase.execute(request)

      if (response.success && response.series) {
        // Reload series list
        await loadSeries()
        return response.series
      } else {
        error.value = response.error || 'Failed to create series'
        validationErrors.value = response.validationErrors || []
        return null
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      return null
    } finally {
      isSaving.value = false
    }
  }

  /**
   * Update a series
   */
  async function updateSeries(
    seriesId: string,
    input: UpdateInvoiceSeriesInput,
    actorUserId: string
  ): Promise<InvoiceSeries | null> {
    isSaving.value = true
    error.value = null

    try {
      const series = await seriesRepository.update(seriesId, input)

      // Log audit event
      await auditService.logEvent({
        eventType: 'INVOICE_SERIES_UPDATED',
        entityType: 'invoice_series',
        entityId: seriesId,
        actorUserId,
        payload: {
          updatedFields: Object.keys(input),
          ...input,
        },
      })

      // Reload series list
      await loadSeries()
      return series
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to update series'
      return null
    } finally {
      isSaving.value = false
    }
  }

  /**
   * Validate series availability
   */
  async function validateAvailability(seriesId: string): Promise<{
    available: boolean
    reasons: string[]
    warnings: string[]
  }> {
    try {
      const response = await validateAvailabilityUseCase.execute({ seriesId })
      return {
        available: response.available,
        reasons: response.reasons,
        warnings: response.warnings,
      }
    } catch (err) {
      return {
        available: false,
        reasons: [err instanceof Error ? err.message : 'Validation failed'],
        warnings: [],
      }
    }
  }

  /**
   * Activate a series
   */
  async function activateSeries(seriesId: string, actorUserId: string): Promise<boolean> {
    return (await updateSeries(seriesId, { isActive: true }, actorUserId)) !== null
  }

  /**
   * Deactivate a series
   */
  async function deactivateSeries(seriesId: string, actorUserId: string): Promise<boolean> {
    return (await updateSeries(seriesId, { isActive: false }, actorUserId)) !== null
  }

  /**
   * Get series ending alerts
   */
  function getSeriesAlerts(): Array<{
    seriesId: string
    seriesName: string
    alertType: 'low_numbers' | 'atp_expiring' | 'atp_expired'
    message: string
    severity: 'warning' | 'error'
  }> {
    const alerts: Array<{
      seriesId: string
      seriesName: string
      alertType: 'low_numbers' | 'atp_expiring' | 'atp_expired'
      message: string
      severity: 'warning' | 'error'
    }> = []

    for (const series of activeSeries.value) {
      // Check remaining numbers
      if (series.remainingNumbers < 100) {
        alerts.push({
          seriesId: series.id,
          seriesName: series.seriesName,
          alertType: 'low_numbers',
          message: `Only ${series.remainingNumbers} numbers remaining`,
          severity: 'error',
        })
      } else if (series.remainingNumbers < 500) {
        alerts.push({
          seriesId: series.id,
          seriesName: series.seriesName,
          alertType: 'low_numbers',
          message: `${series.remainingNumbers} numbers remaining`,
          severity: 'warning',
        })
      }

      // Check ATP expiration
      if (series.atpValidUntil) {
        const now = new Date()
        const validUntil = new Date(series.atpValidUntil)
        const daysUntilExpiry = Math.ceil(
          (validUntil.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        )

        if (daysUntilExpiry < 0) {
          alerts.push({
            seriesId: series.id,
            seriesName: series.seriesName,
            alertType: 'atp_expired',
            message: `ATP expired ${Math.abs(daysUntilExpiry)} days ago`,
            severity: 'error',
          })
        } else if (daysUntilExpiry <= 30) {
          alerts.push({
            seriesId: series.id,
            seriesName: series.seriesName,
            alertType: 'atp_expiring',
            message: `ATP expires in ${daysUntilExpiry} days`,
            severity: 'warning',
          })
        }
      }
    }

    return alerts
  }

  /**
   * Reset state
   */
  function reset() {
    isLoading.value = false
    isSaving.value = false
    error.value = null
    validationErrors.value = []
    allSeries.value = []
    currentSeries.value = null
  }

  return {
    // State
    isLoading,
    isSaving,
    error,
    validationErrors,
    allSeries,
    currentSeries,
    activeSeries,
    inactiveSeries,
    seriesNearingEnd,
    hasError,

    // Actions
    loadSeries,
    loadSeriesById,
    createSeries,
    updateSeries,
    validateAvailability,
    activateSeries,
    deactivateSeries,
    getSeriesAlerts,
    reset,
  }
}
