/**
 * GetCategoryTree Use Case
 *
 * Business logic for retrieving hierarchical category tree structure.
 * Implements T064 (hierarchical loading) and T065 (category path/breadcrumbs).
 *
 * @module use-cases/catalog
 */

import { CategoryRepository, ProductRepository } from '@/infrastructure/repositories'
import type { Category, CategoryWithMetadata } from '@/domain/models'

export interface GetCategoryTreeRequest {
  storeId: string
  includeProductCount?: boolean
}

export interface GetCategoryTreeResponse {
  success: boolean
  categories?: CategoryWithMetadata[]
  error?: string
}

export class GetCategoryTree {
  private categoryRepository: CategoryRepository
  private productRepository?: ProductRepository

  constructor(categoryRepository: CategoryRepository, productRepository?: ProductRepository) {
    this.categoryRepository = categoryRepository
    this.productRepository = productRepository
  }

  async execute(request: GetCategoryTreeRequest): Promise<GetCategoryTreeResponse> {
    try {
      // Load all categories for the store
      const allCategories = this.categoryRepository.findByStoreId(request.storeId)

      // Build tree structure starting from root categories (T064)
      const rootCategories = allCategories.filter((cat) => !cat.parentId)
      const tree = rootCategories.map((root) => this.buildCategoryNode(root, allCategories, request.includeProductCount))

      return {
        success: true,
        categories: tree,
      }
    } catch (error) {
      console.error('GetCategoryTree error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to load category tree',
      }
    }
  }

  /**
   * Build category node with metadata and children (recursive)
   */
  private buildCategoryNode(
    category: Category,
    allCategories: Category[],
    includeProductCount?: boolean
  ): CategoryWithMetadata {
    // Find direct children
    const children = allCategories.filter((cat) => cat.parentId === category.id)

    // Calculate level and path (T065)
    const { level, path } = this.calculateLevelAndPath(category, allCategories)

    // Build node with metadata
    const node: CategoryWithMetadata = {
      ...category,
      level,
      path,
      children: children.map((child) => this.buildCategoryNode(child, allCategories, includeProductCount)),
    }

    // Add product count if requested
    if (includeProductCount && this.productRepository) {
      const productCount = this.productRepository.countByCategory(category.id)
      node.productCount = productCount
    }

    return node
  }

  /**
   * Calculate category level and full path (T065)
   */
  private calculateLevelAndPath(category: Category, allCategories: Category[]): { level: number; path: string[] } {
    const path: string[] = []
    let currentCategory: Category | null = category
    let level = 0

    // Traverse up to build path from root to current
    while (currentCategory) {
      path.unshift(currentCategory.name)

      if (currentCategory.parentId) {
        const parent = allCategories.find((cat) => cat.id === currentCategory!.parentId)
        currentCategory = parent || null
        level++
      } else {
        currentCategory = null
      }
    }

    return { level, path }
  }

  /**
   * Get flat list of all categories with metadata
   */
  async getFlatList(request: GetCategoryTreeRequest): Promise<GetCategoryTreeResponse> {
    try {
      const allCategories = this.categoryRepository.findByStoreId(request.storeId)

      const flatList = allCategories.map((category) => {
        const { level, path } = this.calculateLevelAndPath(category, allCategories)

        const node: CategoryWithMetadata = {
          ...category,
          level,
          path,
        }

        if (request.includeProductCount && this.productRepository) {
          node.productCount = this.productRepository.countByCategory(category.id)
        }

        return node
      })

      // Sort by path for hierarchical display
      flatList.sort((a, b) => a.path.join('/').localeCompare(b.path.join('/')))

      return {
        success: true,
        categories: flatList,
      }
    } catch (error) {
      console.error('GetCategoryTree getFlatList error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to load categories',
      }
    }
  }

  /**
   * Get category path/breadcrumbs for a specific category (T065)
   */
  getCategoryPath(categoryId: string, allCategories: Category[]): string[] {
    const category = allCategories.find((cat) => cat.id === categoryId)
    if (!category) return []

    const { path } = this.calculateLevelAndPath(category, allCategories)
    return path
  }
}
