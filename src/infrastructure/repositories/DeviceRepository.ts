/**
 * Device Repository
 *
 * Data access layer for Device entities.
 * Handles all database operations for devices table.
 *
 * @module infrastructure/repositories
 */

import { getDatabase, saveDatabase } from '../database'
import type { Device, CreateDeviceInput } from '../../domain/models'

export class DeviceRepository {
  /**
   * Create a new device
   */
  async create(input: CreateDeviceInput): Promise<Device> {
    const db = getDatabase()
    const now = new Date().toISOString()
    const id = self.crypto.randomUUID()

    db.run(
      `INSERT INTO devices (
        id, store_id, device_name, device_type, terminal_number,
        mac_address, is_active, last_sync_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.storeId,
        input.deviceName,
        input.deviceType,
        input.terminalNumber || null,
        input.macAddress || null,
        input.isActive ? 1 : 0,
        null, // last_sync_at will be updated by sync module later
        now,
        now,
      ]
    )

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Find device by ID
   */
  findById(id: string): Device | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM devices WHERE id = ?', [id])

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToDevice(result[0], 0)
  }

  /**
   * Find devices by store ID
   */
  findByStoreId(storeId: string): Device[] {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM devices WHERE store_id = ? ORDER BY created_at ASC', [
      storeId,
    ])

    if (!result.length) return []

    const devices: Device[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      devices.push(this.mapRowToDevice(result[0], i))
    }
    return devices
  }

  /**
   * Get the first device for a store (primary terminal)
   */
  getFirstForStore(storeId: string): Device | null {
    const db = getDatabase()
    const result = db.exec(
      'SELECT * FROM devices WHERE store_id = ? ORDER BY created_at ASC LIMIT 1',
      [storeId]
    )

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToDevice(result[0], 0)
  }

  /**
   * Check if any devices exist for a store
   */
  hasDevicesForStore(storeId: string): boolean {
    const db = getDatabase()
    const result = db.exec('SELECT COUNT(*) as count FROM devices WHERE store_id = ?', [storeId])

    if (!result.length || !result[0].values.length) return false

    return (result[0].values[0][0] as number) > 0
  }

  /**
   * Map database row to Device domain model
   * sql.js returns results as { columns: string[], values: any[][] }
   */
  private mapRowToDevice(result: { columns: string[]; values: any[][] }, rowIndex: number): Device {
    const row = result.values[rowIndex]
    const cols = result.columns

    return {
      id: row[cols.indexOf('id')] as string,
      storeId: row[cols.indexOf('store_id')] as string,
      deviceName: row[cols.indexOf('device_name')] as string,
      deviceType: row[cols.indexOf('device_type')] as any,
      terminalNumber: row[cols.indexOf('terminal_number')] as string | undefined,
      macAddress: row[cols.indexOf('mac_address')] as string | undefined,
      isActive: row[cols.indexOf('is_active')] === 1,
      lastSyncAt: row[cols.indexOf('last_sync_at')] as string | undefined,
      createdAt: row[cols.indexOf('created_at')] as string,
      updatedAt: row[cols.indexOf('updated_at')] as string,
    }
  }
}
