/**
 * TaxClass Repository
 *
 * Data access layer for TaxClass entities.
 * Handles all database operations for tax_classes table.
 *
 * @module infrastructure/repositories
 */

import { getDatabase, saveDatabase } from '../database'
import type { TaxClass, CreateTaxClassInput, UpdateTaxClassInput } from '../../domain/models'

export class TaxClassRepository {
  /**
   * Create a new tax class
   */
  async create(input: CreateTaxClassInput): Promise<TaxClass> {
    const db = getDatabase()
    const now = new Date().toISOString()
    const id = self.crypto.randomUUID()

    db.run(
      `INSERT INTO tax_classes (
        id, store_id, code, rate, display_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, input.storeId, input.code, input.rate, input.displayName, now, now]
    )

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Find tax class by ID
   */
  findById(id: string): TaxClass | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM tax_classes WHERE id = ?', [id])

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToTaxClass(result[0], 0)
  }

  /**
   * Find tax class by code
   */
  findByCode(storeId: string, code: string): TaxClass | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM tax_classes WHERE store_id = ? AND code = ?', [
      storeId,
      code,
    ])

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToTaxClass(result[0], 0)
  }

  /**
   * Find all tax classes by store
   */
  findByStoreId(storeId: string): TaxClass[] {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM tax_classes WHERE store_id = ? ORDER BY display_name', [
      storeId,
    ])

    if (!result.length) return []

    const taxClasses: TaxClass[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      taxClasses.push(this.mapRowToTaxClass(result[0], i))
    }
    return taxClasses
  }

  /**
   * Update tax class
   */
  async update(id: string, input: UpdateTaxClassInput): Promise<TaxClass> {
    const db = getDatabase()
    const now = new Date().toISOString()

    const updates: string[] = []
    const values: any[] = []

    if (input.rate !== undefined) {
      updates.push('rate = ?')
      values.push(input.rate)
    }
    if (input.displayName !== undefined) {
      updates.push('display_name = ?')
      values.push(input.displayName)
    }

    updates.push('updated_at = ?')
    values.push(now)
    values.push(id)

    db.run(`UPDATE tax_classes SET ${updates.join(', ')} WHERE id = ?`, values)

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Delete tax class
   */
  async delete(id: string): Promise<void> {
    const db = getDatabase()
    db.run('DELETE FROM tax_classes WHERE id = ?', [id])
    await saveDatabase()
  }

  /**
   * Map database row to TaxClass entity
   */
  private mapRowToTaxClass(result: any, index: number): TaxClass {
    const columns = result.columns
    const row = result.values[index]

    return {
      id: row[columns.indexOf('id')] as string,
      storeId: row[columns.indexOf('store_id')] as string,
      code: row[columns.indexOf('code')] as any,
      rate: row[columns.indexOf('rate')] as number,
      displayName: row[columns.indexOf('display_name')] as string,
      createdAt: row[columns.indexOf('created_at')] as string,
      updatedAt: row[columns.indexOf('updated_at')] as string,
    }
  }
}
