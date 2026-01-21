/**
 * Database Infrastructure - Public API
 *
 * Exports all database-related functionality:
 * - Connection management
 * - Migration runner
 * - Onboarding status checks
 *
 * @module infrastructure/database
 */

export {
  initializeDatabase,
  getDatabase,
  saveDatabase,
  closeDatabase,
  isDatabaseInitialized,
} from './connection'

export {
  runMigrations,
  isOnboardingCompleted,
  markOnboardingCompleted,
  getSchemaVersion,
} from './migrations'
