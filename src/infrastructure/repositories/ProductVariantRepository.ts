/**
 * ProductVariant Repository
 *
 * Data access layer for ProductVariant entities.
 * Handles all database operations for product_variants table.
 *
 * @module infrastructure/repositories
 */

import { getDatabase, saveDatabase } from '../database'
import type {
  ProductVariant,
  CreateProductVariantInput,
  UpdateProductVariantInput,
  ProductVariantWithProduct,
} from '../../domain/models'

export class ProductVariantRepository {
  /**
   * Create a new product variant
   */
  async create(input: CreateProductVariantInput): Promise<ProductVariant> {
    const db = getDatabase()
    const now = new Date().toISOString()
    const id = self.crypto.randomUUID()

    db.run(
      `INSERT INTO product_variants (
        id, product_id, sku, name, attributes, price, cost, barcode,
        track_inventory, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.productId,
        input.sku,
        input.name,
        JSON.stringify(input.attributes),
        input.price || null,
        input.cost || null,
        input.barcode || null,
        input.trackInventory ? 1 : 0,
        input.isActive ? 1 : 0,
        now,
        now,
      ]
    )

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Find variant by ID
   */
  findById(id: string): ProductVariant | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM product_variants WHERE id = ?', [id])

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToVariant(result[0], 0)
  }

  /**
   * Find variant by SKU within a product
   */
  findBySku(productId: string, sku: string): ProductVariant | null {
    const db = getDatabase()
    const result = db.exec(
      'SELECT * FROM product_variants WHERE product_id = ? AND sku = ?',
      [productId, sku]
    )

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToVariant(result[0], 0)
  }

  /**
   * Find all variants for a product
   */
  findByProductId(productId: string, activeOnly: boolean = false): ProductVariant[] {
    const db = getDatabase()
    const sql = activeOnly
      ? 'SELECT * FROM product_variants WHERE product_id = ? AND is_active = 1 ORDER BY name'
      : 'SELECT * FROM product_variants WHERE product_id = ? ORDER BY name'

    const result = db.exec(sql, [productId])

    if (!result.length) return []

    const variants: ProductVariant[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      variants.push(this.mapRowToVariant(result[0], i))
    }
    return variants
  }

  /**
   * Find variant by barcode
   */
  findByBarcode(barcode: string): ProductVariant | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM product_variants WHERE barcode = ?', [barcode])

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToVariant(result[0], 0)
  }

  /**
   * Check if variant with attributes already exists for product
   */
  findByAttributes(productId: string, attributes: Record<string, string>): ProductVariant | null {
    const db = getDatabase()
    const attributesJson = JSON.stringify(attributes)
    const result = db.exec(
      'SELECT * FROM product_variants WHERE product_id = ? AND attributes = ?',
      [productId, attributesJson]
    )

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToVariant(result[0], 0)
  }

  /**
   * Update variant
   */
  async update(id: string, input: UpdateProductVariantInput): Promise<ProductVariant> {
    const db = getDatabase()
    const now = new Date().toISOString()

    const updates: string[] = []
    const values: any[] = []

    if (input.sku !== undefined) {
      updates.push('sku = ?')
      values.push(input.sku)
    }
    if (input.name !== undefined) {
      updates.push('name = ?')
      values.push(input.name)
    }
    if (input.attributes !== undefined) {
      updates.push('attributes = ?')
      values.push(JSON.stringify(input.attributes))
    }
    if (input.price !== undefined) {
      updates.push('price = ?')
      values.push(input.price || null)
    }
    if (input.cost !== undefined) {
      updates.push('cost = ?')
      values.push(input.cost || null)
    }
    if (input.barcode !== undefined) {
      updates.push('barcode = ?')
      values.push(input.barcode || null)
    }
    if (input.trackInventory !== undefined) {
      updates.push('track_inventory = ?')
      values.push(input.trackInventory ? 1 : 0)
    }
    if (input.isActive !== undefined) {
      updates.push('is_active = ?')
      values.push(input.isActive ? 1 : 0)
    }

    updates.push('updated_at = ?')
    values.push(now)
    values.push(id)

    db.run(`UPDATE product_variants SET ${updates.join(', ')} WHERE id = ?`, values)

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Delete variant
   */
  async delete(id: string): Promise<void> {
    const db = getDatabase()
    db.run('DELETE FROM product_variants WHERE id = ?', [id])
    await saveDatabase()
  }

  /**
   * Count variants for a product
   */
  countByProductId(productId: string, activeOnly: boolean = false): number {
    const db = getDatabase()
    const sql = activeOnly
      ? 'SELECT COUNT(*) as count FROM product_variants WHERE product_id = ? AND is_active = 1'
      : 'SELECT COUNT(*) as count FROM product_variants WHERE product_id = ?'

    const result = db.exec(sql, [productId])

    if (!result.length || !result[0].values.length) return 0

    return result[0].values[0][0] as number
  }

  /**
   * Find variant with parent product data
   */
  findByIdWithProduct(id: string): ProductVariantWithProduct | null {
    const db = getDatabase()
    const result = db.exec(
      `SELECT
        v.*,
        p.name as product_name,
        p.sku as product_sku,
        p.price as product_price,
        p.cost as product_cost,
        c.name as category_name,
        b.name as brand_name
      FROM product_variants v
      JOIN products p ON v.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN brands b ON p.brand_id = b.id
      WHERE v.id = ?`,
      [id]
    )

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToVariantWithProduct(result[0], 0)
  }

  /**
   * Find all variants for a product with parent data
   */
  findByProductIdWithProduct(productId: string, activeOnly: boolean = false): ProductVariantWithProduct[] {
    const db = getDatabase()
    const sql = activeOnly
      ? `SELECT
          v.*,
          p.name as product_name,
          p.sku as product_sku,
          p.price as product_price,
          p.cost as product_cost,
          c.name as category_name,
          b.name as brand_name
        FROM product_variants v
        JOIN products p ON v.product_id = p.id
        LEFT JOIN categories c ON p.category_id = c.id
        LEFT JOIN brands b ON p.brand_id = b.id
        WHERE v.product_id = ? AND v.is_active = 1
        ORDER BY v.name`
      : `SELECT
          v.*,
          p.name as product_name,
          p.sku as product_sku,
          p.price as product_price,
          p.cost as product_cost,
          c.name as category_name,
          b.name as brand_name
        FROM product_variants v
        JOIN products p ON v.product_id = p.id
        LEFT JOIN categories c ON p.category_id = c.id
        LEFT JOIN brands b ON p.brand_id = b.id
        WHERE v.product_id = ?
        ORDER BY v.name`

    const result = db.exec(sql, [productId])

    if (!result.length) return []

    const variants: ProductVariantWithProduct[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      variants.push(this.mapRowToVariantWithProduct(result[0], i))
    }
    return variants
  }

  /**
   * Map database row to ProductVariant entity
   */
  private mapRowToVariant(result: any, index: number): ProductVariant {
    const columns = result.columns
    const row = result.values[index]

    return {
      id: row[columns.indexOf('id')] as string,
      productId: row[columns.indexOf('product_id')] as string,
      sku: row[columns.indexOf('sku')] as string,
      name: row[columns.indexOf('name')] as string,
      attributes: JSON.parse(row[columns.indexOf('attributes')] as string),
      price: row[columns.indexOf('price')] as number | undefined,
      cost: row[columns.indexOf('cost')] as number | undefined,
      barcode: row[columns.indexOf('barcode')] as string | undefined,
      trackInventory: row[columns.indexOf('track_inventory')] === 1,
      isActive: row[columns.indexOf('is_active')] === 1,
      createdAt: row[columns.indexOf('created_at')] as string,
      updatedAt: row[columns.indexOf('updated_at')] as string,
    }
  }

  /**
   * Map database row to ProductVariantWithProduct
   */
  private mapRowToVariantWithProduct(result: any, index: number): ProductVariantWithProduct {
    const variant = this.mapRowToVariant(result, index)
    const columns = result.columns
    const row = result.values[index]

    const productPrice = row[columns.indexOf('product_price')] as number
    const productCost = row[columns.indexOf('product_cost')] as number

    return {
      ...variant,
      productName: row[columns.indexOf('product_name')] as string,
      productSku: row[columns.indexOf('product_sku')] as string,
      categoryName: row[columns.indexOf('category_name')] as string | undefined,
      brandName: row[columns.indexOf('brand_name')] as string | undefined,
      effectivePrice: variant.price ?? productPrice,
      effectiveCost: variant.cost ?? productCost,
    }
  }
}
