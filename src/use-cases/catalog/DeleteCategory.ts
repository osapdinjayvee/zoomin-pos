/**
 * DeleteCategory Use Case
 *
 * Business logic for deleting a category.
 * Validates that category has no products or subcategories before deletion (T067).
 *
 * @module use-cases/catalog
 */

import { CategoryRepository } from '@/infrastructure/repositories'
import { AuditService } from '@/infrastructure/services/AuditService'

export interface DeleteCategoryRequest {
  categoryId: string
}

export interface DeleteCategoryResponse {
  success: boolean
  error?: string
}

export class DeleteCategory {
  private categoryRepository: CategoryRepository
  private auditService?: AuditService

  constructor(categoryRepository: CategoryRepository, auditService?: AuditService) {
    this.categoryRepository = categoryRepository
    this.auditService = auditService
  }

  async execute(request: DeleteCategoryRequest): Promise<DeleteCategoryResponse> {
    try {
      // Validate category exists
      const category = this.categoryRepository.findById(request.categoryId)
      if (!category) {
        return {
          success: false,
          error: 'Category not found',
        }
      }

      // T067: Prevent deletion if category has products
      if (this.categoryRepository.hasProducts(request.categoryId)) {
        return {
          success: false,
          error: 'Cannot delete category: products are assigned to this category. Please reassign or delete products first.',
        }
      }

      // T067: Prevent deletion if category has subcategories
      if (this.categoryRepository.hasChildren(request.categoryId)) {
        return {
          success: false,
          error: 'Cannot delete category: subcategories exist. Please delete or move subcategories first.',
        }
      }

      // Store category details for audit log before deletion
      const categoryData = {
        id: category.id,
        name: category.name,
        parentId: category.parentId,
        storeId: category.storeId,
      }

      // Delete category
      await this.categoryRepository.delete(request.categoryId)

      // Audit logging (T070)
      if (this.auditService) {
        await this.auditService.logEvent({
          eventType: 'CATEGORY_DELETED',
          entityType: 'category',
          entityId: request.categoryId,
          payload: categoryData,
        })
      }

      return {
        success: true,
      }
    } catch (error) {
      console.error('DeleteCategory error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete category',
      }
    }
  }
}
