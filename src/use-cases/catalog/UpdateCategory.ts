/**
 * UpdateCategory Use Case
 *
 * Business logic for updating an existing category.
 * Validates changes, prevents circular parent relationships, and tracks modifications.
 *
 * @module use-cases/catalog
 */

import { CategoryRepository } from '@/infrastructure/repositories'
import { AuditService } from '@/infrastructure/services/AuditService'
import type { Category } from '@/domain/models'

export interface UpdateCategoryRequest {
  categoryId: string
  name?: string
  parentId?: string | null
}

export interface UpdateCategoryResponse {
  success: boolean
  category?: Category
  error?: string
}

export class UpdateCategory {
  private categoryRepository: CategoryRepository
  private auditService?: AuditService

  constructor(categoryRepository: CategoryRepository, auditService?: AuditService) {
    this.categoryRepository = categoryRepository
    this.auditService = auditService
  }

  async execute(request: UpdateCategoryRequest): Promise<UpdateCategoryResponse> {
    try {
      // Validate category exists
      const existingCategory = this.categoryRepository.findById(request.categoryId)
      if (!existingCategory) {
        return {
          success: false,
          error: 'Category not found',
        }
      }

      // Validate name if provided
      if (request.name !== undefined) {
        if (!request.name || request.name.trim().length === 0) {
          return {
            success: false,
            error: 'Category name is required',
          }
        }

        if (request.name.trim().length > 100) {
          return {
            success: false,
            error: 'Category name must be 100 characters or less',
          }
        }

        // Check for duplicate name at same level
        const parentId = request.parentId !== undefined ? request.parentId : existingCategory.parentId
        const siblings = parentId
          ? this.categoryRepository.findByParentId(parentId)
          : this.categoryRepository.findRootCategories(existingCategory.storeId)

        const duplicate = siblings.find(
          (cat) => cat.id !== request.categoryId && cat.name.toLowerCase() === request.name.trim().toLowerCase()
        )

        if (duplicate) {
          return {
            success: false,
            error: `Category "${request.name}" already exists at this level`,
          }
        }
      }

      // Validate parent change if provided
      if (request.parentId !== undefined) {
        // Allow null to make root category
        if (request.parentId !== null) {
          const parent = this.categoryRepository.findById(request.parentId)
          if (!parent) {
            return {
              success: false,
              error: 'Parent category not found',
            }
          }

          // Verify parent belongs to same store
          if (parent.storeId !== existingCategory.storeId) {
            return {
              success: false,
              error: 'Parent category belongs to a different store',
            }
          }

          // Prevent circular parent relationship
          if (this.wouldCreateCircularReference(request.categoryId, request.parentId)) {
            return {
              success: false,
              error: 'Cannot set parent: would create circular reference',
            }
          }

          // Prevent setting category as its own parent
          if (request.parentId === request.categoryId) {
            return {
              success: false,
              error: 'Category cannot be its own parent',
            }
          }
        }
      }

      // Track changes for audit
      const changes: Record<string, any> = {}
      if (request.name !== undefined && request.name !== existingCategory.name) {
        changes.name = { from: existingCategory.name, to: request.name }
      }
      if (request.parentId !== undefined && request.parentId !== existingCategory.parentId) {
        changes.parentId = { from: existingCategory.parentId, to: request.parentId }
      }

      // Update category
      const category = await this.categoryRepository.update(request.categoryId, {
        name: request.name?.trim(),
        parentId: request.parentId,
      })

      // Audit logging (T070)
      if (this.auditService && Object.keys(changes).length > 0) {
        await this.auditService.logEvent({
          eventType: 'CATEGORY_UPDATED',
          entityType: 'category',
          entityId: category.id,
          payload: {
            changes,
          },
        })
      }

      return {
        success: true,
        category,
      }
    } catch (error) {
      console.error('UpdateCategory error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update category',
      }
    }
  }

  /**
   * Check if changing parent would create circular reference
   */
  private wouldCreateCircularReference(categoryId: string, newParentId: string): boolean {
    let currentId: string | undefined = newParentId

    // Traverse up the parent chain
    while (currentId) {
      if (currentId === categoryId) {
        return true // Found circular reference
      }

      const parent = this.categoryRepository.findById(currentId)
      currentId = parent?.parentId
    }

    return false
  }
}
