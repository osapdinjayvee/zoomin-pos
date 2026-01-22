/**
 * FiscalProfile Repository
 *
 * Data access layer for FiscalMachineProfile entities.
 * Stores BIR registration metadata: PTU/ATP/MIN, supplier accreditation.
 *
 * @module infrastructure/repositories
 */

import { getDatabase, saveDatabase } from '../database'
import type {
  FiscalMachineProfile,
  CreateFiscalMachineProfileInput,
  UpdateFiscalMachineProfileInput,
} from '../../domain/models'

export class FiscalProfileRepository {
  /**
   * Create a new fiscal machine profile
   */
  async create(input: CreateFiscalMachineProfileInput): Promise<FiscalMachineProfile> {
    const db = getDatabase()
    const now = new Date().toISOString()
    const id = self.crypto.randomUUID()

    db.run(
      `INSERT INTO fiscal_machine_profiles (
        id, store_id, tin, registered_business_name, registered_address, vat_registered, vat_rate,
        authorization_type, ptu_number, ptu_date_issued, atp_number, atp_date_issued,
        atg_control_number, min,
        supplier_name, supplier_tin, supplier_address,
        accreditation_number, accreditation_date_issued, accreditation_valid_until,
        is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.storeId,
        input.tin,
        input.registeredBusinessName,
        input.registeredAddress,
        input.vatRegistered ? 1 : 0,
        input.vatRate,
        input.authorizationType,
        input.ptuNumber || null,
        input.ptuDateIssued || null,
        input.atpNumber || null,
        input.atpDateIssued || null,
        input.atgControlNumber || null,
        input.min || null,
        input.supplierName || null,
        input.supplierTin || null,
        input.supplierAddress || null,
        input.accreditationNumber || null,
        input.accreditationDateIssued || null,
        input.accreditationValidUntil || null,
        input.isActive ? 1 : 0,
        now,
        now,
      ]
    )

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Find profile by ID
   */
  findById(id: string): FiscalMachineProfile | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM fiscal_machine_profiles WHERE id = ?', [id])

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToProfile(result[0], 0)
  }

  /**
   * Find active profile by store
   */
  findActiveByStoreId(storeId: string): FiscalMachineProfile | null {
    const db = getDatabase()
    const result = db.exec(
      'SELECT * FROM fiscal_machine_profiles WHERE store_id = ? AND is_active = 1 LIMIT 1',
      [storeId]
    )

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToProfile(result[0], 0)
  }

  /**
   * Find all profiles by store
   */
  findByStoreId(storeId: string): FiscalMachineProfile[] {
    const db = getDatabase()
    const result = db.exec(
      'SELECT * FROM fiscal_machine_profiles WHERE store_id = ? ORDER BY created_at DESC',
      [storeId]
    )

    if (!result.length) return []

    const profiles: FiscalMachineProfile[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      profiles.push(this.mapRowToProfile(result[0], i))
    }
    return profiles
  }

  /**
   * Update profile
   */
  async update(id: string, input: UpdateFiscalMachineProfileInput): Promise<FiscalMachineProfile> {
    const db = getDatabase()
    const now = new Date().toISOString()

    const updates: string[] = []
    const values: any[] = []

    if (input.tin !== undefined) {
      updates.push('tin = ?')
      values.push(input.tin)
    }
    if (input.registeredBusinessName !== undefined) {
      updates.push('registered_business_name = ?')
      values.push(input.registeredBusinessName)
    }
    if (input.registeredAddress !== undefined) {
      updates.push('registered_address = ?')
      values.push(input.registeredAddress)
    }
    if (input.vatRegistered !== undefined) {
      updates.push('vat_registered = ?')
      values.push(input.vatRegistered ? 1 : 0)
    }
    if (input.vatRate !== undefined) {
      updates.push('vat_rate = ?')
      values.push(input.vatRate)
    }
    if (input.authorizationType !== undefined) {
      updates.push('authorization_type = ?')
      values.push(input.authorizationType)
    }
    if (input.ptuNumber !== undefined) {
      updates.push('ptu_number = ?')
      values.push(input.ptuNumber || null)
    }
    if (input.ptuDateIssued !== undefined) {
      updates.push('ptu_date_issued = ?')
      values.push(input.ptuDateIssued || null)
    }
    if (input.atpNumber !== undefined) {
      updates.push('atp_number = ?')
      values.push(input.atpNumber || null)
    }
    if (input.atpDateIssued !== undefined) {
      updates.push('atp_date_issued = ?')
      values.push(input.atpDateIssued || null)
    }
    if (input.atgControlNumber !== undefined) {
      updates.push('atg_control_number = ?')
      values.push(input.atgControlNumber || null)
    }
    if (input.min !== undefined) {
      updates.push('min = ?')
      values.push(input.min || null)
    }
    if (input.supplierName !== undefined) {
      updates.push('supplier_name = ?')
      values.push(input.supplierName || null)
    }
    if (input.supplierTin !== undefined) {
      updates.push('supplier_tin = ?')
      values.push(input.supplierTin || null)
    }
    if (input.supplierAddress !== undefined) {
      updates.push('supplier_address = ?')
      values.push(input.supplierAddress || null)
    }
    if (input.accreditationNumber !== undefined) {
      updates.push('accreditation_number = ?')
      values.push(input.accreditationNumber || null)
    }
    if (input.accreditationDateIssued !== undefined) {
      updates.push('accreditation_date_issued = ?')
      values.push(input.accreditationDateIssued || null)
    }
    if (input.accreditationValidUntil !== undefined) {
      updates.push('accreditation_valid_until = ?')
      values.push(input.accreditationValidUntil || null)
    }
    if (input.isActive !== undefined) {
      updates.push('is_active = ?')
      values.push(input.isActive ? 1 : 0)
    }

    if (updates.length === 0) {
      return this.findById(id)!
    }

    updates.push('updated_at = ?')
    values.push(now)
    values.push(id)

    db.run(`UPDATE fiscal_machine_profiles SET ${updates.join(', ')} WHERE id = ?`, values)

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Map database row to FiscalMachineProfile entity
   */
  private mapRowToProfile(result: any, index: number): FiscalMachineProfile {
    const columns = result.columns
    const row = result.values[index]

    return {
      id: row[columns.indexOf('id')] as string,
      storeId: row[columns.indexOf('store_id')] as string,
      tin: row[columns.indexOf('tin')] as string,
      registeredBusinessName: row[columns.indexOf('registered_business_name')] as string,
      registeredAddress: row[columns.indexOf('registered_address')] as string,
      vatRegistered: row[columns.indexOf('vat_registered')] === 1,
      vatRate: (row[columns.indexOf('vat_rate')] as number) || 0.12,
      authorizationType: row[columns.indexOf('authorization_type')] as any,
      ptuNumber: row[columns.indexOf('ptu_number')] as string | undefined,
      ptuDateIssued: row[columns.indexOf('ptu_date_issued')] as string | undefined,
      atpNumber: row[columns.indexOf('atp_number')] as string | undefined,
      atpDateIssued: row[columns.indexOf('atp_date_issued')] as string | undefined,
      atgControlNumber: row[columns.indexOf('atg_control_number')] as string | undefined,
      min: row[columns.indexOf('min')] as string | undefined,
      supplierName: row[columns.indexOf('supplier_name')] as string | undefined,
      supplierTin: row[columns.indexOf('supplier_tin')] as string | undefined,
      supplierAddress: row[columns.indexOf('supplier_address')] as string | undefined,
      accreditationNumber: row[columns.indexOf('accreditation_number')] as string | undefined,
      accreditationDateIssued: row[columns.indexOf('accreditation_date_issued')] as string | undefined,
      accreditationValidUntil: row[columns.indexOf('accreditation_valid_until')] as string | undefined,
      isActive: row[columns.indexOf('is_active')] === 1,
      createdAt: row[columns.indexOf('created_at')] as string,
      updatedAt: row[columns.indexOf('updated_at')] as string,
    }
  }
}
