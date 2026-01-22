/**
 * Repositories - Public API
 *
 * Exports all repository classes for data access
 *
 * @module infrastructure/repositories
 */

export { StoreRepository } from './StoreRepository'
export { DeviceRepository } from './DeviceRepository'

// Product Catalog repositories
export { ProductRepository } from './ProductRepository'
export { CategoryRepository } from './CategoryRepository'
export { ProductBarcodeRepository } from './ProductBarcodeRepository'
export { ProductVariantRepository } from './ProductVariantRepository'
export { TaxClassRepository } from './TaxClassRepository'
export { BrandRepository } from './BrandRepository'

// Invoice repositories
export { InvoiceRepository } from './InvoiceRepository'
export { InvoiceSeriesRepository } from './InvoiceSeriesRepository'
export { FiscalProfileRepository } from './FiscalProfileRepository'
