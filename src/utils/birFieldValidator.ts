/**
 * BIR Field Validator
 *
 * Validation utilities for Philippine BIR (Bureau of Internal Revenue) compliance.
 * Validates TIN format, business names, addresses, and other required fields.
 *
 * @module utils
 */

export interface ValidationResult {
  valid: boolean
  errors: string[]
}

/**
 * Validate Philippine TIN (Tax Identification Number) format
 * Valid formats:
 * - XXX-XXX-XXX-XXX (12 digits with dashes)
 * - XXXXXXXXXXXX (12 digits without dashes)
 */
export function validateTIN(tin: string): ValidationResult {
  const errors: string[] = []

  if (!tin || tin.trim() === '') {
    errors.push('TIN is required')
    return { valid: false, errors }
  }

  // Remove dashes for validation
  const cleanTIN = tin.replace(/-/g, '')

  // Must be exactly 12 digits
  if (!/^\d{12}$/.test(cleanTIN)) {
    errors.push('TIN must be exactly 12 digits (format: XXX-XXX-XXX-XXX)')
  }

  // If formatted with dashes, must match XXX-XXX-XXX-XXX pattern
  if (tin.includes('-') && !/^\d{3}-\d{3}-\d{3}-\d{3}$/.test(tin)) {
    errors.push('TIN format must be XXX-XXX-XXX-XXX')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Format TIN with dashes for display
 * Example: "123456789012" -> "123-456-789-012"
 */
export function formatTIN(tin: string): string {
  const cleanTIN = tin.replace(/-/g, '')

  if (cleanTIN.length !== 12) {
    return tin // Return as-is if invalid
  }

  return `${cleanTIN.slice(0, 3)}-${cleanTIN.slice(3, 6)}-${cleanTIN.slice(6, 9)}-${cleanTIN.slice(9, 12)}`
}

/**
 * Validate business name
 */
export function validateBusinessName(name: string): ValidationResult {
  const errors: string[] = []

  if (!name || name.trim() === '') {
    errors.push('Business name is required')
  } else if (name.trim().length < 3) {
    errors.push('Business name must be at least 3 characters')
  } else if (name.length > 200) {
    errors.push('Business name must not exceed 200 characters')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Validate business address
 */
export function validateAddress(address: string): ValidationResult {
  const errors: string[] = []

  if (!address || address.trim() === '') {
    errors.push('Address is required')
  } else if (address.trim().length < 10) {
    errors.push('Address must be at least 10 characters')
  } else if (address.length > 500) {
    errors.push('Address must not exceed 500 characters')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Validate PTU (Permit to Use) number
 */
export function validatePTUNumber(ptuNumber: string): ValidationResult {
  const errors: string[] = []

  if (!ptuNumber || ptuNumber.trim() === '') {
    errors.push('PTU number is required')
    return { valid: false, errors }
  }

  // PTU format varies, but generally alphanumeric with dashes
  if (ptuNumber.length < 5) {
    errors.push('PTU number must be at least 5 characters')
  } else if (ptuNumber.length > 50) {
    errors.push('PTU number must not exceed 50 characters')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Validate ATP (Authority to Print) number
 */
export function validateATPNumber(atpNumber: string): ValidationResult {
  const errors: string[] = []

  if (!atpNumber || atpNumber.trim() === '') {
    errors.push('ATP number is required')
    return { valid: false, errors }
  }

  // ATP format varies, but generally alphanumeric with dashes
  if (atpNumber.length < 5) {
    errors.push('ATP number must be at least 5 characters')
  } else if (atpNumber.length > 50) {
    errors.push('ATP number must not exceed 50 characters')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Validate MIN (Machine Identification Number)
 */
export function validateMIN(min: string): ValidationResult {
  const errors: string[] = []

  if (!min || min.trim() === '') {
    errors.push('MIN is required')
    return { valid: false, errors }
  }

  // MIN is typically alphanumeric
  if (min.length < 5) {
    errors.push('MIN must be at least 5 characters')
  } else if (min.length > 50) {
    errors.push('MIN must not exceed 50 characters')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Validate date format (ISO 8601: YYYY-MM-DD)
 */
export function validateDate(date: string, fieldName: string = 'Date'): ValidationResult {
  const errors: string[] = []

  if (!date || date.trim() === '') {
    errors.push(`${fieldName} is required`)
    return { valid: false, errors }
  }

  // Check ISO 8601 format
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    errors.push(`${fieldName} must be in YYYY-MM-DD format`)
  } else {
    // Validate it's a real date
    const dateObj = new Date(date)
    if (isNaN(dateObj.getTime())) {
      errors.push(`${fieldName} is not a valid date`)
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Validate time format (HH:MM:SS)
 */
export function validateTime(time: string, fieldName: string = 'Time'): ValidationResult {
  const errors: string[] = []

  if (!time || time.trim() === '') {
    errors.push(`${fieldName} is required`)
    return { valid: false, errors }
  }

  // Check HH:MM:SS format
  if (!/^\d{2}:\d{2}:\d{2}$/.test(time)) {
    errors.push(`${fieldName} must be in HH:MM:SS format`)
  } else {
    const [hours, minutes, seconds] = time.split(':').map(Number)
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59 || seconds < 0 || seconds > 59) {
      errors.push(`${fieldName} is not a valid time`)
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Validate amount (must be positive)
 */
export function validateAmount(amount: number, fieldName: string = 'Amount'): ValidationResult {
  const errors: string[] = []

  if (amount === undefined || amount === null) {
    errors.push(`${fieldName} is required`)
  } else if (isNaN(amount)) {
    errors.push(`${fieldName} must be a number`)
  } else if (amount < 0) {
    errors.push(`${fieldName} must be positive`)
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Validate invoice number format
 */
export function validateInvoiceNumber(invoiceNumber: string): ValidationResult {
  const errors: string[] = []

  if (!invoiceNumber || invoiceNumber.trim() === '') {
    errors.push('Invoice number is required')
    return { valid: false, errors }
  }

  // Invoice number must have a prefix and numeric sequence
  if (!/^.+\d+$/.test(invoiceNumber)) {
    errors.push('Invoice number must have a prefix and numeric sequence')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Comprehensive invoice field validation
 * Returns all validation errors for an invoice
 */
export interface InvoiceFieldValidationInput {
  sellerTin: string
  sellerBusinessName: string
  sellerAddress: string
  transactionDate: string
  transactionTime: string
  totalAmount: number
  invoiceNumber?: string
  buyerTin?: string
  ptuNumber?: string
  atpNumber?: string
  min?: string
}

export function validateInvoiceFields(
  input: InvoiceFieldValidationInput
): ValidationResult {
  const allErrors: string[] = []

  // Validate required seller fields
  const tinResult = validateTIN(input.sellerTin)
  allErrors.push(...tinResult.errors)

  const businessNameResult = validateBusinessName(input.sellerBusinessName)
  allErrors.push(...businessNameResult.errors)

  const addressResult = validateAddress(input.sellerAddress)
  allErrors.push(...addressResult.errors)

  // Validate transaction date/time
  const dateResult = validateDate(input.transactionDate, 'Transaction date')
  allErrors.push(...dateResult.errors)

  const timeResult = validateTime(input.transactionTime, 'Transaction time')
  allErrors.push(...timeResult.errors)

  // Validate amount
  const amountResult = validateAmount(input.totalAmount, 'Total amount')
  allErrors.push(...amountResult.errors)

  // Validate optional fields if provided
  if (input.invoiceNumber) {
    const invoiceNumberResult = validateInvoiceNumber(input.invoiceNumber)
    allErrors.push(...invoiceNumberResult.errors)
  }

  if (input.buyerTin && input.buyerTin.trim() !== '') {
    const buyerTinResult = validateTIN(input.buyerTin)
    allErrors.push(...buyerTinResult.errors.map((e) => `Buyer ${e.toLowerCase()}`))
  }

  if (input.ptuNumber && input.ptuNumber.trim() !== '') {
    const ptuResult = validatePTUNumber(input.ptuNumber)
    allErrors.push(...ptuResult.errors)
  }

  if (input.atpNumber && input.atpNumber.trim() !== '') {
    const atpResult = validateATPNumber(input.atpNumber)
    allErrors.push(...atpResult.errors)
  }

  if (input.min && input.min.trim() !== '') {
    const minResult = validateMIN(input.min)
    allErrors.push(...minResult.errors)
  }

  return {
    valid: allErrors.length === 0,
    errors: allErrors,
  }
}
