/**
 * GeneratePTUCard Use-Case
 *
 * Generates PTU (Permit to Use) card data for printing or display.
 * Contains all BIR-required information for POS machine compliance.
 *
 * @module use-cases/fiscal
 */

import type { FiscalMachineProfile } from '@/domain/models/invoice/FiscalMachineProfile'
import { FiscalProfileRepository } from '@/infrastructure/repositories/FiscalProfileRepository'
import { formatTIN } from '@/utils/birFieldValidator'

export interface PTUCardData {
  // Business Information
  businessName: string
  businessAddress: string
  tin: string
  tinFormatted: string
  vatRegistered: boolean

  // Authorization Information
  authorizationType: 'PTU' | 'ATP' | 'ATG'
  ptuNumber?: string
  ptuDateIssued?: string
  atpNumber?: string
  atpDateIssued?: string
  atgControlNumber?: string
  min?: string

  // Supplier Information
  supplierName?: string
  supplierTin?: string
  supplierTinFormatted?: string
  supplierAddress?: string
  accreditationNumber?: string
  accreditationDateIssued?: string
  accreditationValidUntil?: string

  // Display Labels
  authorizationLabel: string // "PTU No.", "ATP No.", or "ATG Control No."
  authorizationNumber: string
  authorizationDateLabel?: string
  authorizationDate?: string
}

export interface GeneratePTUCardRequest {
  profileId?: string
  storeId?: string
}

export interface GeneratePTUCardResponse {
  success: boolean
  cardData?: PTUCardData
  error?: string
}

export class GeneratePTUCard {
  constructor(private fiscalProfileRepository: FiscalProfileRepository) {}

  async execute(request: GeneratePTUCardRequest): Promise<GeneratePTUCardResponse> {
    try {
      // 1. Fetch fiscal profile
      let profile: FiscalMachineProfile | null = null

      if (request.profileId) {
        profile = this.fiscalProfileRepository.findById(request.profileId)
      } else if (request.storeId) {
        profile = this.fiscalProfileRepository.findActiveByStoreId(request.storeId)
      }

      if (!profile) {
        return {
          success: false,
          error: 'Fiscal profile not found',
        }
      }

      // 2. Generate card data
      const cardData = this.buildCardData(profile)

      return {
        success: true,
        cardData,
      }
    } catch (error) {
      console.error('[GeneratePTUCard] Error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error generating PTU card',
      }
    }
  }

  private buildCardData(profile: FiscalMachineProfile): PTUCardData {
    // Determine authorization label and number
    let authorizationLabel = 'Authorization No.'
    let authorizationNumber = ''
    let authorizationDateLabel: string | undefined
    let authorizationDate: string | undefined

    if (profile.authorizationType === 'PTU') {
      authorizationLabel = 'PTU No.'
      authorizationNumber = profile.ptuNumber || 'N/A'
      authorizationDateLabel = 'PTU Date Issued'
      authorizationDate = profile.ptuDateIssued
    } else if (profile.authorizationType === 'ATP') {
      authorizationLabel = 'ATP No.'
      authorizationNumber = profile.atpNumber || 'N/A'
      authorizationDateLabel = 'ATP Date Issued'
      authorizationDate = profile.atpDateIssued
    } else if (profile.authorizationType === 'ATG') {
      authorizationLabel = 'ATG Control No.'
      authorizationNumber = profile.atgControlNumber || 'N/A'
    }

    return {
      // Business Information
      businessName: profile.registeredBusinessName,
      businessAddress: profile.registeredAddress,
      tin: profile.tin,
      tinFormatted: formatTIN(profile.tin),
      vatRegistered: profile.vatRegistered,

      // Authorization Information
      authorizationType: profile.authorizationType,
      ptuNumber: profile.ptuNumber,
      ptuDateIssued: profile.ptuDateIssued,
      atpNumber: profile.atpNumber,
      atpDateIssued: profile.atpDateIssued,
      atgControlNumber: profile.atgControlNumber,
      min: profile.min,

      // Supplier Information
      supplierName: profile.supplierName,
      supplierTin: profile.supplierTin,
      supplierTinFormatted: profile.supplierTin ? formatTIN(profile.supplierTin) : undefined,
      supplierAddress: profile.supplierAddress,
      accreditationNumber: profile.accreditationNumber,
      accreditationDateIssued: profile.accreditationDateIssued,
      accreditationValidUntil: profile.accreditationValidUntil,

      // Display Labels
      authorizationLabel,
      authorizationNumber,
      authorizationDateLabel,
      authorizationDate,
    }
  }
}
