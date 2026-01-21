/**
 * ProductBarcode Domain Model
 *
 * Represents a barcode associated with a product. Products can have multiple barcodes
 * (box barcode, unit barcode, vendor codes, internal codes).
 *
 * @module domain/models/catalog
 */

export type BarcodeType = 'EAN13' | 'UPC' | 'CODE128' | 'QR' | 'INTERNAL'

export interface ProductBarcode {
  id: string // UUID
  productId: string
  barcode: string // Barcode string (globally unique)
  barcodeType: BarcodeType
  isPrimary: boolean // true=primary barcode for display
  createdAt: string // ISO8601
}

export type CreateProductBarcodeInput = Omit<ProductBarcode, 'id' | 'createdAt'>

export type UpdateProductBarcodeInput = Partial<
  Omit<ProductBarcode, 'id' | 'productId' | 'barcode' | 'createdAt'>
>

/**
 * ProductBarcode with product information for display
 */
export interface ProductBarcodeWithProduct extends ProductBarcode {
  productName?: string
  productSku?: string
}
