/**
 * Device Domain Model
 *
 * Represents a terminal/device (register, handheld, backoffice, etc.)
 *
 * @module domain/models
 */

export type DeviceType = 'REGISTER' | 'HANDHELD' | 'BACKOFFICE' | 'KIOSK'

export interface Device {
  id: string // UUID
  storeId: string
  deviceName: string // User-friendly name (e.g., "Register 1")
  deviceType: DeviceType
  terminalNumber?: string // Physical terminal identifier
  macAddress?: string // Network identifier
  isActive: boolean
  lastSyncAt?: string // ISO8601
  createdAt: string // ISO8601
  updatedAt: string // ISO8601
}

export type CreateDeviceInput = Omit<Device, 'id' | 'lastSyncAt' | 'createdAt' | 'updatedAt'>
