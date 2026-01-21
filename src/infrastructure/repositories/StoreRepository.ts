/**
 * Store Repository
 *
 * Data access layer for Store entities.
 * Handles all database operations for stores table.
 *
 * @module infrastructure/repositories
 */

import { getDatabase, saveDatabase } from '../database'
import type { Store, CreateStoreInput } from '../../domain/models'

export class StoreRepository {
  /**
   * Create a new store
   */
  async create(input: CreateStoreInput): Promise<Store> {
    const db = getDatabase()
    const now = new Date().toISOString()
    const id = self.crypto.randomUUID()

    db.run(
      `INSERT INTO stores (
        id, store_name, business_name, tin, branch_code,
        address, city, postal_code, phone, email,
        vat_registered, vat_rate, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.storeName,
        input.businessName,
        input.tin,
        input.branchCode || null,
        input.address,
        input.city,
        input.postalCode || null,
        input.phone || null,
        input.email || null,
        input.vatRegistered ? 1 : 0,
        input.vatRate,
        now,
        now,
      ]
    )

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Find store by ID
   */
  findById(id: string): Store | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM stores WHERE id = ?', [id])

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToStore(result[0], 0)
  }

  /**
   * Get all stores
   */
  findAll(): Store[] {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM stores ORDER BY created_at DESC')

    if (!result.length) return []

    const stores: Store[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      stores.push(this.mapRowToStore(result[0], i))
    }
    return stores
  }

  /**
   * Get the first store (primary store for single-store mode)
   */
  getFirst(): Store | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM stores ORDER BY created_at ASC LIMIT 1')

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToStore(result[0], 0)
  }

  /**
   * Check if any stores exist
   */
  hasStores(): boolean {
    const db = getDatabase()
    const result = db.exec('SELECT COUNT(*) as count FROM stores')

    if (!result.length || !result[0].values.length) return false

    return (result[0].values[0][0] as number) > 0
  }

  /**
   * Map database row to Store domain model
   * sql.js returns results as { columns: string[], values: any[][] }
   */
  private mapRowToStore(result: { columns: string[]; values: any[][] }, rowIndex: number): Store {
    const row = result.values[rowIndex]
    const cols = result.columns

    return {
      id: row[cols.indexOf('id')] as string,
      storeName: row[cols.indexOf('store_name')] as string,
      businessName: row[cols.indexOf('business_name')] as string,
      tin: row[cols.indexOf('tin')] as string,
      branchCode: row[cols.indexOf('branch_code')] as string | undefined,
      address: row[cols.indexOf('address')] as string,
      city: row[cols.indexOf('city')] as string,
      postalCode: row[cols.indexOf('postal_code')] as string | undefined,
      phone: row[cols.indexOf('phone')] as string | undefined,
      email: row[cols.indexOf('email')] as string | undefined,
      vatRegistered: row[cols.indexOf('vat_registered')] === 1,
      vatRate: row[cols.indexOf('vat_rate')] as number,
      createdAt: row[cols.indexOf('created_at')] as string,
      updatedAt: row[cols.indexOf('updated_at')] as string,
    }
  }
}
