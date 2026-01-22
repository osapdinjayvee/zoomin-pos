/**
 * Invoice Repository
 *
 * Data access layer for Invoice entities.
 * ENFORCES IMMUTABILITY: No updates allowed after invoice issuance.
 * All status changes create audit ledger entries.
 *
 * @module infrastructure/repositories
 */

import { getDatabase, saveDatabase } from '../database'
import type {
  Invoice,
  InvoiceLine,
  CreateInvoiceInput,
  InvoiceWithLines,
  InvoiceSummary,
  InvoiceStatus,
} from '../../domain/models'

export class InvoiceRepository {
  /**
   * Create a new invoice with lines (IMMUTABLE after creation)
   */
  async create(input: CreateInvoiceInput, invoiceNumber: string): Promise<Invoice> {
    const db = getDatabase()
    const now = new Date().toISOString()
    const invoiceId = self.crypto.randomUUID()

    try {
      db.run('BEGIN TRANSACTION')

      // Insert invoice
      db.run(
        `INSERT INTO invoices (
          id, store_id, series_id, invoice_number, document_type, vat_type,
          transaction_date, transaction_time,
          seller_tin, seller_business_name, seller_address,
          buyer_name, buyer_tin, buyer_address, buyer_business_style,
          ptu_number, ptu_date_issued, min, atp_number,
          supplier_name, supplier_tin, supplier_address, accreditation_number,
          subtotal_amount, vat_amount, vat_exempt_amount, zero_rated_amount, total_amount,
          vat_rate, status, sale_id, refund_of_invoice_id,
          created_at, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          invoiceId,
          input.storeId,
          input.seriesId,
          invoiceNumber,
          input.documentType,
          input.vatType,
          input.transactionDate,
          input.transactionTime,
          input.sellerTin,
          input.sellerBusinessName,
          input.sellerAddress,
          input.buyerName || null,
          input.buyerTin || null,
          input.buyerAddress || null,
          input.buyerBusinessStyle || null,
          input.ptuNumber || null,
          input.ptuDateIssued || null,
          input.min || null,
          input.atpNumber || null,
          input.supplierName || null,
          input.supplierTin || null,
          input.supplierAddress || null,
          input.accreditationNumber || null,
          input.subtotalAmount,
          input.vatAmount,
          input.vatExemptAmount,
          input.zeroRatedAmount,
          input.totalAmount,
          input.vatRate,
          'ISSUED',
          input.saleId || null,
          input.refundOfInvoiceId || null,
          now,
          input.createdBy,
        ]
      )

      // Insert invoice lines
      for (let i = 0; i < input.lines.length; i++) {
        const line = input.lines[i]
        const lineId = self.crypto.randomUUID()

        db.run(
          `INSERT INTO invoice_lines (
            id, invoice_id, line_number,
            product_id, product_sku, product_name, product_description,
            quantity, unit,
            unit_price, line_subtotal, discount_amount, line_total,
            tax_class_id, tax_rate, vat_amount, vat_type,
            created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            lineId,
            invoiceId,
            line.lineNumber,
            line.productId || null,
            line.productSku,
            line.productName,
            line.productDescription || null,
            line.quantity,
            line.unit,
            line.unitPrice,
            line.lineSubtotal,
            line.discountAmount,
            line.lineTotal,
            line.taxClassId || null,
            line.taxRate,
            line.vatAmount,
            line.vatType,
            now,
          ]
        )
      }

      db.run('COMMIT')
      await saveDatabase()

      return this.findById(invoiceId)!
    } catch (error) {
      db.run('ROLLBACK')
      throw error
    }
  }

  /**
   * Find invoice by ID
   */
  findById(id: string): Invoice | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM invoices WHERE id = ?', [id])

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToInvoice(result[0], 0)
  }

  /**
   * Find invoice by invoice number
   */
  findByInvoiceNumber(invoiceNumber: string): Invoice | null {
    const db = getDatabase()
    const result = db.exec('SELECT * FROM invoices WHERE invoice_number = ?', [invoiceNumber])

    if (!result.length || !result[0].values.length) return null

    return this.mapRowToInvoice(result[0], 0)
  }

  /**
   * Find invoice with lines
   */
  findByIdWithLines(id: string): InvoiceWithLines | null {
    const invoice = this.findById(id)
    if (!invoice) return null

    const lines = this.findLinesByInvoiceId(id)

    return {
      ...invoice,
      lines,
    }
  }

  /**
   * Find invoice lines by invoice ID
   */
  findLinesByInvoiceId(invoiceId: string): InvoiceLine[] {
    const db = getDatabase()
    const result = db.exec(
      'SELECT * FROM invoice_lines WHERE invoice_id = ? ORDER BY line_number',
      [invoiceId]
    )

    if (!result.length) return []

    const lines: InvoiceLine[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      lines.push(this.mapRowToInvoiceLine(result[0], i))
    }
    return lines
  }

  /**
   * Find invoices by store and date range
   */
  findByStoreAndDateRange(
    storeId: string,
    startDate: string,
    endDate: string,
    status?: InvoiceStatus
  ): InvoiceSummary[] {
    const db = getDatabase()

    let sql = `SELECT id, invoice_number, document_type, vat_type, transaction_date,
               buyer_name, total_amount, status, created_by
               FROM invoices
               WHERE store_id = ? AND transaction_date >= ? AND transaction_date <= ?`
    const params: any[] = [storeId, startDate, endDate]

    if (status) {
      sql += ' AND status = ?'
      params.push(status)
    }

    sql += ' ORDER BY transaction_date DESC, created_at DESC'

    const result = db.exec(sql, params)

    if (!result.length) return []

    const summaries: InvoiceSummary[] = []
    for (let i = 0; i < result[0].values.length; i++) {
      summaries.push(this.mapRowToInvoiceSummary(result[0], i))
    }
    return summaries
  }

  /**
   * Update invoice status (ONLY allowed status field change)
   * Used for voiding/refunding - does NOT allow any other field modifications
   */
  async updateStatus(
    id: string,
    status: InvoiceStatus,
    voidedBy?: string,
    voidReason?: string
  ): Promise<Invoice> {
    const db = getDatabase()
    const now = new Date().toISOString()

    // Verify invoice exists and can be voided
    const existing = this.findById(id)
    if (!existing) {
      throw new Error('Invoice not found')
    }

    if (existing.status !== 'ISSUED') {
      throw new Error(`Cannot change status of ${existing.status} invoice`)
    }

    db.run(
      `UPDATE invoices
       SET status = ?, voided_at = ?, voided_by = ?, void_reason = ?
       WHERE id = ?`,
      [status, status === 'VOIDED' ? now : null, voidedBy || null, voidReason || null, id]
    )

    await saveDatabase()
    return this.findById(id)!
  }

  /**
   * Count invoices by series
   */
  countBySeries(seriesId: string, status?: InvoiceStatus): number {
    const db = getDatabase()

    let sql = 'SELECT COUNT(*) as count FROM invoices WHERE series_id = ?'
    const params: any[] = [seriesId]

    if (status) {
      sql += ' AND status = ?'
      params.push(status)
    }

    const result = db.exec(sql, params)

    if (!result.length || !result[0].values.length) return 0

    return result[0].values[0][0] as number
  }

  /**
   * Map database row to Invoice entity
   */
  private mapRowToInvoice(result: any, index: number): Invoice {
    const columns = result.columns
    const row = result.values[index]

    return {
      id: row[columns.indexOf('id')] as string,
      storeId: row[columns.indexOf('store_id')] as string,
      seriesId: row[columns.indexOf('series_id')] as string,
      invoiceNumber: row[columns.indexOf('invoice_number')] as string,
      documentType: row[columns.indexOf('document_type')] as any,
      vatType: row[columns.indexOf('vat_type')] as any,
      transactionDate: row[columns.indexOf('transaction_date')] as string,
      transactionTime: row[columns.indexOf('transaction_time')] as string,
      sellerTin: row[columns.indexOf('seller_tin')] as string,
      sellerBusinessName: row[columns.indexOf('seller_business_name')] as string,
      sellerAddress: row[columns.indexOf('seller_address')] as string,
      buyerName: row[columns.indexOf('buyer_name')] as string | undefined,
      buyerTin: row[columns.indexOf('buyer_tin')] as string | undefined,
      buyerAddress: row[columns.indexOf('buyer_address')] as string | undefined,
      buyerBusinessStyle: row[columns.indexOf('buyer_business_style')] as string | undefined,
      ptuNumber: row[columns.indexOf('ptu_number')] as string | undefined,
      ptuDateIssued: row[columns.indexOf('ptu_date_issued')] as string | undefined,
      min: row[columns.indexOf('min')] as string | undefined,
      atpNumber: row[columns.indexOf('atp_number')] as string | undefined,
      supplierName: row[columns.indexOf('supplier_name')] as string | undefined,
      supplierTin: row[columns.indexOf('supplier_tin')] as string | undefined,
      supplierAddress: row[columns.indexOf('supplier_address')] as string | undefined,
      accreditationNumber: row[columns.indexOf('accreditation_number')] as string | undefined,
      subtotalAmount: row[columns.indexOf('subtotal_amount')] as number,
      vatAmount: row[columns.indexOf('vat_amount')] as number,
      vatExemptAmount: row[columns.indexOf('vat_exempt_amount')] as number,
      zeroRatedAmount: row[columns.indexOf('zero_rated_amount')] as number,
      totalAmount: row[columns.indexOf('total_amount')] as number,
      vatRate: row[columns.indexOf('vat_rate')] as number,
      status: row[columns.indexOf('status')] as InvoiceStatus,
      voidedAt: row[columns.indexOf('voided_at')] as string | undefined,
      voidedBy: row[columns.indexOf('voided_by')] as string | undefined,
      voidReason: row[columns.indexOf('void_reason')] as string | undefined,
      saleId: row[columns.indexOf('sale_id')] as string | undefined,
      refundOfInvoiceId: row[columns.indexOf('refund_of_invoice_id')] as string | undefined,
      createdAt: row[columns.indexOf('created_at')] as string,
      createdBy: row[columns.indexOf('created_by')] as string,
    }
  }

  /**
   * Map database row to InvoiceLine entity
   */
  private mapRowToInvoiceLine(result: any, index: number): InvoiceLine {
    const columns = result.columns
    const row = result.values[index]

    return {
      id: row[columns.indexOf('id')] as string,
      invoiceId: row[columns.indexOf('invoice_id')] as string,
      lineNumber: row[columns.indexOf('line_number')] as number,
      productId: row[columns.indexOf('product_id')] as string | undefined,
      productSku: row[columns.indexOf('product_sku')] as string,
      productName: row[columns.indexOf('product_name')] as string,
      productDescription: row[columns.indexOf('product_description')] as string | undefined,
      quantity: row[columns.indexOf('quantity')] as number,
      unit: row[columns.indexOf('unit')] as string,
      unitPrice: row[columns.indexOf('unit_price')] as number,
      lineSubtotal: row[columns.indexOf('line_subtotal')] as number,
      discountAmount: row[columns.indexOf('discount_amount')] as number,
      lineTotal: row[columns.indexOf('line_total')] as number,
      taxClassId: row[columns.indexOf('tax_class_id')] as string | undefined,
      taxRate: row[columns.indexOf('tax_rate')] as number,
      vatAmount: row[columns.indexOf('vat_amount')] as number,
      vatType: row[columns.indexOf('vat_type')] as any,
      createdAt: row[columns.indexOf('created_at')] as string,
    }
  }

  /**
   * Map database row to InvoiceSummary
   */
  private mapRowToInvoiceSummary(result: any, index: number): InvoiceSummary {
    const columns = result.columns
    const row = result.values[index]

    return {
      id: row[columns.indexOf('id')] as string,
      invoiceNumber: row[columns.indexOf('invoice_number')] as string,
      documentType: row[columns.indexOf('document_type')] as any,
      vatType: row[columns.indexOf('vat_type')] as any,
      transactionDate: row[columns.indexOf('transaction_date')] as string,
      buyerName: row[columns.indexOf('buyer_name')] as string | undefined,
      totalAmount: row[columns.indexOf('total_amount')] as number,
      status: row[columns.indexOf('status')] as InvoiceStatus,
      createdBy: row[columns.indexOf('created_by')] as string,
    }
  }
}
