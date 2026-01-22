/**
 * useCategoryTree Composable
 *
 * Provides reactive state management for category tree operations.
 * Integrates category creation, updates, deletion, and tree navigation.
 *
 * @module composables
 */

import { ref, computed, type Ref } from 'vue'
import type { Category, CategoryWithMetadata } from '@/domain/models'
import { CategoryRepository, ProductRepository } from '@/infrastructure/repositories'
import {
  CreateCategory,
  UpdateCategory,
  DeleteCategory,
  GetCategoryTree,
} from '@/use-cases/catalog'
import { AuditService } from '@/infrastructure/services/AuditService'

export interface UseCategoryTreeOptions {
  storeId: string
}

export interface CategoryFormData {
  name: string
  parentId?: string | null
}

export function useCategoryTree(options: UseCategoryTreeOptions) {
  // Repositories
  const categoryRepository = new CategoryRepository()
  const productRepository = new ProductRepository()
  const auditService = new AuditService(options.storeId)

  // Use-cases
  const createCategoryUseCase = new CreateCategory(categoryRepository, auditService)
  const updateCategoryUseCase = new UpdateCategory(categoryRepository, auditService)
  const deleteCategoryUseCase = new DeleteCategory(categoryRepository, auditService)
  const getCategoryTreeUseCase = new GetCategoryTree(categoryRepository, productRepository)

  // State
  const categories: Ref<CategoryWithMetadata[]> = ref([])
  const isLoading = ref(false)
  const isSaving = ref(false)
  const error: Ref<string | null> = ref(null)

  // Computed
  const hasCategories = computed(() => categories.value.length > 0)
  const categoryCount = computed(() => categories.value.length)
  const rootCategories = computed(() => categories.value.filter((cat) => !cat.parentId))

  /**
   * Load category tree with metadata
   */
  async function loadCategoryTree(includeProductCount: boolean = true): Promise<void> {
    isLoading.value = true
    error.value = null

    try {
      const response = await getCategoryTreeUseCase.execute({
        storeId: options.storeId,
        includeProductCount,
      })

      if (!response.success) {
        error.value = response.error || 'Failed to load categories'
        return
      }

      categories.value = response.categories || []
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load categories'
      console.error('Load category tree error:', err)
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Load flat list of categories with metadata
   */
  async function loadFlatList(includeProductCount: boolean = true): Promise<void> {
    isLoading.value = true
    error.value = null

    try {
      const response = await getCategoryTreeUseCase.getFlatList({
        storeId: options.storeId,
        includeProductCount,
      })

      if (!response.success) {
        error.value = response.error || 'Failed to load categories'
        return
      }

      categories.value = response.categories || []
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load categories'
      console.error('Load flat list error:', err)
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Create a new category
   */
  async function createCategory(formData: CategoryFormData): Promise<{ success: boolean; category?: Category }> {
    isSaving.value = true
    error.value = null

    try {
      const response = await createCategoryUseCase.execute({
        storeId: options.storeId,
        name: formData.name,
        parentId: formData.parentId || undefined,
      })

      if (!response.success) {
        error.value = response.error || 'Failed to create category'
        return { success: false }
      }

      // Reload tree
      await loadCategoryTree()

      return { success: true, category: response.category }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to create category'
      console.error('Create category error:', err)
      return { success: false }
    } finally {
      isSaving.value = false
    }
  }

  /**
   * Update a category
   */
  async function updateCategory(
    categoryId: string,
    formData: Partial<CategoryFormData>
  ): Promise<{ success: boolean; category?: Category }> {
    isSaving.value = true
    error.value = null

    try {
      const response = await updateCategoryUseCase.execute({
        categoryId,
        name: formData.name,
        parentId: formData.parentId !== undefined ? formData.parentId || null : undefined,
      })

      if (!response.success) {
        error.value = response.error || 'Failed to update category'
        return { success: false }
      }

      // Reload tree
      await loadCategoryTree()

      return { success: true, category: response.category }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to update category'
      console.error('Update category error:', err)
      return { success: false }
    } finally {
      isSaving.value = false
    }
  }

  /**
   * Delete a category
   */
  async function deleteCategory(categoryId: string): Promise<{ success: boolean }> {
    isSaving.value = true
    error.value = null

    try {
      const response = await deleteCategoryUseCase.execute({ categoryId })

      if (!response.success) {
        error.value = response.error || 'Failed to delete category'
        return { success: false }
      }

      // Reload tree
      await loadCategoryTree()

      return { success: true }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to delete category'
      console.error('Delete category error:', err)
      return { success: false }
    } finally {
      isSaving.value = false
    }
  }

  /**
   * Get category by ID
   */
  function getCategoryById(categoryId: string): CategoryWithMetadata | null {
    // Search in nested tree
    function findInTree(nodes: CategoryWithMetadata[]): CategoryWithMetadata | null {
      for (const node of nodes) {
        if (node.id === categoryId) return node
        if (node.children) {
          const found = findInTree(node.children)
          if (found) return found
        }
      }
      return null
    }

    return findInTree(categories.value)
  }

  /**
   * Get category path/breadcrumbs
   */
  function getCategoryPath(categoryId: string): string[] {
    const category = getCategoryById(categoryId)
    return category?.path || []
  }

  /**
   * Check if category can be deleted
   */
  function canDeleteCategory(categoryId: string): { canDelete: boolean; reason?: string } {
    const hasProducts = categoryRepository.hasProducts(categoryId)
    const hasChildren = categoryRepository.hasChildren(categoryId)

    if (hasProducts) {
      return {
        canDelete: false,
        reason: 'Category has products assigned',
      }
    }

    if (hasChildren) {
      return {
        canDelete: false,
        reason: 'Category has subcategories',
      }
    }

    return { canDelete: true }
  }

  // Load categories on initialization
  loadCategoryTree()

  return {
    // State
    categories,
    isLoading,
    isSaving,
    error,

    // Computed
    hasCategories,
    categoryCount,
    rootCategories,

    // Methods
    loadCategoryTree,
    loadFlatList,
    createCategory,
    updateCategory,
    deleteCategory,
    getCategoryById,
    getCategoryPath,
    canDeleteCategory,
  }
}
