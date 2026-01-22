/**
 * Invoice Number Formatter
 *
 * Utilities for formatting, parsing, and validating BIR-compliant invoice numbers.
 * Invoice numbers follow the format: PREFIX + NUMBER (padded to 5 digits)
 * Example: "VAT-2026-00001"
 *
 * @module utils
 */

export interface InvoiceNumberComponents {
  prefix: string
  number: number
  fullNumber: string
}

/**
 * Format invoice number with prefix and padding
 * Example: formatInvoiceNumber("VAT-2026-", 1) -> "VAT-2026-00001"
 */
export function formatInvoiceNumber(prefix: string, number: number, padding: number = 5): string {
  return `${prefix}${String(number).padStart(padding, '0')}`
}

/**
 * Parse invoice number into components
 * Example: "VAT-2026-00001" -> { prefix: "VAT-2026-", number: 1, fullNumber: "VAT-2026-00001" }
 */
export function parseInvoiceNumber(fullNumber: string): InvoiceNumberComponents | null {
  // Find the last continuous sequence of digits
  const match = fullNumber.match(/^(.+?)(\d+)$/)

  if (!match) {
    return null
  }

  const prefix = match[1]
  const numberString = match[2]
  const number = parseInt(numberString, 10)

  if (isNaN(number) || number < 0) {
    return null
  }

  return {
    prefix,
    number,
    fullNumber,
  }
}

/**
 * Validate invoice number format
 * Must have a prefix and a numeric sequence
 */
export function isValidInvoiceNumber(fullNumber: string): boolean {
  return parseInvoiceNumber(fullNumber) !== null
}

/**
 * Extract just the numeric part of an invoice number
 * Example: "VAT-2026-00001" -> 1
 */
export function extractInvoiceNumber(fullNumber: string): number | null {
  const components = parseInvoiceNumber(fullNumber)
  return components ? components.number : null
}

/**
 * Extract just the prefix of an invoice number
 * Example: "VAT-2026-00001" -> "VAT-2026-"
 */
export function extractInvoicePrefix(fullNumber: string): string | null {
  const components = parseInvoiceNumber(fullNumber)
  return components ? components.prefix : null
}

/**
 * Format invoice number range for display
 * Example: formatInvoiceRange("VAT-2026-", 1, 500) -> "VAT-2026-00001 to VAT-2026-00500"
 */
export function formatInvoiceRange(
  prefix: string,
  startNumber: number,
  endNumber: number,
  padding: number = 5
): string {
  const start = formatInvoiceNumber(prefix, startNumber, padding)
  const end = formatInvoiceNumber(prefix, endNumber, padding)
  return `${start} to ${end}`
}

/**
 * Check if an invoice number is within a series range
 */
export function isInvoiceInRange(
  fullNumber: string,
  seriesPrefix: string,
  startNumber: number,
  endNumber: number
): boolean {
  const components = parseInvoiceNumber(fullNumber)

  if (!components) {
    return false
  }

  // Check prefix matches
  if (components.prefix !== seriesPrefix) {
    return false
  }

  // Check number is within range
  return components.number >= startNumber && components.number <= endNumber
}

/**
 * Calculate remaining numbers in a series
 */
export function calculateRemainingNumbers(currentNumber: number, endNumber: number): number {
  return Math.max(0, endNumber - currentNumber + 1)
}

/**
 * Calculate usage percentage of a series
 */
export function calculateUsagePercentage(
  currentNumber: number,
  startNumber: number,
  endNumber: number
): number {
  const totalCapacity = endNumber - startNumber + 1
  const used = currentNumber - startNumber
  return (used / totalCapacity) * 100
}
