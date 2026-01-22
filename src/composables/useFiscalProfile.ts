/**
 * useFiscalProfile Composable
 *
 * Vue composable for managing fiscal machine profiles (PTU/ATP/MIN metadata).
 * Provides reactive state management for BIR compliance configuration.
 *
 * @module composables
 */

import { ref, computed } from 'vue'
import {
  UpdateFiscalProfile,
  ValidatePTUMetadata,
  GeneratePTUCard,
  type UpdateFiscalProfileRequest,
  type PTUCardData,
} from '@/use-cases/fiscal'
import {
  FiscalProfileRepository,
  type CreateFiscalMachineProfileInput,
} from '@/infrastructure/repositories/FiscalProfileRepository'
import { AuditService } from '@/infrastructure/services/AuditService'
import type { FiscalMachineProfile } from '@/domain/models/invoice/FiscalMachineProfile'

export interface UseFiscalProfileOptions {
  storeId: string
  deviceId?: string
}

export function useFiscalProfile(options: UseFiscalProfileOptions) {
  const { storeId, deviceId = 'SYSTEM' } = options

  // State
  const isLoading = ref(false)
  const isSaving = ref(false)
  const error = ref<string | null>(null)
  const validationErrors = ref<string[]>([])
  const validationWarnings = ref<string[]>([])
  const currentProfile = ref<FiscalMachineProfile | null>(null)
  const ptuCardData = ref<PTUCardData | null>(null)

  // Repository and use-case instances
  const fiscalProfileRepository = new FiscalProfileRepository()
  const auditService = new AuditService(storeId, deviceId)

  const updateProfileUseCase = new UpdateFiscalProfile(fiscalProfileRepository, auditService)
  const validateMetadataUseCase = new ValidatePTUMetadata()
  const generatePTUCardUseCase = new GeneratePTUCard(fiscalProfileRepository)

  // Computed
  const hasError = computed(() => error.value !== null || validationErrors.value.length > 0)
  const hasWarnings = computed(() => validationWarnings.value.length > 0)
  const isProfileComplete = computed(() => {
    if (!currentProfile.value) return false
    return !!(
      currentProfile.value.tin &&
      currentProfile.value.registeredBusinessName &&
      currentProfile.value.registeredAddress &&
      (currentProfile.value.ptuNumber || currentProfile.value.atpNumber || currentProfile.value.atgControlNumber)
    )
  })

  /**
   * Load active fiscal profile for store
   */
  async function loadProfile(): Promise<void> {
    isLoading.value = true
    error.value = null

    try {
      const profile = fiscalProfileRepository.findActiveByStoreId(storeId)
      currentProfile.value = profile

      if (!profile) {
        error.value = 'No fiscal profile configured for this store'
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load fiscal profile'
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Load fiscal profile by ID
   */
  async function loadProfileById(profileId: string): Promise<void> {
    isLoading.value = true
    error.value = null

    try {
      const profile = fiscalProfileRepository.findById(profileId)
      if (profile) {
        currentProfile.value = profile
      } else {
        error.value = 'Fiscal profile not found'
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load fiscal profile'
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Create a new fiscal profile
   */
  async function createProfile(
    input: CreateFiscalMachineProfileInput,
    createdBy: string
  ): Promise<FiscalMachineProfile | null> {
    isSaving.value = true
    error.value = null
    validationErrors.value = []

    try {
      // Validate before creating
      const validation = await validateMetadataUseCase.execute({ profile: input })
      if (!validation.valid) {
        validationErrors.value = validation.errors
        validationWarnings.value = validation.warnings
        return null
      }

      validationWarnings.value = validation.warnings

      const profile = await fiscalProfileRepository.create(input)

      // Log audit event
      await auditService.logEvent({
        eventType: 'FISCAL_PROFILE_CREATED',
        entityType: 'fiscal_profile',
        entityId: profile.id,
        actorUserId: createdBy,
        payload: {
          tin: profile.tin,
          businessName: profile.registeredBusinessName,
          vatRegistered: profile.vatRegistered,
          authorizationType: profile.authorizationType,
        },
      })

      currentProfile.value = profile
      return profile
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to create fiscal profile'
      return null
    } finally {
      isSaving.value = false
    }
  }

  /**
   * Update fiscal profile
   */
  async function updateProfile(
    request: Omit<UpdateFiscalProfileRequest, 'profileId' | 'updatedBy'>,
    updatedBy: string
  ): Promise<FiscalMachineProfile | null> {
    if (!currentProfile.value) {
      error.value = 'No profile loaded'
      return null
    }

    isSaving.value = true
    error.value = null
    validationErrors.value = []
    validationWarnings.value = []

    try {
      const response = await updateProfileUseCase.execute({
        ...request,
        profileId: currentProfile.value.id,
        updatedBy,
      })

      if (response.success && response.profile) {
        currentProfile.value = response.profile

        // Validate updated profile
        await validateProfile()

        return response.profile
      } else {
        error.value = response.error || 'Failed to update profile'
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
   * Validate current profile
   */
  async function validateProfile(): Promise<boolean> {
    if (!currentProfile.value) {
      error.value = 'No profile to validate'
      return false
    }

    validationErrors.value = []
    validationWarnings.value = []

    try {
      const response = await validateMetadataUseCase.execute({
        profile: currentProfile.value,
      })

      validationErrors.value = response.errors
      validationWarnings.value = response.warnings

      return response.valid
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Validation failed'
      return false
    }
  }

  /**
   * Generate PTU card data
   */
  async function generatePTUCard(): Promise<PTUCardData | null> {
    if (!currentProfile.value) {
      error.value = 'No profile loaded'
      return null
    }

    isLoading.value = true
    error.value = null

    try {
      const response = await generatePTUCardUseCase.execute({
        profileId: currentProfile.value.id,
      })

      if (response.success && response.cardData) {
        ptuCardData.value = response.cardData
        return response.cardData
      } else {
        error.value = response.error || 'Failed to generate PTU card'
        return null
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      return null
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Reset state
   */
  function reset() {
    isLoading.value = false
    isSaving.value = false
    error.value = null
    validationErrors.value = []
    validationWarnings.value = []
    currentProfile.value = null
    ptuCardData.value = null
  }

  return {
    // State
    isLoading,
    isSaving,
    error,
    validationErrors,
    validationWarnings,
    currentProfile,
    ptuCardData,
    hasError,
    hasWarnings,
    isProfileComplete,

    // Actions
    loadProfile,
    loadProfileById,
    createProfile,
    updateProfile,
    validateProfile,
    generatePTUCard,
    reset,
  }
}
