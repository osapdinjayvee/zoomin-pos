<!--
  CategoryTreeView

  Complete category management with tree view.
  Handles create, edit, delete operations with dialogs and confirmation.
-->
<template>
  <div class="space-y-4">
    <!-- Header with Actions -->
    <div class="flex items-center justify-between">
      <div>
        <h3 class="text-lg font-semibold">Categories</h3>
        <p class="text-sm text-muted-foreground">
          Organize products into hierarchical categories ({{ categoryCount }} total)
        </p>
      </div>
      <Button @click="openCreateDialog()">
        <Plus class="h-4 w-4 mr-2" />
        New Category
      </Button>
    </div>

    <!-- Error Alert -->
    <Alert v-if="error" variant="destructive">
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex items-center justify-center py-12">
      <Spinner class="h-8 w-8" />
      <span class="ml-2 text-sm text-muted-foreground">Loading categories...</span>
    </div>

    <!-- Tree View -->
    <div v-else-if="hasCategories" class="border rounded-lg p-4">
      <CategoryTreeNode
        v-for="category in categories"
        :key="category.id"
        :category="category"
        :show-product-count="true"
        @edit="openEditDialog"
        @delete="openDeleteDialog"
        @add-subcategory="openCreateSubcategoryDialog"
      />
    </div>

    <!-- Empty State -->
    <div v-else class="text-center py-12 border border-dashed rounded-lg">
      <Folder class="h-12 w-12 mx-auto text-muted-foreground mb-2" />
      <p class="text-sm text-muted-foreground mb-4">No categories created yet</p>
      <Button @click="openCreateDialog()">
        <Plus class="h-4 w-4 mr-2" />
        Create First Category
      </Button>
    </div>

    <!-- Create/Edit Dialog -->
    <CategoryFormDialog
      v-model:open="showFormDialog"
      :category="selectedCategory"
      :categories="categories"
      :is-saving="isSaving"
      :error="formError"
      @submit="handleFormSubmit"
    />

    <!-- Delete Confirmation Dialog -->
    <Dialog v-model:open="showDeleteDialog">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Category</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete this category?
          </DialogDescription>
        </DialogHeader>

        <div class="py-4">
          <div class="p-3 bg-muted rounded-lg">
            <div class="flex items-center gap-2">
              <Folder class="h-5 w-5 text-muted-foreground" />
              <span class="font-semibold">{{ categoryToDelete?.name }}</span>
            </div>
            <p v-if="categoryToDelete?.path" class="text-xs text-muted-foreground mt-1">
              {{ categoryToDelete.path.join(' > ') }}
            </p>
          </div>

          <!-- Warning Messages -->
          <Alert v-if="deleteWarning" variant="destructive" class="mt-4">
            <AlertDescription>{{ deleteWarning }}</AlertDescription>
          </Alert>

          <p class="text-sm text-muted-foreground mt-4">
            This action cannot be undone.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="showDeleteDialog = false" :disabled="isSaving">
            Cancel
          </Button>
          <Button
            variant="destructive"
            @click="handleDelete"
            :disabled="isSaving || !!deleteWarning"
          >
            <Spinner v-if="isSaving" class="mr-2 h-4 w-4" />
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Plus, Folder } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import CategoryTreeNode from './CategoryTreeNode.vue'
import CategoryFormDialog from './CategoryFormDialog.vue'
import { useCategoryTree } from '@/composables/useCategoryTree'
import type { CategoryWithMetadata } from '@/domain/models'

interface CategoryTreeViewProps {
  storeId: string
}

const props = defineProps<CategoryTreeViewProps>()

const {
  categories,
  isLoading,
  isSaving,
  error,
  hasCategories,
  categoryCount,
  createCategory,
  updateCategory,
  deleteCategory,
  canDeleteCategory,
} = useCategoryTree({ storeId: props.storeId })

const showFormDialog = ref(false)
const showDeleteDialog = ref(false)
const selectedCategory = ref<CategoryWithMetadata | null>(null)
const categoryToDelete = ref<CategoryWithMetadata | null>(null)
const formError = ref<string | null>(null)
const parentIdForNewCategory = ref<string | null>(null)

const deleteWarning = computed(() => {
  if (!categoryToDelete.value) return null

  const { canDelete, reason } = canDeleteCategory(categoryToDelete.value.id)
  return canDelete ? null : reason
})

function openCreateDialog() {
  selectedCategory.value = null
  parentIdForNewCategory.value = null
  formError.value = null
  showFormDialog.value = true
}

function openCreateSubcategoryDialog(parentCategory: CategoryWithMetadata) {
  selectedCategory.value = null
  parentIdForNewCategory.value = parentCategory.id
  formError.value = null
  showFormDialog.value = true
}

function openEditDialog(category: CategoryWithMetadata) {
  selectedCategory.value = category
  parentIdForNewCategory.value = null
  formError.value = null
  showFormDialog.value = true
}

function openDeleteDialog(category: CategoryWithMetadata) {
  categoryToDelete.value = category
  showDeleteDialog.value = true
}

async function handleFormSubmit(data: { name: string; parentId?: string | null }) {
  formError.value = null

  if (selectedCategory.value) {
    // Edit mode
    const result = await updateCategory(selectedCategory.value.id, data)
    if (result.success) {
      showFormDialog.value = false
    }
  } else {
    // Create mode
    const result = await createCategory({
      name: data.name,
      parentId: data.parentId || parentIdForNewCategory.value,
    })
    if (result.success) {
      showFormDialog.value = false
    }
  }
}

async function handleDelete() {
  if (!categoryToDelete.value) return

  const result = await deleteCategory(categoryToDelete.value.id)
  if (result.success) {
    showDeleteDialog.value = false
    categoryToDelete.value = null
  }
}
</script>
