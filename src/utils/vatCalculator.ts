/**
 * VAT Calculator Utility
 *
 * Provides VAT calculation formulas for Philippine tax compliance.
 * Uses tax-inclusive calculation (price already includes VAT).
 *
 * Philippine VAT Formula:
 * - VAT Amount = Total Amount / 1.12 * 0.12
 * - Net Amount (Vatable Sales) = Total Amount / 1.12
 *
 * @module utils
 */

export interface VATCalculationResult {
  totalAmount: number // Total amount paid (VAT-inclusive)
  vatableAmount: number // Net amount subject to VAT (before VAT)
  vatAmount: number // VAT amount (12%)
  vatExemptAmount: number // VAT-exempt amount
  zeroRatedAmount: number // Zero-rated amount
}

export interface VATCalculationInput {
  totalAmount: number // Total amount in centavos
  vatRate: number // VAT rate as decimal (e.g., 0.12 for 12%)
  vatType: 'VAT' | 'NON_VAT' | 'ZERO_RATED' | 'VAT_EXEMPT'
}

/**
 * Calculate VAT breakdown from total amount
 * Uses tax-inclusive formula: VAT = Total / (1 + Rate) * Rate
 */
export function calculateVAT(input: VATCalculationInput): VATCalculationResult {
  const { totalAmount, vatRate, vatType } = input

  if (vatType === 'VAT') {
    // Tax-inclusive calculation
    const divisor = 1 + vatRate // e.g., 1.12 for 12% VAT
    const vatableAmount = Math.round(totalAmount / divisor)
    const vatAmount = totalAmount - vatableAmount

    return {
      totalAmount,
      vatableAmount,
      vatAmount,
      vatExemptAmount: 0,
      zeroRatedAmount: 0,
    }
  } else if (vatType === 'VAT_EXEMPT') {
    return {
      totalAmount,
      vatableAmount: 0,
      vatAmount: 0,
      vatExemptAmount: totalAmount,
      zeroRatedAmount: 0,
    }
  } else if (vatType === 'ZERO_RATED') {
    return {
      totalAmount,
      vatableAmount: 0,
      vatAmount: 0,
      vatExemptAmount: 0,
      zeroRatedAmount: totalAmount,
    }
  } else {
    // NON_VAT (treated as VAT-exempt)
    return {
      totalAmount,
      vatableAmount: 0,
      vatAmount: 0,
      vatExemptAmount: totalAmount,
      zeroRatedAmount: 0,
    }
  }
}

/**
 * Calculate VAT for a line item
 */
export function calculateLineVAT(
  lineTotal: number,
  vatRate: number,
  vatType: 'VAT' | 'NON_VAT' | 'ZERO_RATED' | 'VAT_EXEMPT'
): { vatableAmount: number; vatAmount: number } {
  if (vatType !== 'VAT') {
    return {
      vatableAmount: 0,
      vatAmount: 0,
    }
  }

  // Tax-inclusive calculation
  const divisor = 1 + vatRate
  const vatableAmount = Math.round(lineTotal / divisor)
  const vatAmount = lineTotal - vatableAmount

  return {
    vatableAmount,
    vatAmount,
  }
}

/**
 * Format VAT rate as percentage string
 * Example: 0.12 -> "12%"
 */
export function formatVATRate(rate: number): string {
  return `${(rate * 100).toFixed(0)}%`
}

/**
 * Format amount in Philippine Peso
 * Example: 10050 (centavos) -> "₱100.50"
 */
export function formatPeso(centavos: number): string {
  const pesos = centavos / 100
  return `₱${pesos.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

/**
 * Parse peso string to centavos
 * Example: "₱100.50" or "100.50" -> 10050
 */
export function parsePeso(pesoString: string): number {
  const cleaned = pesoString.replace(/[₱,\s]/g, '')
  const pesos = parseFloat(cleaned)
  return Math.round(pesos * 100)
}

/**
 * Aggregate VAT calculations from multiple line items
 */
export function aggregateVAT(lines: VATCalculationResult[]): VATCalculationResult {
  return lines.reduce(
    (acc, line) => ({
      totalAmount: acc.totalAmount + line.totalAmount,
      vatableAmount: acc.vatableAmount + line.vatableAmount,
      vatAmount: acc.vatAmount + line.vatAmount,
      vatExemptAmount: acc.vatExemptAmount + line.vatExemptAmount,
      zeroRatedAmount: acc.zeroRatedAmount + line.zeroRatedAmount,
    }),
    {
      totalAmount: 0,
      vatableAmount: 0,
      vatAmount: 0,
      vatExemptAmount: 0,
      zeroRatedAmount: 0,
    }
  )
}
