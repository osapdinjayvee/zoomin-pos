/**
 * Audit Service
 *
 * Handles creation of audit ledger entries with tamper-evident hash chains.
 * Implements append-only audit logging for all financial and critical operations.
 *
 * Note: Uses Web Crypto API for SHA-256 hashing (browser-compatible)
 *
 * @module infrastructure/services
 */

import { getDatabase } from '@/infrastructure/database'
import { v4 as uuidv4 } from 'uuid'

export interface AuditEvent {
  eventType: string // PRODUCT_CREATED, PRODUCT_UPDATED, SALE_PAID, etc.
  entityType?: string // 'product', 'sale', 'shift', etc.
  entityId?: string
  payload: Record<string, any>
  actorUserId?: string // Who performed the action
}

export interface AuditLogEntry {
  id: string
  storeId: string
  deviceId: string
  actorUserId?: string
  eventType: string
  entityType?: string
  entityId?: string
  payloadJson: string
  prevHash?: string
  hash: string
  createdAt: string
}

export class AuditService {
  private storeId: string
  private deviceId: string

  constructor(storeId: string, deviceId: string = 'SYSTEM') {
    this.storeId = storeId
    this.deviceId = deviceId
  }

  /**
   * Log an audit event with hash chain
   */
  async logEvent(event: AuditEvent): Promise<AuditLogEntry> {
    const db = getDatabase()
    const id = uuidv4()
    const createdAt = new Date().toISOString()
    const payloadJson = JSON.stringify(event.payload)

    // Get previous hash for chain
    const prevHash = this.getPreviousHash()

    // Calculate hash for this entry
    const hash = await this.calculateHash(prevHash, payloadJson, createdAt, this.deviceId)

    const entry: AuditLogEntry = {
      id,
      storeId: this.storeId,
      deviceId: this.deviceId,
      actorUserId: event.actorUserId,
      eventType: event.eventType,
      entityType: event.entityType,
      entityId: event.entityId,
      payloadJson,
      prevHash,
      hash,
      createdAt,
    }

    // Insert audit entry
    const stmt = db.prepare(`
      INSERT INTO audit_ledger (
        id, store_id, device_id, actor_user_id,
        event_type, entity_type, entity_id,
        payload_json, prev_hash, hash, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    stmt.run(
      entry.id,
      entry.storeId,
      entry.deviceId,
      entry.actorUserId || null,
      entry.eventType,
      entry.entityType || null,
      entry.entityId || null,
      entry.payloadJson,
      entry.prevHash || null,
      entry.hash,
      entry.createdAt
    )

    return entry
  }

  /**
   * Get the hash of the most recent audit entry
   */
  private getPreviousHash(): string | undefined {
    const db = getDatabase()

    const row = db
      .prepare(
        `
      SELECT hash
      FROM audit_ledger
      WHERE store_id = ? AND device_id = ?
      ORDER BY created_at DESC, id DESC
      LIMIT 1
    `
      )
      .get(this.storeId, this.deviceId) as { hash: string } | undefined

    return row?.hash
  }

  /**
   * Calculate tamper-evident hash using Web Crypto API
   * hash = SHA256(prev_hash + payload_json + created_at + device_id)
   */
  private async calculateHash(
    prevHash: string | undefined,
    payloadJson: string,
    createdAt: string,
    deviceId: string
  ): Promise<string> {
    const data = `${prevHash || ''}${payloadJson}${createdAt}${deviceId}`
    const encoder = new TextEncoder()
    const dataBuffer = encoder.encode(data)
    const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')
    return hashHex
  }

  /**
   * Verify the integrity of the audit chain
   * Returns true if chain is valid, false if tampering detected
   */
  async verifyChain(): Promise<{ valid: boolean; brokenAt?: string }> {
    const db = getDatabase()

    const entries = db
      .prepare(
        `
      SELECT id, payload_json, prev_hash, hash, created_at, device_id
      FROM audit_ledger
      WHERE store_id = ? AND device_id = ?
      ORDER BY created_at ASC, id ASC
    `
      )
      .all(this.storeId, this.deviceId) as Array<{
      id: string
      payload_json: string
      prev_hash: string | null
      hash: string
      created_at: string
      device_id: string
    }>

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i]
      const prevHash = i === 0 ? undefined : entries[i - 1].hash

      // Recalculate hash
      const expectedHash = await this.calculateHash(
        prevHash,
        entry.payload_json,
        entry.created_at,
        entry.device_id
      )

      // Check if hash matches
      if (entry.hash !== expectedHash) {
        return { valid: false, brokenAt: entry.id }
      }

      // Check if prev_hash matches
      if (entry.prev_hash !== (prevHash || null)) {
        return { valid: false, brokenAt: entry.id }
      }
    }

    return { valid: true }
  }

  /**
   * Get audit history for a specific entity
   */
  async getEntityHistory(entityType: string, entityId: string): Promise<AuditLogEntry[]> {
    const db = getDatabase()

    const rows = db
      .prepare(
        `
      SELECT
        id, store_id, device_id, actor_user_id,
        event_type, entity_type, entity_id,
        payload_json, prev_hash, hash, created_at
      FROM audit_ledger
      WHERE store_id = ? AND entity_type = ? AND entity_id = ?
      ORDER BY created_at ASC
    `
      )
      .all(this.storeId, entityType, entityId) as Array<{
      id: string
      store_id: string
      device_id: string
      actor_user_id: string | null
      event_type: string
      entity_type: string
      entity_id: string
      payload_json: string
      prev_hash: string | null
      hash: string
      created_at: string
    }>

    return rows.map((row) => ({
      id: row.id,
      storeId: row.store_id,
      deviceId: row.device_id,
      actorUserId: row.actor_user_id || undefined,
      eventType: row.event_type,
      entityType: row.entity_type,
      entityId: row.entity_id,
      payloadJson: row.payload_json,
      prevHash: row.prev_hash || undefined,
      hash: row.hash,
      createdAt: row.created_at,
    }))
  }
}