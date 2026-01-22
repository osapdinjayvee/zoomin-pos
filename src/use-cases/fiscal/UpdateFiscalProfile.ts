/**
 * UpdateFiscalProfile Use-Case
 *
 * Updates fiscal machine profile with BIR registration metadata.
 * Validates PTU/ATP/MIN information and ensures compliance.
 *
 * @module use-cases/fiscal
 */

import type {
  FiscalMachineProfile,
  UpdateFiscalMachineProfileInput,
  AuthorizationType,
} from '@/domain/models/invoice/FiscalMachineProfile'
import { FiscalProfileRepository } from '@/infrastructure/repositories/FiscalProfileRepository'
import { AuditService } from '@/infrastructure/services/AuditService'
import { validateTIN, validateBusinessName, validateAddress } from '@/utils/birFieldValidator'

export interface UpdateFiscalProfileRequest {
  profileId: string
  tin?: string
  registeredBusinessName?: string
  registeredAddress?: string
  vatRegistered?: boolean
  authorizationType?: AuthorizationType
  ptuNumber?: string
  ptuDateIssued?: string
  atpNumber?: string
  atpDateIssued?: string
  atgControlNumber?: string
  min?: string
  supplierName?: string
  supplierTin?: string
  supplierAddress?: string
  accreditationNumber?: string
  accreditationDateIssued?: string
  accreditationValidUntil?: string
  isActive?: boolean
  updatedBy: string
}

export interface UpdateFiscalProfileResponse {
  success: boolean
  profile?: FiscalMachineProfile
  error?: string
  validationErrors?: string[]
}

export class UpdateFiscalProfile {
  constructor(
    private fiscalProfileRepository: FiscalProfileRepository,
    private auditService: AuditService
  ) {}

