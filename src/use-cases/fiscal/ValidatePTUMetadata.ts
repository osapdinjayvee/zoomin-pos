/**
 * ValidatePTUMetadata Use-Case
 *
 * Validates PTU/ATP/MIN metadata for completeness and compliance.
 * Checks for required fields based on authorization type.
 *
 * @module use-cases/fiscal
 */

import type { FiscalMachineProfile, AuthorizationType } from '@/domain/models/invoice/FiscalMachineProfile'
import {
  validateTIN,
  validateBusinessName,
  validateAddress,
  validatePTUNumber,
  validateATPNumber,
  validateMIN,
  validateDate,
} from '@/utils/birFieldValidator'

export interface ValidatePTUMetadataRequest {
  profile: Partial<FiscalMachineProfile>
}

export interface ValidatePTUMetadataResponse {
  valid: boolean
  errors: string[]
  warnings: string[]
  completeness: {
    businessInfo: boolean
    authorizationInfo: boolean
    supplierInfo: boolean
  }
}

export class ValidatePTUMetadata {
  async execute(request: ValidatePTUMetadataRequest): Promise<ValidatePTUMetadataResponse> {
    const errors: string[] = []
    const warnings: string[] = []
    const profile = request.profile

    // 1. Validate business information (required)
    const businessInfoValid = this.validateBusinessInfo(profile, errors, warnings)

    // 2. Validate authorization information (PTU/ATP/MIN)
    const authInfoValid = this.validateAuthorizationInfo(profile, errors, warnings)

    // 3. Validate supplier information (if provided)
    const supplierInfoValid = this.validateSupplierInfo(profile, errors, warnings)

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      completeness: {
        businessInfo: businessInfoValid,
        authorizationInfo: authInfoValid,
        supplierInfo: supplierInfoValid,
      },
    }
  }

  private validateBusinessInfo(
    profile: Partial<FiscalMachineProfile>,
    errors: string[],
    warnings: string[]
  ): boolean {
    let isComplete = true

    // TIN is required
    if (!profile.tin || profile.tin.trim() === '') {
      errors.push('TIN is required')
      isComplete = false
    } else {
      const tinValidation = validateTIN(profile.tin)
      if (!tinValidation.valid) {
        errors.push(...tinValidation.errors)
      }
    }

    // Business name is required
    if (!profile.registeredBusinessName || profile.registeredBusinessName.trim() === '') {
      errors.push('Registered business name is required')
      isComplete = false
    } else {
      const nameValidation = validateBusinessName(profile.registeredBusinessName)
      if (!nameValidation.valid) {
        errors.push(...nameValidation.errors)
      }
    }

    // Address is required
    if (!profile.registeredAddress || profile.registeredAddress.trim() === '') {
      errors.push('Registered address is required')
      isComplete = false
    } else {
      const addressValidation = validateAddress(profile.registeredAddress)
      if (!addressValidation.valid) {
        errors.push(...addressValidation.errors)
      }
    }

    // VAT registration status
    if (profile.vatRegistered === undefined) {
      warnings.push('VAT registration status not specified')
    }

    return isComplete
  }

  private validateAuthorizationInfo(
    profile: Partial<FiscalMachineProfile>,
    errors: string[],
    warnings: string[]
  ): boolean {
    let isComplete = true

    // Authorization type is required
    if (!profile.authorizationType) {
      errors.push('Authorization type is required (PTU or ATP)')
      isComplete = false
      return false
    }

    if (profile.authorizationType === 'PTU') {
      // PTU-specific validation
      if (!profile.ptuNumber || profile.ptuNumber.trim() === '') {
        errors.push('PTU number is required')
        isComplete = false
      } else {
        const ptuValidation = validatePTUNumber(profile.ptuNumber)
        if (!ptuValidation.valid) {
          errors.push(...ptuValidation.errors)
        }
      }

      if (!profile.ptuDateIssued || profile.ptuDateIssued.trim() === '') {
        warnings.push('PTU date issued is not specified')
      } else {
        const dateValidation = validateDate(profile.ptuDateIssued, 'PTU date issued')
        if (!dateValidation.valid) {
          errors.push(...dateValidation.errors)
        }
      }
    } else if (profile.authorizationType === 'ATP') {
      // ATP-specific validation
      if (!profile.atpNumber || profile.atpNumber.trim() === '') {
        errors.push('ATP number is required')
        isComplete = false
      } else {
        const atpValidation = validateATPNumber(profile.atpNumber)
        if (!atpValidation.valid) {
          errors.push(...atpValidation.errors)
        }
      }

      if (!profile.atpDateIssued || profile.atpDateIssued.trim() === '') {
        warnings.push('ATP date issued is not specified')
      } else {
        const dateValidation = validateDate(profile.atpDateIssued, 'ATP date issued')
        if (!dateValidation.valid) {
          errors.push(...dateValidation.errors)
        }
      }
    } else if (profile.authorizationType === 'ATG') {
      // ATG-specific validation
      if (!profile.atgControlNumber || profile.atgControlNumber.trim() === '') {
        errors.push('ATG control number is required')
        isComplete = false
      }
    }

    // MIN is highly recommended
    if (!profile.min || profile.min.trim() === '') {
      warnings.push('Machine Identification Number (MIN) is not specified')
    } else {
      const minValidation = validateMIN(profile.min)
      if (!minValidation.valid) {
        errors.push(...minValidation.errors)
      }
    }

    return isComplete
  }

  private validateSupplierInfo(
    profile: Partial<FiscalMachineProfile>,
    errors: string[],
    warnings: string[]
  ): boolean {
    // Supplier info is optional but should be complete if provided
    const hasAnySupplierInfo =
      profile.supplierName ||
      profile.supplierTin ||
      profile.supplierAddress ||
      profile.accreditationNumber

    if (!hasAnySupplierInfo) {
      warnings.push('Supplier information is not provided (recommended for POS compliance)')
      return false
    }

    let isComplete = true

    // If any supplier info is provided, all should be provided
    if (!profile.supplierName || profile.supplierName.trim() === '') {
      warnings.push('Supplier name is missing')
      isComplete = false
    }

    if (!profile.supplierTin || profile.supplierTin.trim() === '') {
      warnings.push('Supplier TIN is missing')
      isComplete = false
    } else {
      const supplierTinValidation = validateTIN(profile.supplierTin)
      if (!supplierTinValidation.valid) {
        errors.push(...supplierTinValidation.errors.map((e) => `Supplier ${e.toLowerCase()}`))
      }
    }

    if (!profile.supplierAddress || profile.supplierAddress.trim() === '') {
      warnings.push('Supplier address is missing')
      isComplete = false
    }

    if (!profile.accreditationNumber || profile.accreditationNumber.trim() === '') {
      warnings.push('Accreditation number is missing')
      isComplete = false
    }

    // Validate accreditation dates if provided
    if (profile.accreditationDateIssued && profile.accreditationDateIssued.trim() !== '') {
      const dateValidation = validateDate(
        profile.accreditationDateIssued,
        'Accreditation date issued'
      )
      if (!dateValidation.valid) {
        errors.push(...dateValidation.errors)
      }
    }

    if (profile.accreditationValidUntil && profile.accreditationValidUntil.trim() !== '') {
      const dateValidation = validateDate(
        profile.accreditationValidUntil,
        'Accreditation valid until'
      )
      if (!dateValidation.valid) {
        errors.push(...dateValidation.errors)
      }

      // Check if accreditation is expired or expiring soon
      if (dateValidation.valid) {
        const validUntil = new Date(profile.accreditationValidUntil)
        const now = new Date()
        const daysUntilExpiry = Math.ceil(
          (validUntil.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        )

        if (daysUntilExpiry < 0) {
          errors.push(
            `Supplier accreditation has expired (expired ${Math.abs(daysUntilExpiry)} days ago)`
          )
        } else if (daysUntilExpiry <= 30) {
          warnings.push(`Supplier accreditation expires in ${daysUntilExpiry} days`)
        }
      }
    }

    return isComplete
  }
}
