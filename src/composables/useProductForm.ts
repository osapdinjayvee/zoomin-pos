/**
 * useProductForm Composable
 *
 * Provides reactive state management and methods for product forms.
 * Integrates product creation, update, and validation use-cases.
 *
 * @module composables
 */

import { ref, computed, watch, type Ref } from 'vue'
import type { Product, CreateProductInput } from '@/domain/models'
import {
  ProductRepository,
  TaxClassRepository,
  CategoryRepository,
  BrandRepository,
} from '@/infrastructure/repositories'
import {
  CreateProduct,
  type CreateProductRequest,
  type CreateProductResponse,
} from '@/use-cases/catalog/CreateProduct'
import {
  UpdateProduct,
  type UpdateProductRequest,
  type UpdateProductResponse,
} from '@/use-cases/catalog/UpdateProduct'
import {
  ValidateProductData,
  type ValidateProductDataRequest,
  type ValidateProductDataResponse,
  type ValidationRule,
} from '@/use-cases/catalog/ValidateProductData'

export interface ProductFormData {
  sku: string
  name: string
  description?: string
  categoryId?: string
  brandId?: string
  taxClassId: string
  unit: string
  price: number // Decimal pesos (e.g., 100.50) - converted to/from centavos for repository
  cost: number // Decimal pesos (e.g., 100.50) - converted to/from centavos for repository
  isActive: boolean
}

export interface UseProductFormOptions {
  storeId: string
  productId?: string // For edit mode
}

