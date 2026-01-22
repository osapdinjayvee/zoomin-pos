/**
 * ValidateInvoiceFields Use-Case
 *
 * Validates invoice fields for BIR compliance before invoice generation.
 * Checks TIN format, required fields, and business rules.
 *
 * @module use-cases/invoice
 */

import {
  validateInvoiceFields,
  type InvoiceFieldValidationInput,
  type ValidationResult,
} from '@/utils/birFieldValidator'

export interface ValidateInvoiceFieldsRequest {
  sellerTin: string
  sellerBusinessName: string
  sellerAddress: string
  transactionDate: string
  transactionTime: string
  totalAmount: number
  invoiceNumber?: string
  buyerName?: string
  buyerTin?: string
  buyerAddress?: string
  ptuNumber?: string
  atpNumber?: string
  min?: string
}

export interface ValidateInvoiceFieldsResponse {
  valid: boolean
  errors: string[]
}

export class ValidateInvoiceFields {
  async execute(request: ValidateInvoiceFieldsRequest): Promise<ValidateInvoiceFieldsResponse> {
    // Validate using BIR field validator
    const validationInput: InvoiceFieldValidationInput = {
      sellerTin: request.sellerTin,
      sellerBusinessName: request.sellerBusinessName,
      sellerAddress: request.sellerAddress,
      transactionDate: request.transactionDate,
      transactionTime: request.transactionTime,
      totalAmount: request.totalAmount,
      invoiceNumber: request.invoiceNumber,
      buyerTin: request.buyerTin,
      ptuNumber: request.ptuNumber,
      atpNumber: request.atpNumber,
      min: request.min,
    }

    const result = validateInvoiceFields(validationInput)

    return {
      valid: result.valid,
      errors: result.errors,
    }
  }
}