  async execute(request: UpdateFiscalProfileRequest): Promise<UpdateFiscalProfileResponse> {
    try {
      // 1. Verify profile exists
      const existingProfile = this.fiscalProfileRepository.findById(request.profileId)
      if (!existingProfile) {
        return {
          success: false,
          error: 'Fiscal profile not found',
        }
      }

      // 2. Validate fields if provided
      const validationErrors = this.validateFields(request)
      if (validationErrors.length > 0) {
        return {
          success: false,
          validationErrors,
        }
      }

      // 3. Build update input (only include provided fields)
      const updateInput: UpdateFiscalMachineProfileInput = {}
      const changedFields: string[] = []

      if (request.tin !== undefined && request.tin !== existingProfile.tin) {
        updateInput.tin = request.tin
        changedFields.push('tin')
      }

      if (
        request.registeredBusinessName !== undefined &&
        request.registeredBusinessName !== existingProfile.registeredBusinessName
      ) {
        updateInput.registeredBusinessName = request.registeredBusinessName
        changedFields.push('registeredBusinessName')
      }

      if (
        request.registeredAddress !== undefined &&
        request.registeredAddress !== existingProfile.registeredAddress
      ) {
        updateInput.registeredAddress = request.registeredAddress
        changedFields.push('registeredAddress')
      }

      if (
        request.vatRegistered !== undefined &&
        request.vatRegistered !== existingProfile.vatRegistered
      ) {
        updateInput.vatRegistered = request.vatRegistered
        changedFields.push('vatRegistered')
      }

      if (
        request.authorizationType !== undefined &&
        request.authorizationType !== existingProfile.authorizationType
      ) {
        updateInput.authorizationType = request.authorizationType
        changedFields.push('authorizationType')
      }

      if (request.ptuNumber !== undefined && request.ptuNumber !== existingProfile.ptuNumber) {
        updateInput.ptuNumber = request.ptuNumber
        changedFields.push('ptuNumber')
      }

      if (
        request.ptuDateIssued !== undefined &&
        request.ptuDateIssued !== existingProfile.ptuDateIssued
      ) {
        updateInput.ptuDateIssued = request.ptuDateIssued
        changedFields.push('ptuDateIssued')
      }

      if (request.atpNumber !== undefined && request.atpNumber !== existingProfile.atpNumber) {
        updateInput.atpNumber = request.atpNumber
        changedFields.push('atpNumber')
      }

      if (
        request.atpDateIssued !== undefined &&
        request.atpDateIssued !== existingProfile.atpDateIssued
      ) {
        updateInput.atpDateIssued = request.atpDateIssued
        changedFields.push('atpDateIssued')
      }

      if (
        request.atgControlNumber !== undefined &&
        request.atgControlNumber !== existingProfile.atgControlNumber
      ) {
        updateInput.atgControlNumber = request.atgControlNumber
        changedFields.push('atgControlNumber')
      }

      if (request.min !== undefined && request.min !== existingProfile.min) {
        updateInput.min = request.min
        changedFields.push('min')
      }

      if (
        request.supplierName !== undefined &&
        request.supplierName !== existingProfile.supplierName
      ) {
        updateInput.supplierName = request.supplierName
        changedFields.push('supplierName')
      }

      if (
        request.supplierTin !== undefined &&
        request.supplierTin !== existingProfile.supplierTin
      ) {
        updateInput.supplierTin = request.supplierTin
        changedFields.push('supplierTin')
      }

      if (
        request.supplierAddress !== undefined &&
        request.supplierAddress !== existingProfile.supplierAddress
      ) {
        updateInput.supplierAddress = request.supplierAddress
        changedFields.push('supplierAddress')
      }

      if (
        request.accreditationNumber !== undefined &&
        request.accreditationNumber !== existingProfile.accreditationNumber
      ) {
        updateInput.accreditationNumber = request.accreditationNumber
        changedFields.push('accreditationNumber')
      }

      if (
        request.accreditationDateIssued !== undefined &&
        request.accreditationDateIssued !== existingProfile.accreditationDateIssued
      ) {
        updateInput.accreditationDateIssued = request.accreditationDateIssued
        changedFields.push('accreditationDateIssued')
      }

      if (
        request.accreditationValidUntil !== undefined &&
        request.accreditationValidUntil !== existingProfile.accreditationValidUntil
      ) {
        updateInput.accreditationValidUntil = request.accreditationValidUntil
        changedFields.push('accreditationValidUntil')
      }

      if (request.isActive !== undefined && request.isActive !== existingProfile.isActive) {
        updateInput.isActive = request.isActive
        changedFields.push('isActive')
      }

      // 4. If no changes, return existing profile
      if (changedFields.length === 0) {
        return {
          success: true,
          profile: existingProfile,
        }
      }

      // 5. Update profile
      const updatedProfile = await this.fiscalProfileRepository.update(
        request.profileId,
        updateInput
      )

      // 6. Log audit event
      await this.auditService.logEvent({
        eventType: 'FISCAL_PROFILE_UPDATED',
        entityType: 'fiscal_profile',
        entityId: request.profileId,
        actorUserId: request.updatedBy,
        payload: {
          changedFields,
          ...updateInput,
        },
      })

      return {
        success: true,
        profile: updatedProfile,
      }
    } catch (error) {
      console.error('[UpdateFiscalProfile] Error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error updating fiscal profile',
      }
    }
  }

  private validateFields(request: UpdateFiscalProfileRequest): string[] {
    const errors: string[] = []

    // Validate TIN if provided
    if (request.tin !== undefined && request.tin.trim() !== '') {
      const tinValidation = validateTIN(request.tin)
      if (!tinValidation.valid) {
        errors.push(...tinValidation.errors)
      }
    }

    // Validate business name if provided
    if (
      request.registeredBusinessName !== undefined &&
      request.registeredBusinessName.trim() !== ''
    ) {
      const nameValidation = validateBusinessName(request.registeredBusinessName)
      if (!nameValidation.valid) {
        errors.push(...nameValidation.errors)
      }
    }

    // Validate address if provided
    if (request.registeredAddress !== undefined && request.registeredAddress.trim() !== '') {
      const addressValidation = validateAddress(request.registeredAddress)
      if (!addressValidation.valid) {
        errors.push(...addressValidation.errors)
      }
    }

    // Validate supplier TIN if provided
    if (request.supplierTin !== undefined && request.supplierTin.trim() !== '') {
      const supplierTinValidation = validateTIN(request.supplierTin)
      if (!supplierTinValidation.valid) {
        errors.push(...supplierTinValidation.errors.map((e) => `Supplier ${e.toLowerCase()}`))
      }
    }

    return errors
  }
}
