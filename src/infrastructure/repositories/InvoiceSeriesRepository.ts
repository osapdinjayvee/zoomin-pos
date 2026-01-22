/**
 * InvoiceSeries Repository
 *
 * Data access layer for InvoiceSeries entities.
 * CRITICAL: Handles atomic invoice number allocation with database locking.
 *
 * @module infrastructure/repositories
 */

import { getDatabase, saveDatabase } from '../database'
import type {
  InvoiceSeries,
  CreateInvoiceSeriesInput,
  UpdateInvoiceSeriesInput,
  InvoiceSeriesWithStats,
} from '../../domain/models'

export class InvoiceSeriesRepository {
  /**
   * Create a new invoice series
   */
  async create(input: CreateInvoiceSeriesInput): Promise<InvoiceSeries> {
    const db = getDatabase()
    const now = new Date().toISOString()
    const id = self.crypto.randomUUID()

    db.run(
      `INSERT INTO invoice_series (
        id, store_id, fiscal_profile_id,
        series_name, series_prefix, document_type, vat_type,
        starting_number, ending_number, current_number,
        atp_number, atp_valid_from, atp_valid_until,
        is_active, total_issued, total_voided,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.storeId,
        input.fiscalProfileId || null,
        input.seriesName,
        input.seriesPrefix,
        input.documentType,
        input.vatType,
        input.startingNumber,
        input.endingNumber,
        input.startingNumber, // current_number starts at starting_number
        input.atpNumber || null,
        input.atpValidFrom || null,
        input.atpValidUntil || null,
        input.isActive ? 1 : 0,
        0, // total_issued
        0, // total_voided
        now,
        now,
      ]
    )

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Find series by ID
   */
  findById(id: string): InvoiceSeries | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM invoice_series WHERE id = ?', [id])

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToSeries(result[0], 0)
  }

  /**
   * Find all series by store
   */
  findByStoreId(storeId: string, activeOnly: boolean = false): InvoiceSeries[] {
    const db = getDatabase()
    const sql = activeOnly
      ? 'SELECT * FROM invoice_series WHERE store_id = ? AND is_active = 1 ORDER BY created_at DESC'
      : 'SELECT * FROM invoice_series WHERE store_id = ? ORDER BY created_at DESC'

    const result = db.exec(sql, [storeId])

    if (!result.length) return []

    const series: InvoiceSeries[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      series.push(this.mapRowToSeries(result[0], i))
    }
    return series
  }

  /**
   * Find active series matching document type and VAT type
   * Used for automatic series selection
   */
  findActiveByType(
    storeId: string,
    documentType: string,
    vatType: string
  ): InvoiceSeries | null {
    const db = getDatabase()
    const result = db.exec(
      `SELECT * FROM invoice_series
       WHERE store_id = ? AND document_type = ? AND vat_type = ? AND is_active = 1
       ORDER BY created_at DESC
       LIMIT 1`,
      [storeId, documentType, vatType]
    )

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToSeries(result[0], 0)
  }

  /**
   * Allocate next invoice number (ATOMIC OPERATION)
   * Uses database transaction to prevent race conditions
   */
  async allocateNextNumber(seriesId: string): Promise<{ invoiceNumber: string; fullNumber: string }> {
    const db = getDatabase()
    const now = new Date().toISOString()

    try {
      db.run('BEGIN IMMEDIATE TRANSACTION') // IMMEDIATE = lock immediately

      // Fetch current series with lock
      const result = db.exec('SELECT * FROM invoice_series WHERE id = ?', [seriesId])

      if (!result.length || !result[0].values.length) {
        throw new Error('Invoice series not found')
      }

      const series = this.mapRowToSeries(result[0], 0)

      // Verify series is active
      if (!series.isActive) {
        throw new Error('Invoice series is not active')
      }

      // Check if series has reached its limit
      if (series.currentNumber > series.endingNumber) {
        throw new Error(`Invoice series has reached its limit (${series.endingNumber})`)
      }

      const allocatedNumber = series.currentNumber
      const fullNumber = `${series.seriesPrefix}${String(allocatedNumber).padStart(5, '0')}`

      // Increment current_number and total_issued atomically
      db.run(
        `UPDATE invoice_series
         SET current_number = current_number + 1,
             total_issued = total_issued + 1,
             updated_at = ?
         WHERE id = ?`,
        [now, seriesId]
      )

      db.run('COMMIT')
      await saveDatabase()

      return {
        invoiceNumber: String(allocatedNumber),
        fullNumber,
      }
    } catch (error) {
      db.run('ROLLBACK')
      throw error
    }
  }

  /**
   * Increment voided count (when invoice is voided)
   */
  async incrementVoidedCount(seriesId: string): Promise<void> {
    const db = getDatabase()
    const now = new Date().toISOString()

    db.run(
      `UPDATE invoice_series
       SET total_voided = total_voided + 1,
           updated_at = ?
       WHERE id = ?`,
      [now, seriesId]
    )

    await saveDatabase()
  }

  /**
   * Update series
   */
  async update(id: string, input: UpdateInvoiceSeriesInput): Promise<InvoiceSeries> {
    const db = getDatabase()
    const now = new Date().toISOString()

    const updates: string[] = []
    const values: any[] = []

    if (input.seriesName !== undefined) {
      updates.push('series_name = ?')
      values.push(input.seriesName)
    }
    if (input.fiscalProfileId !== undefined) {
      updates.push('fiscal_profile_id = ?')
      values.push(input.fiscalProfileId || null)
    }
    if (input.atpNumber !== undefined) {
      updates.push('atp_number = ?')
      values.push(input.atpNumber || null)
    }
    if (input.atpValidFrom !== undefined) {
      updates.push('atp_valid_from = ?')
      values.push(input.atpValidFrom || null)
    }
    if (input.atpValidUntil !== undefined) {
      updates.push('atp_valid_until = ?')
      values.push(input.atpValidUntil || null)
    }
    if (input.isActive !== undefined) {
      updates.push('is_active = ?')
      values.push(input.isActive ? 1 : 0)
    }

    if (updates.length === 0) {
      return this.findById(id)!
    }

    updates.push('updated_at = ?')
    values.push(now)
    values.push(id)

    db.run(`UPDATE invoice_series SET ${updates.join(', ')} WHERE id = ?`, values)

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Get series with statistics
   */
  findByIdWithStats(id: string): InvoiceSeriesWithStats | null {
    const series = this.findById(id)
    if (!series) return null

    const remainingNumbers = series.endingNumber - series.currentNumber + 1
    const totalCapacity = series.endingNumber - series.startingNumber + 1
    const usagePercentage = (series.totalIssued / totalCapacity) * 100
    const isNearingEnd = remainingNumbers < 100

    return {
      ...series,
      remainingNumbers,
      usagePercentage,
      isNearingEnd,
    }
  }

  /**
   * Get all series with statistics
   */
  findByStoreIdWithStats(storeId: string, activeOnly: boolean = false): InvoiceSeriesWithStats[] {
    const allSeries = this.findByStoreId(storeId, activeOnly)

    return allSeries.map((series) => {
      const remainingNumbers = series.endingNumber - series.currentNumber + 1
      const totalCapacity = series.endingNumber - series.startingNumber + 1
      const usagePercentage = (series.totalIssued / totalCapacity) * 100
      const isNearingEnd = remainingNumbers < 100

      return {
        ...series,
        remainingNumbers,
        usagePercentage,
        isNearingEnd,
      }
    })
  }

  /**
   * Map database row to InvoiceSeries entity
   */
  private mapRowToSeries(result: any, index: number): InvoiceSeries {
    const columns = result.columns
    const row = result.values[index]

    return {
      id: row[columns.indexOf('id')] as string,
      storeId: row[columns.indexOf('store_id')] as string,
      fiscalProfileId: row[columns.indexOf('fiscal_profile_id')] as string | undefined,
      seriesName: row[columns.indexOf('series_name')] as string,
      seriesPrefix: row[columns.indexOf('series_prefix')] as string,
      documentType: row[columns.indexOf('document_type')] as any,
      vatType: row[columns.indexOf('vat_type')] as any,
      startingNumber: row[columns.indexOf('starting_number')] as number,
      endingNumber: row[columns.indexOf('ending_number')] as number,
      currentNumber: row[columns.indexOf('current_number')] as number,
      atpNumber: row[columns.indexOf('atp_number')] as string | undefined,
      atpValidFrom: row[columns.indexOf('atp_valid_from')] as string | undefined,
      atpValidUntil: row[columns.indexOf('atp_valid_until')] as string | undefined,
      isActive: row[columns.indexOf('is_active')] === 1,
      totalIssued: row[columns.indexOf('total_issued')] as number,
      totalVoided: row[columns.indexOf('total_voided')] as number,
      createdAt: row[columns.indexOf('created_at')] as string,
      updatedAt: row[columns.indexOf('updated_at')] as string,
    }
  }
}
