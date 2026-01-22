/**
 * Catalog Use-Cases Index
 *
 * Centralized exports for all catalog-related use-cases.
 *
 * @module use-cases/catalog
 */

// Product Use-Cases
export { CreateProduct } from './CreateProduct'
export { UpdateProduct } from './UpdateProduct'

// Barcode Use-Cases
export { AddProductBarcode } from './AddProductBarcode'
export { RemoveProductBarcode } from './RemoveProductBarcode'
export { FindProductByBarcode } from './FindProductByBarcode'

// Category Use-Cases
export { CreateCategory } from './CreateCategory'
export { UpdateCategory } from './UpdateCategory'
export { DeleteCategory } from './DeleteCategory'
export { GetCategoryTree } from './GetCategoryTree'

// Variant Use-Cases
export { CreateProductVariant } from './CreateProductVariant'
export { UpdateProductVariant } from './UpdateProductVariant'
export { DeleteProductVariant } from './DeleteProductVariant'

// Product Activation Use-Cases
export { DeactivateProduct } from './DeactivateProduct'
export { ReactivateProduct } from './ReactivateProduct'
