/**
 * Brand Repository
 *
 * Data access layer for Brand entities.
 * Handles all database operations for brands table.
 *
 * @module infrastructure/repositories
 */

import { getDatabase, saveDatabase } from '../database'
import type { Brand, CreateBrandInput, UpdateBrandInput } from '../../domain/models'

export class BrandRepository {
  /**
   * Create a new brand
   */
  async create(input: CreateBrandInput): Promise<Brand> {
    const db = getDatabase()
    const now = new Date().toISOString()
    const id = self.crypto.randomUUID()

    db.run(
      `INSERT INTO brands (
        id, store_id, name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?)`,
      [id, input.storeId, input.name, now, now]
    )

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Find brand by ID
   */
  findById(id: string): Brand | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM brands WHERE id = ?', [id])

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToBrand(result[0], 0)
  }

  /**
   * Find brand by name
   */
  findByName(storeId: string, name: string): Brand | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM brands WHERE store_id = ? AND name = ?', [
      storeId,
      name,
    ])

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToBrand(result[0], 0)
  }

  /**
   * Find all brands by store
   */
  findByStoreId(storeId: string): Brand[] {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM brands WHERE store_id = ? ORDER BY name', [storeId])

    if (!result.length) return []

    const brands: Brand[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      brands.push(this.mapRowToBrand(result[0], i))
    }
    return brands
  }

  /**
   * Update brand
   */
  async update(id: string, input: UpdateBrandInput): Promise<Brand> {
    const db = getDatabase()
    const now = new Date().toISOString()

    const updates: string[] = []
    const values: any[] = []

    if (input.name !== undefined) {
      updates.push('name = ?')
      values.push(input.name)
    }

    updates.push('updated_at = ?')
    values.push(now)
    values.push(id)

    db.run(`UPDATE brands SET ${updates.join(', ')} WHERE id = ?`, values)

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Delete brand
   */
  async delete(id: string): Promise<void> {
    const db = getDatabase()
    db.run('DELETE FROM brands WHERE id = ?', [id])
    await saveDatabase()
  }

  /**
   * Check if brand has products
   */
  hasProducts(id: string): boolean {
    const db = getDatabase()
    const result = db.exec('SELECT COUNT(*) as count FROM products WHERE brand_id = ?', [id])

    if (!result.length || !result[0].values.length) return false

    return (result[0].values[0][0] as number) > 0
  }

  /**
   * Map database row to Brand entity
   */
  private mapRowToBrand(result: any, index: number): Brand {
    const columns = result.columns
    const row = result.values[index]

    return {
      id: row[columns.indexOf('id')] as string,
      storeId: row[columns.indexOf('store_id')] as string,
      name: row[columns.indexOf('name')] as string,
      createdAt: row[columns.indexOf('created_at')] as string,
      updatedAt: row[columns.indexOf('updated_at')] as string,
    }
  }
}