export function useProductForm(options: UseProductFormOptions) {
  // Repositories
  const productRepository = new ProductRepository()
  const taxClassRepository = new TaxClassRepository()
  const categoryRepository = new CategoryRepository()
  const brandRepository = new BrandRepository()

  // Use-cases
  const createProductUseCase = new CreateProduct(productRepository)
  const updateProductUseCase = new UpdateProduct(productRepository)
  const validateProductDataUseCase = new ValidateProductData(
    productRepository,
    taxClassRepository
  )

  // State
  const formData: Ref<ProductFormData> = ref({
    sku: '',
    name: '',
    description: '',
    categoryId: '',
    brandId: '',
    taxClassId: '',
    unit: 'pc',
    price: 0,
    cost: 0,
    isActive: true,
  })

  const originalProduct: Ref<Product | null> = ref(null)
  const isLoading = ref(false)
  const isSaving = ref(false)
  const error: Ref<string | null> = ref(null)
  const validationErrors: Ref<ValidationRule[]> = ref([])
  const validationWarnings: Ref<ValidationRule[]> = ref([])

  // Computed
  const isEditMode = computed(() => !!options.productId)
  const hasChanges = computed(() => {
    if (!isEditMode.value || !originalProduct.value) return true

    const original = originalProduct.value
    // Convert form values (decimal pesos) to centavos for comparison
    const formPriceCentavos = Math.round(formData.value.price * 100)
    const formCostCentavos = Math.round(formData.value.cost * 100)

    return (
      formData.value.sku !== original.sku ||
      formData.value.name !== original.name ||
      formData.value.description !== (original.description || '') ||
      formData.value.categoryId !== (original.categoryId || '') ||
      formData.value.brandId !== (original.brandId || '') ||
      formData.value.taxClassId !== original.taxClassId ||
      formData.value.unit !== original.unit ||
      formPriceCentavos !== original.price ||
      formCostCentavos !== original.cost ||
      formData.value.isActive !== original.isActive
    )
  })

  const isValid = computed(() => validationErrors.value.length === 0)
  const hasWarnings = computed(() => validationWarnings.value.length > 0)

  // Watchers to clear field-specific validation errors when fields are updated
  watch(() => formData.value.sku, () => {
    validationErrors.value = validationErrors.value.filter(e => e.field !== 'sku')
  })

  watch(() => formData.value.name, () => {
    validationErrors.value = validationErrors.value.filter(e => e.field !== 'name')
  })

  watch(() => formData.value.price, () => {
    validationErrors.value = validationErrors.value.filter(e => e.field !== 'price')
    validationWarnings.value = validationWarnings.value.filter(w => w.field !== 'price')
  })

  watch(() => formData.value.cost, () => {
    validationErrors.value = validationErrors.value.filter(e => e.field !== 'cost')
    validationWarnings.value = validationWarnings.value.filter(w => w.field !== 'price')
  })

  watch(() => formData.value.taxClassId, () => {
    validationErrors.value = validationErrors.value.filter(e => e.field !== 'taxClassId')
  })

  /**
   * Load product for editing
   */
  async function loadProduct(): Promise<void> {
    if (!options.productId) return

    isLoading.value = true
    error.value = null

    try {
      const product = productRepository.findById(options.productId)

      if (!product) {
        throw new Error('Product not found')
      }

      originalProduct.value = product

      // Populate form data (convert centavos to decimal pesos for display)
      formData.value = {
        sku: product.sku,
        name: product.name,
        description: product.description || '',
        categoryId: product.categoryId || '',
        brandId: product.brandId || '',
        taxClassId: product.taxClassId,
        unit: product.unit,
        price: product.price / 100, // Convert centavos to pesos
        cost: product.cost / 100, // Convert centavos to pesos
        isActive: product.isActive,
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load product'
      console.error('Load product error:', err)
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Validate form data
   */
  function validate(): ValidateProductDataResponse {
    const request: ValidateProductDataRequest = {
      storeId: options.storeId,
      sku: formData.value.sku,
      name: formData.value.name,
      price: Math.round(formData.value.price * 100), // Convert pesos to centavos
      cost: Math.round(formData.value.cost * 100), // Convert pesos to centavos
      taxClassId: formData.value.taxClassId,
      existingProductId: options.productId,
    }

    const result = validateProductDataUseCase.execute(request)

    validationErrors.value = result.errors
    validationWarnings.value = result.warnings

    return result
  }

  /**
   * Save product (create or update)
   */
  async function save(): Promise<CreateProductResponse | UpdateProductResponse> {
    isSaving.value = true
    error.value = null

    try {
      // Validate before saving
      const validationResult = validate()
      if (!validationResult.isValid) {
        return {
          success: false,
          error: 'Please fix validation errors before saving',
        }
      }

      if (isEditMode.value && options.productId) {
        // Update existing product (convert pesos to centavos)
        const request: UpdateProductRequest = {
          id: options.productId,
          sku: formData.value.sku,
          name: formData.value.name,
          description: formData.value.description || undefined,
          categoryId: formData.value.categoryId || undefined,
          brandId: formData.value.brandId || undefined,
          taxClassId: formData.value.taxClassId,
          unit: formData.value.unit,
          price: Math.round(formData.value.price * 100), // Convert pesos to centavos
          cost: Math.round(formData.value.cost * 100), // Convert pesos to centavos
          isActive: formData.value.isActive,
        }

        const response = await updateProductUseCase.execute(request)

        if (response.success && response.product) {
          originalProduct.value = response.product
        }

        return response
      } else {
        // Create new product (convert pesos to centavos)
        const request: CreateProductRequest = {
          storeId: options.storeId,
          sku: formData.value.sku,
          name: formData.value.name,
          description: formData.value.description || undefined,
          categoryId: formData.value.categoryId || undefined,
          brandId: formData.value.brandId || undefined,
          taxClassId: formData.value.taxClassId,
          unit: formData.value.unit,
          price: Math.round(formData.value.price * 100), // Convert pesos to centavos
          cost: Math.round(formData.value.cost * 100), // Convert pesos to centavos
          isActive: formData.value.isActive,
        }

        return await createProductUseCase.execute(request)
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to save product'
      error.value = errorMessage
      return {
        success: false,
        error: errorMessage,
      }
    } finally {
      isSaving.value = false
    }
  }

  /**
   * Reset form to original state
   */
  function reset(): void {
    if (isEditMode.value && originalProduct.value) {
      // Reset to original product values (convert centavos to decimal pesos)
      formData.value = {
        sku: originalProduct.value.sku,
        name: originalProduct.value.name,
        description: originalProduct.value.description || '',
        categoryId: originalProduct.value.categoryId || '',
        brandId: originalProduct.value.brandId || '',
        taxClassId: originalProduct.value.taxClassId,
        unit: originalProduct.value.unit,
        price: originalProduct.value.price / 100, // Convert centavos to pesos
        cost: originalProduct.value.cost / 100, // Convert centavos to pesos
        isActive: originalProduct.value.isActive,
      }
    } else {
      formData.value = {
        sku: '',
        name: '',
        description: '',
        categoryId: '',
        brandId: '',
        taxClassId: '',
        unit: 'pc',
        price: 0,
        cost: 0,
        isActive: true,
      }
    }

    validationErrors.value = []
    validationWarnings.value = []
    error.value = null
  }

  /**
   * Get validation error for a specific field
   */
  function getFieldError(fieldName: string): string | null {
    const fieldError = validationErrors.value.find((e) => e.field === fieldName)
    return fieldError ? fieldError.message : null
  }

  /**
   * Get validation warning for a specific field
   */
  function getFieldWarning(fieldName: string): string | null {
    const fieldWarning = validationWarnings.value.find((w) => w.field === fieldName)
    return fieldWarning ? fieldWarning.message : null
  }

  /**
   * Generate SKU automatically
   */
  function generateSku(): string {
    const timestamp = Date.now().toString(36).toUpperCase()
    const random = Math.random().toString(36).substring(2, 6).toUpperCase()
    return `SKU-${timestamp}${random}`
  }

  /**
   * Auto-generate SKU if empty
   */
  function autoGenerateSku(): void {
    if (!formData.value.sku || formData.value.sku.trim().length === 0) {
      formData.value.sku = generateSku()
    }
  }

  return {
    // State
    formData,
    originalProduct,
    isLoading,
    isSaving,
    error,
    validationErrors,
    validationWarnings,

    // Computed
    isEditMode,
    hasChanges,
    isValid,
    hasWarnings,

    // Methods
    loadProduct,
    validate,
    save,
    reset,
    getFieldError,
    getFieldWarning,
    generateSku,
    autoGenerateSku,
  }
}
