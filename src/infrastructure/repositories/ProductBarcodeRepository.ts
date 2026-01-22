/**
 * ProductBarcode Repository
 *
 * Data access layer for ProductBarcode entities.
 * Handles all database operations for product_barcodes table.
 *
 * @module infrastructure/repositories
 */

import { getDatabase, saveDatabase } from '../database'
import type {
  ProductBarcode,
  CreateProductBarcodeInput,
  UpdateProductBarcodeInput,
} from '../../domain/models'

export class ProductBarcodeRepository {
  /**
   * Create a new barcode
   */
  async create(input: CreateProductBarcodeInput): Promise<ProductBarcode> {
    const db = getDatabase()
    const now = new Date().toISOString()
    const id = self.crypto.randomUUID()

    db.run(
      `INSERT INTO product_barcodes (
        id, product_id, barcode, barcode_type, is_primary, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [id, input.productId, input.barcode, input.barcodeType, input.isPrimary ? 1 : 0, now]
    )

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Find barcode by ID
   */
  findById(id: string): ProductBarcode | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM product_barcodes WHERE id = ?', [id])

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToBarcode(result[0], 0)
  }

  /**
   * Find product by barcode (fast lookup for scanning)
   */
  findByBarcode(barcode: string): ProductBarcode | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM product_barcodes WHERE barcode = ?', [barcode])

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToBarcode(result[0], 0)
  }

  /**
   * Find all barcodes for a product
   */
  findByProductId(productId: string): ProductBarcode[] {
    const db = getDatabase()
    const result = db.exec(
      'SELECT * FROM product_barcodes WHERE product_id = ? ORDER BY is_primary DESC, created_at',
      [productId]
    )

    if (!result.length) return []

    const barcodes: ProductBarcode[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      barcodes.push(this.mapRowToBarcode(result[0], i))
    }
    return barcodes
  }

  /**
   * Get primary barcode for product
   */
  findPrimaryByProductId(productId: string): ProductBarcode | null {
    const db = getDatabase()
    const result = db.exec(
      'SELECT * FROM product_barcodes WHERE product_id = ? AND is_primary = 1',
      [productId]
    )

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToBarcode(result[0], 0)
  }

  /**
   * Update barcode
   */
  async update(id: string, input: UpdateProductBarcodeInput): Promise<ProductBarcode> {
    const db = getDatabase()

    const updates: string[] = []
    const values: any[] = []

    if (input.barcodeType !== undefined) {
      updates.push('barcode_type = ?')
      values.push(input.barcodeType)
    }
    if (input.isPrimary !== undefined) {
      updates.push('is_primary = ?')
      values.push(input.isPrimary ? 1 : 0)
    }

    if (updates.length === 0) return this.findById(id)!

    values.push(id)

    db.run(`UPDATE product_barcodes SET ${updates.join(', ')} WHERE id = ?`, values)

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Set primary barcode (unsets others for same product)
   */
  async setPrimary(id: string): Promise<void> {
    const db = getDatabase()

    // Get product ID
    const barcode = this.findById(id)
    if (!barcode) return

    // Unset all primaries for this product
    db.run('UPDATE product_barcodes SET is_primary = 0 WHERE product_id = ?', [barcode.productId])

    // Set this one as primary
    db.run('UPDATE product_barcodes SET is_primary = 1 WHERE id = ?', [id])

    await saveDatabase()
  }

  /**
   * Delete barcode
   */
  async delete(id: string): Promise<void> {
    const db = getDatabase()
    db.run('DELETE FROM product_barcodes WHERE id = ?', [id])
    await saveDatabase()
  }

  /**
   * Check if barcode exists
   */
  exists(barcode: string): boolean {
    const db = getDatabase()
    const result = db.exec('SELECT COUNT(*) as count FROM product_barcodes WHERE barcode = ?', [
      barcode,
    ])

    if (!result.length || !result[0].values.length) return false

    return (result[0].values[0][0] as number) > 0
  }

  /**
   * Search barcodes by partial match (for autocomplete)
   */
  searchBarcodes(query: string, limit: number = 10): ProductBarcode[] {
    const db = getDatabase()
    const result = db.exec(
      'SELECT * FROM product_barcodes WHERE barcode LIKE ? LIMIT ?',
      [`%${query}%`, limit]
    )

    if (!result.length) return []

    const barcodes: ProductBarcode[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      barcodes.push(this.mapRowToBarcode(result[0], i))
    }
    return barcodes
  }

  /**
   * Map database row to ProductBarcode entity
   */
  private mapRowToBarcode(result: any, index: number): ProductBarcode {
    const columns = result.columns
    const row = result.values[index]

    return {
      id: row[columns.indexOf('id')] as string,
      productId: row[columns.indexOf('product_id')] as string,
      barcode: row[columns.indexOf('barcode')] as string,
      barcodeType: row[columns.indexOf('barcode_type')] as any,
      isPrimary: row[columns.indexOf('is_primary')] === 1,
      createdAt: row[columns.indexOf('created_at')] as string,
    }
  }
}
