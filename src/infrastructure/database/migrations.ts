/**
 * Database Migration Manager
 *
 * Handles automatic database schema initialization and migration.
 * Executes SQL scripts in order to create/update database schema.
 *
 * @module infrastructure/database
 */

import { getDatabase, saveDatabase } from './connection'
import coreSchemaSQL from './schema/000-core.sql?raw'
import birInvoicesSQL from './schema/001-bir-invoices.sql?raw'
import productCatalogSQL from './schema/003-product-catalog.sql?raw'
// import pricingSQL from './schema/013-pricing.sql?raw' // TODO: Enable after customers/sales tables exist

/**
 * Run all pending database migrations
 *
 * Migrations are applied in numerical order (000, 001, 003, etc.)
 * Currently implemented: 000-core, 001-bir-invoices, 003-product-catalog
 *
 * Note: 013-pricing is disabled until dependent tables (customers, sale_lines, users) are created
 */
export async function runMigrations(): Promise<void> {
  const db = getDatabase()

  try {
    db.run('BEGIN TRANSACTION')

    // Execute schemas in order
    console.log('[DB] Running migration 000-core...')
    db.run(coreSchemaSQL)

    console.log('[DB] Running migration 001-bir-invoices...')
    db.run(birInvoicesSQL)

    console.log('[DB] Running migration 003-product-catalog...')
    db.run(productCatalogSQL)

    // TODO: Add 013-pricing after implementing customers/sales schemas
    // console.log('[DB] Running migration 013-pricing...')
    // db.run(pricingSQL)

    db.run('COMMIT')

    // Save to IndexedDB
    await saveDatabase()

    console.log('✓ Database migrations completed successfully')
  } catch (error) {
    db.run('ROLLBACK')
    console.error('✗ Database migration failed:', error)
    throw error
  }
}

/**
 * Check if onboarding has been completed
 */
export function isOnboardingCompleted(): boolean {
  const db = getDatabase()

  try {
    const result = db.exec('SELECT value FROM meta WHERE key = "onboarding_completed"')

    if (result.length > 0 && result[0].values.length > 0) {
      return result[0].values[0][0] === '1'
    }
    return false
  } catch (error) {
    // If meta table doesn't exist, onboarding not completed
    return false
  }
}

/**
 * Mark onboarding as completed
 */
export async function markOnboardingCompleted(): Promise<void> {
  const db = getDatabase()

  db.run(
    'UPDATE meta SET value = ?, updated_at = datetime(?) WHERE key = ?',
    ['1', 'now', 'onboarding_completed']
  )

  await saveDatabase()
}

/**
 * Get current schema version
 */
export function getSchemaVersion(): number {
  const db = getDatabase()

  try {
    const result = db.exec('SELECT value FROM meta WHERE key = "schema_version"')

    if (result.length > 0 && result[0].values.length > 0) {
      return parseInt(result[0].values[0][0] as string, 10)
    }
    return 0
  } catch (error) {
    return 0
  }
}
