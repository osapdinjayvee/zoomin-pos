/**
 * Category Repository
 *
 * Data access layer for Category entities.
 * Handles all database operations for categories table.
 *
 * @module infrastructure/repositories
 */

import { getDatabase, saveDatabase } from '../database'
import type { Category, CreateCategoryInput, UpdateCategoryInput } from '../../domain/models'

export class CategoryRepository {
  /**
   * Create a new category
   */
  async create(input: CreateCategoryInput): Promise<Category> {
    const db = getDatabase()
    const now = new Date().toISOString()
    const id = self.crypto.randomUUID()

    db.run(
      `INSERT INTO categories (
        id, store_id, name, parent_id, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [id, input.storeId, input.name, input.parentId || null, now, now]
    )

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Find category by ID
   */
  findById(id: string): Category | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM categories WHERE id = ?', [id])

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToCategory(result[0], 0)
  }

  /**
   * Find all categories by store
   */
  findByStoreId(storeId: string): Category[] {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM categories WHERE store_id = ? ORDER BY name', [storeId])

    if (!result.length) return []

    const categories: Category[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      categories.push(this.mapRowToCategory(result[0], i))
    }
    return categories
  }

  /**
   * Find root categories (no parent)
   */
  findRootCategories(storeId: string): Category[] {
    const db = getDatabase()
    const result = db.exec(
      'SELECT * FROM categories WHERE store_id = ? AND parent_id IS NULL ORDER BY name',
      [storeId]
    )

    if (!result.length) return []

    const categories: Category[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      categories.push(this.mapRowToCategory(result[0], i))
    }
    return categories
  }

  /**
   * Find child categories
   */
  findByParentId(parentId: string): Category[] {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM categories WHERE parent_id = ? ORDER BY name', [
      parentId,
    ])

    if (!result.length) return []

    const categories: Category[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      categories.push(this.mapRowToCategory(result[0], i))
    }
    return categories
  }

  /**
   * Update category
   */
  async update(id: string, input: UpdateCategoryInput): Promise<Category> {
    const db = getDatabase()
    const now = new Date().toISOString()

    const updates: string[] = []
    const values: any[] = []

    if (input.name !== undefined) {
      updates.push('name = ?')
      values.push(input.name)
    }
    if (input.parentId !== undefined) {
      updates.push('parent_id = ?')
      values.push(input.parentId || null)
    }

    updates.push('updated_at = ?')
    values.push(now)
    values.push(id)

    db.run(`UPDATE categories SET ${updates.join(', ')} WHERE id = ?`, values)

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Delete category
   */
  async delete(id: string): Promise<void> {
    const db = getDatabase()
    db.run('DELETE FROM categories WHERE id = ?', [id])
    await saveDatabase()
  }

  /**
   * Check if category has products
   */
  hasProducts(id: string): boolean {
    const db = getDatabase()
    const result = db.exec('SELECT COUNT(*) as count FROM products WHERE category_id = ?', [id])

    if (!result.length || !result[0].values.length) return false

    return (result[0].values[0][0] as number) > 0
  }

  /**
   * Check if category has children
   */
  hasChildren(id: string): boolean {
    const db = getDatabase()
    const result = db.exec('SELECT COUNT(*) as count FROM categories WHERE parent_id = ?', [id])

    if (!result.length || !result[0].values.length) return false

    return (result[0].values[0][0] as number) > 0
  }

  /**
   * Map database row to Category entity
   */
  private mapRowToCategory(result: any, index: number): Category {
    const columns = result.columns
    const row = result.values[index]

    return {
      id: row[columns.indexOf('id')] as string,
      storeId: row[columns.indexOf('store_id')] as string,
      name: row[columns.indexOf('name')] as string,
      parentId: row[columns.indexOf('parent_id')] as string | undefined,
      createdAt: row[columns.indexOf('created_at')] as string,
      updatedAt: row[columns.indexOf('updated_at')] as string,
    }
  }
}
