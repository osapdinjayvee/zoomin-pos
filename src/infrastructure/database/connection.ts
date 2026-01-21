/**
 * Database Connection Manager
 *
 * Manages SQLite database connection lifecycle and provides
 * access to the database instance for the application.
 *
 * Features:
 * - Singleton pattern for single database connection
 * - Browser-compatible using sql.js (SQLite compiled to WASM)
 * - Persists to IndexedDB for large storage capacity
 * - Foreign key constraints enabled
 *
 * @module infrastructure/database
 */

import initSqlJs, { Database } from 'sql.js'

const DB_NAME = 'ZoomInPOS'
const DB_STORE = 'database'
const DB_KEY = 'sqlite-data'

let dbInstance: Database | null = null
let sqlJs: any = null

/**
 * Open IndexedDB connection
 */
function openIndexedDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)

    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE)
      }
    }
  })
}

/**
 * Load database from IndexedDB
 */
async function loadFromIndexedDB(): Promise<Uint8Array | null> {
  try {
    const db = await openIndexedDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([DB_STORE], 'readonly')
      const store = transaction.objectStore(DB_STORE)
      const request = store.get(DB_KEY)

      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(request.error)
    })
  } catch (error) {
    console.error('[DB] Failed to load from IndexedDB:', error)
    return null
  }
}

/**
 * Save database to IndexedDB
 */
async function saveToIndexedDB(data: Uint8Array): Promise<void> {
  try {
    const db = await openIndexedDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([DB_STORE], 'readwrite')
      const store = transaction.objectStore(DB_STORE)
      const request = store.put(data, DB_KEY)

      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  } catch (error) {
    console.error('[DB] Failed to save to IndexedDB:', error)
    throw error
  }
}

/**
 * Initialize sql.js and create/load database
 * This function is async because sql.js needs to load WASM
 */
export async function initializeDatabase(): Promise<Database> {
  if (dbInstance) {
    return dbInstance
  }

  // Initialize sql.js (loads WASM)
  if (!sqlJs) {
    sqlJs = await initSqlJs({
      locateFile: (file: string) => `https://sql.js.org/dist/${file}`,
    })
  }

  // Try to load existing database from IndexedDB
  const savedDb = await loadFromIndexedDB()
  if (savedDb) {
    try {
      dbInstance = new sqlJs.Database(savedDb)
      console.log('[DB] Loaded existing database from IndexedDB')
    } catch (error) {
      console.error('[DB] Failed to load database from IndexedDB:', error)
      dbInstance = new sqlJs.Database()
    }
  } else {
    dbInstance = new sqlJs.Database()
    console.log('[DB] Created new database')
  }

  // Enable foreign key constraints
  dbInstance.run('PRAGMA foreign_keys = ON')

  return dbInstance
}

/**
 * Get the database instance (must call initializeDatabase first)
 */
export function getDatabase(): Database {
  if (!dbInstance) {
    throw new Error('Database not initialized. Call initializeDatabase() first.')
  }
  return dbInstance
}

/**
 * Save database to IndexedDB
 * Call this after any write operations
 */
export async function saveDatabase(): Promise<void> {
  if (!dbInstance) return

  try {
    const data = dbInstance.export()
    await saveToIndexedDB(data)
    console.log('[DB] Database saved to IndexedDB')
  } catch (error) {
    console.error('[DB] Failed to save database:', error)
  }
}

/**
 * Close the database connection and save
 * Should be called on application shutdown
 */
export async function closeDatabase(): Promise<void> {
  if (dbInstance) {
    await saveDatabase()
    dbInstance.close()
    dbInstance = null
  }
}

/**
 * Check if database exists in IndexedDB (indicates app has been initialized)
 */
export async function isDatabaseInitialized(): Promise<boolean> {
  const data = await loadFromIndexedDB()
  return data !== null
}
