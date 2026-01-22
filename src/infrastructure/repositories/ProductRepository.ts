/**
 * Product Repository
 *
 * Data access layer for Product entities.
 * Handles all database operations for products table.
 *
 * @module infrastructure/repositories
 */

import { getDatabase, saveDatabase } from '../database'
import type {
  Product,
  CreateProductInput,
  UpdateProductInput,
  ProductWithRelations,
} from '../../domain/models'

export class ProductRepository {
  /**
   * Create a new product
   */
  async create(input: CreateProductInput): Promise<Product> {
    const db = getDatabase()
    const now = new Date().toISOString()
    const id = self.crypto.randomUUID()

    db.run(
      `INSERT INTO products (
        id, store_id, sku, name, description, category_id, brand_id,
        tax_class_id, unit, price, cost, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.storeId,
        input.sku,
        input.name,
        input.description || null,
        input.categoryId || null,
        input.brandId || null,
        input.taxClassId,
        input.unit,
        input.price,
        input.cost,
        input.isActive ? 1 : 0,
        now,
        now,
      ]
    )

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Find product by ID
   */
  findById(id: string): Product | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM products WHERE id = ?', [id])

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToProduct(result[0], 0)
  }

  /**
   * Find product by SKU
   */
  findBySku(storeId: string, sku: string): Product | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM products WHERE store_id = ? AND sku = ?', [
      storeId,
      sku,
    ])

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToProduct(result[0], 0)
  }

  /**
   * Find products by store
   */
  findByStoreId(storeId: string, activeOnly: boolean = false): Product[] {
    const db = getDatabase()
    const sql = activeOnly
      ? 'SELECT * FROM products WHERE store_id = ? AND is_active = 1 ORDER BY name'
      : 'SELECT * FROM products WHERE store_id = ? ORDER BY name'

    const result = db.exec(sql, [storeId])

    if (!result.length) return []

    const products: Product[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      products.push(this.mapRowToProduct(result[0], i))
    }
    return products
  }

  /**
   * Find products by category
   */
  findByCategoryId(categoryId: string, activeOnly: boolean = true): Product[] {
    const db = getDatabase()
    const sql = activeOnly
      ? 'SELECT * FROM products WHERE category_id = ? AND is_active = 1 ORDER BY name'
      : 'SELECT * FROM products WHERE category_id = ? ORDER BY name'

    const result = db.exec(sql, [categoryId])

    if (!result.length) return []

    const products: Product[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      products.push(this.mapRowToProduct(result[0], i))
    }
    return products
  }

  /**
   * Count products in a category
   */
  countByCategory(categoryId: string, activeOnly: boolean = true): number {
    const db = getDatabase()
    const sql = activeOnly
      ? 'SELECT COUNT(*) as count FROM products WHERE category_id = ? AND is_active = 1'
      : 'SELECT COUNT(*) as count FROM products WHERE category_id = ?'

    const result = db.exec(sql, [categoryId])

    if (!result.length || !result[0].values.length) return 0

    return result[0].values[0][0] as number
  }

  /**
   * Search products by name or SKU
   */
  search(storeId: string, query: string, activeOnly: boolean = true): Product[] {
    const db = getDatabase()
    const searchTerm = `%${query}%`
    const sql = activeOnly
      ? `SELECT * FROM products
         WHERE store_id = ? AND is_active = 1
         AND (name LIKE ? OR sku LIKE ?)
         ORDER BY name LIMIT 100`
      : `SELECT * FROM products
         WHERE store_id = ?
         AND (name LIKE ? OR sku LIKE ?)
         ORDER BY name LIMIT 100`

    const result = db.exec(sql, [storeId, searchTerm, searchTerm])

    if (!result.length) return []

    const products: Product[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      products.push(this.mapRowToProduct(result[0], i))
    }
    return products
  }

  /**
   * Update product
   */
  async update(id: string, input: UpdateProductInput): Promise<Product> {
    const db = getDatabase()
    const now = new Date().toISOString()

    // Build dynamic SQL based on provided fields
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
    if (input.description !== undefined) {
      updates.push('description = ?')
      values.push(input.description || null)
    }
    if (input.categoryId !== undefined) {
      updates.push('category_id = ?')
      values.push(input.categoryId || null)
    }
    if (input.brandId !== undefined) {
      updates.push('brand_id = ?')
      values.push(input.brandId || null)
    }
    if (input.taxClassId !== undefined) {
      updates.push('tax_class_id = ?')
      values.push(input.taxClassId)
    }
    if (input.unit !== undefined) {
      updates.push('unit = ?')
      values.push(input.unit)
    }
    if (input.price !== undefined) {
      updates.push('price = ?')
      values.push(input.price)
    }
    if (input.cost !== undefined) {
      updates.push('cost = ?')
      values.push(input.cost)
    }
    if (input.isActive !== undefined) {
      updates.push('is_active = ?')
      values.push(input.isActive ? 1 : 0)
    }

    updates.push('updated_at = ?')
    values.push(now)

    values.push(id)

    db.run(`UPDATE products SET ${updates.join(', ')} WHERE id = ?`, values)

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Deactivate product (soft delete)
   */
  async deactivate(id: string): Promise<Product> {
    return this.update(id, { isActive: false })
  }

  /**
   * Reactivate product
   */
  async reactivate(id: string): Promise<Product> {
    return this.update(id, { isActive: true })
  }

  /**
   * Delete product (hard delete - use with caution)
   */
  async delete(id: string): Promise<void> {
    const db = getDatabase()
    db.run('DELETE FROM products WHERE id = ?', [id])
    await saveDatabase()
  }

  /**
   * Find product with related data (category, brand, tax class names)
   */
  findByIdWithRelations(id: string): ProductWithRelations | null {
    const db = getDatabase()
    const result = db.exec(
      `SELECT
        p.*,
        c.name as category_name,
        b.name as brand_name,
        tc.display_name as tax_class_name,
        tc.rate as tax_rate
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN brands b ON p.brand_id = b.id
      LEFT JOIN tax_classes tc ON p.tax_class_id = tc.id
      WHERE p.id = ?`,
      [id]
    )

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToProductWithRelations(result[0], 0)
  }

  /**
   * Map database row to Product entity
   */
  private mapRowToProduct(result: any, index: number): Product {
    const columns = result.columns
    const row = result.values[index]

    return {
      id: row[columns.indexOf('id')] as string,
      storeId: row[columns.indexOf('store_id')] as string,
      sku: row[columns.indexOf('sku')] as string,
      name: row[columns.indexOf('name')] as string,
      description: row[columns.indexOf('description')] as string | undefined,
      categoryId: row[columns.indexOf('category_id')] as string | undefined,
      brandId: row[columns.indexOf('brand_id')] as string | undefined,
      taxClassId: row[columns.indexOf('tax_class_id')] as string,
      unit: row[columns.indexOf('unit')] as string,
      price: row[columns.indexOf('price')] as number,
      cost: row[columns.indexOf('cost')] as number,
      isActive: row[columns.indexOf('is_active')] === 1,
      deactivatedAt: row[columns.indexOf('deactivated_at')] as string | undefined,
      deactivationReason: row[columns.indexOf('deactivation_reason')] as string | undefined,
      createdAt: row[columns.indexOf('created_at')] as string,
      updatedAt: row[columns.indexOf('updated_at')] as string,
    }
  }

  /**
   * Map database row to ProductWithRelations
   */
  private mapRowToProductWithRelations(result: any, index: number): ProductWithRelations {
    const product = this.mapRowToProduct(result, index)
    const columns = result.columns
    const row = result.values[index]

    return {
      ...product,
      categoryName: row[columns.indexOf('category_name')] as string | undefined,
      brandName: row[columns.indexOf('brand_name')] as string | undefined,
      taxClassName: row[columns.indexOf('tax_class_name')] as string | undefined,
      taxRate: row[columns.indexOf('tax_rate')] as number | undefined,
    }
  }
}
