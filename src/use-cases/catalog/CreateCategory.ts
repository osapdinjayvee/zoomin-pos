/**
 * CreateCategory Use Case
 *
 * Business logic for creating a new product category.
 * Validates category name, checks for duplicates, and creates hierarchical relationships.
 *
 * @module use-cases/catalog
 */

import { CategoryRepository } from '@/infrastructure/repositories'
import { AuditService } from '@/infrastructure/services/AuditService'
import type { Category } from '@/domain/models'

export interface CreateCategoryRequest {
  storeId: string
  name: string
  parentId?: string
}

export interface CreateCategoryResponse {
  success: boolean
  category?: Category
  error?: string
}

export class CreateCategory {
  private categoryRepository: CategoryRepository
  private auditService?: AuditService

  constructor(categoryRepository: CategoryRepository, auditService?: AuditService) {
    this.categoryRepository = categoryRepository
    this.auditService = auditService
  }

  async execute(request: CreateCategoryRequest): Promise<CreateCategoryResponse> {
    try {
      // Validate category name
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

      // Check for duplicate category name at same level
      const existingCategories = request.parentId
        ? this.categoryRepository.findByParentId(request.parentId)
        : this.categoryRepository.findRootCategories(request.storeId)

      const duplicate = existingCategories.find(
        (cat) => cat.name.toLowerCase() === request.name.trim().toLowerCase()
      )

      if (duplicate) {
        return {
          success: false,
          error: `Category "${request.name}" already exists at this level`,
        }
      }

      // Validate parent category exists
      if (request.parentId) {
        const parent = this.categoryRepository.findById(request.parentId)
        if (!parent) {
          return {
            success: false,
            error: 'Parent category not found',
          }
        }

        // Verify parent belongs to same store
        if (parent.storeId !== request.storeId) {
          return {
            success: false,
            error: 'Parent category belongs to a different store',
          }
        }
      }

      // Create category
      const category = await this.categoryRepository.create({
        storeId: request.storeId,
        name: request.name.trim(),
        parentId: request.parentId,
      })

      // Audit logging (T070)
      if (this.auditService) {
        await this.auditService.logEvent({
          eventType: 'CATEGORY_CREATED',
          entityType: 'category',
          entityId: category.id,
          payload: {
            name: category.name,
            parentId: category.parentId,
          },
        })
      }

      return {
        success: true,
        category,
      }
    } catch (error) {
      console.error('CreateCategory error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create category',
      }
    }
  }
}
