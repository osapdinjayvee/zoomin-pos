<!--
  CategoryFormDialog

  Dialog for creating or editing a product category.
  Supports parent category selection for hierarchical organization.
-->
<template>
  <Dialog v-model:open="isOpen">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{{ isEditMode ? 'Edit Category' : 'New Category' }}</DialogTitle>
        <DialogDescription>
          {{ isEditMode ? 'Update category details' : 'Create a new product category' }}
        </DialogDescription>
      </DialogHeader>

      <!-- Error Alert -->
      <Alert v-if="formError" variant="destructive" class="my-4">
        <AlertDescription>{{ formError }}</AlertDescription>
      </Alert>

      <div class="space-y-4 py-4">
        <!-- Category Name -->
        <div class="space-y-2">
          <label class="text-sm font-medium">Category Name <span class="text-destructive">*</span></label>
          <Input
            v-model="formData.name"
            placeholder="e.g., Beverages, Electronics"
            :disabled="isSaving"
            @keydown.enter="handleSubmit"
          />
          <p v-if="errors.name" class="text-sm text-destructive">{{ errors.name }}</p>
        </div>

        <!-- Parent Category (Optional) -->
        <div class="space-y-2">
          <label class="text-sm font-medium">Parent Category (Optional)</label>
          <Select v-model="formData.parentId" :disabled="isSaving">
            <SelectTrigger>
              <SelectValue placeholder="None (Root Category)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="null">None (Root Category)</SelectItem>
              <SelectItem
                v-for="category in availableParents"
                :key="category.id"
                :value="category.id"
                :disabled="category.id === editingCategoryId"
              >
                {{ category.path.join(' > ') }}
              </SelectItem>
            </SelectContent>
          </Select>
          <p class="text-xs text-muted-foreground">
            Select a parent category to create a subcategory
          </p>
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="handleCancel" :disabled="isSaving">Cancel</Button>
        <Button @click="handleSubmit" :disabled="isSaving || !formData.name">
          <Spinner v-if="isSaving" class="mr-2 h-4 w-4" />
          {{ isEditMode ? 'Update' : 'Create' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Category, CategoryWithMetadata } from '@/domain/models'

interface CategoryFormDialogProps {
  open: boolean
  category?: Category | null
  categories: CategoryWithMetadata[]
  isSaving?: boolean
  error?: string | null
}

interface CategoryFormDialogEmits {
  (e: 'update:open', value: boolean): void
  (e: 'submit', data: { name: string; parentId?: string | null }): void
}

const props = withDefaults(defineProps<CategoryFormDialogProps>(), {
  category: null,
  isSaving: false,
  error: null,
})

const emit = defineEmits<CategoryFormDialogEmits>()

const isOpen = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
})

const formData = ref({
  name: '',
  parentId: null as string | null,
})

const errors = ref({
  name: '',
})

const formError = ref<string | null>(null)

const isEditMode = computed(() => !!props.category)
const editingCategoryId = computed(() => props.category?.id || null)

// Filter out the category being edited and its children from parent options
const availableParents = computed(() => {
  if (!isEditMode.value) {
    return flattenCategories(props.categories)
  }

  // When editing, exclude the category itself and its descendants
  const excluded = new Set<string>()
  if (editingCategoryId.value) {
    excluded.add(editingCategoryId.value)
    addDescendants(editingCategoryId.value, props.categories, excluded)
  }

  return flattenCategories(props.categories).filter((cat) => !excluded.has(cat.id))
})

function flattenCategories(categories: CategoryWithMetadata[]): CategoryWithMetadata[] {
  const flattened: CategoryWithMetadata[] = []

  function traverse(nodes: CategoryWithMetadata[]) {
    for (const node of nodes) {
      flattened.push(node)
      if (node.children) {
        traverse(node.children)
      }
    }
  }

  traverse(categories)
  return flattened
}

function addDescendants(categoryId: string, categories: CategoryWithMetadata[], excluded: Set<string>) {
  function traverse(nodes: CategoryWithMetadata[]) {
    for (const node of nodes) {
      if (node.parentId === categoryId || excluded.has(node.parentId || '')) {
        excluded.add(node.id)
        if (node.children) {
          traverse(node.children)
        }
      }
    }
  }

  traverse(categories)
}

function validateForm(): boolean {
  errors.value.name = ''

  if (!formData.value.name || formData.value.name.trim().length === 0) {
    errors.value.name = 'Category name is required'
    return false
  }

  if (formData.value.name.trim().length > 100) {
    errors.value.name = 'Category name must be 100 characters or less'
    return false
  }

  return true
}

function handleSubmit() {
  formError.value = null

  if (!validateForm()) {
    return
  }

  emit('submit', {
    name: formData.value.name.trim(),
    parentId: formData.value.parentId,
  })
}

function handleCancel() {
  isOpen.value = false
}

function resetForm() {
  formData.value = {
    name: '',
    parentId: null,
  }
  errors.value = {
    name: '',
  }
  formError.value = null
}

// Watch for dialog open/close
watch(() => props.open, (open) => {
  if (open) {
    if (props.category) {
      // Edit mode
      formData.value = {
        name: props.category.name,
        parentId: props.category.parentId || null,
      }
    } else {
      // Create mode
      resetForm()
    }
  }
})

// Watch for external error
watch(() => props.error, (error) => {
  formError.value = error
})
</script>
