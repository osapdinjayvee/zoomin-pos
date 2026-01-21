<template>
  <Field name="categoryId" v-slot="{ componentField }" class="w-full">
    <FieldGroup>
      <FieldLabel for="product-category">Category</FieldLabel>
      <Select
        v-bind="componentField"
        :model-value="formData.categoryId"
        :disabled="isDisabled"
        @update:model-value="handleCategoryChange"
      >
        <SelectTrigger id="product-category" class="w-full">
          <SelectValue placeholder="Select a category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="add_new" class="text-primary font-medium">
            <Plus class="h-4 w-4 mr-2 inline" />
            Add Category
          </SelectItem>
          <SelectItem
            v-for="category in categories"
            :key="category.id"
            :value="category.id"
          >
            {{ category.name }}
          </SelectItem>
        </SelectContent>
      </Select>
      <FieldDescription>
        Optional product category
      </FieldDescription>
    </FieldGroup>
  </Field>

  <!-- Add Category Dialog -->
  <Dialog :open="showDialog" @update:open="showDialog = $event">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Add New Category</DialogTitle>
        <DialogDescription>
          Create a new product category for your store.
        </DialogDescription>
      </DialogHeader>
      <div class="space-y-4 py-4">
        <FieldGroup>
          <FieldLabel for="new-category-name">Category Name</FieldLabel>
          <Input
            id="new-category-name"
            v-model="newCategoryName"
            placeholder="e.g., Beverages, Electronics"
            @keydown.enter="saveNewCategory"
          />
        </FieldGroup>
      </div>
      <DialogFooter>
        <Button variant="outline" @click="cancelAddCategory">Cancel</Button>
        <Button @click="saveNewCategory" :disabled="!newCategoryName.trim() || isSaving">
          {{ isSaving ? 'Creating...' : 'Create Category' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Field } from 'vee-validate'
import { Plus } from 'lucide-vue-next'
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
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  FieldGroup,
  FieldLabel,
  FieldDescription,
} from '@/components/ui/field'
import { CategoryRepository } from '@/infrastructure/repositories'
import type { Category } from '@/domain/models'
import type { ProductFormData } from '@/composables/useProductForm'
import { saveDatabase } from '@/infrastructure/database'

interface CategorySelectorProps {
  formData: ProductFormData
  storeId: string
  isDisabled: boolean
}

const props = defineProps<CategorySelectorProps>()

const categoryRepository = new CategoryRepository()
const categories = ref<Category[]>([])
const showDialog = ref(false)
const newCategoryName = ref('')
const isSaving = ref(false)
const previousValue = ref<string>('')

onMounted(async () => {
  loadCategories()
})

function loadCategories() {
  try {
    categories.value = categoryRepository.findByStoreId(props.storeId)
  } catch (error) {
    console.error('Failed to load categories:', error)
    categories.value = []
  }
}

function handleCategoryChange(value: string) {
  if (value === 'add_new') {
    previousValue.value = props.formData.categoryId
    showDialog.value = true
  } else {
    props.formData.categoryId = value
  }
}

function cancelAddCategory() {
  showDialog.value = false
  newCategoryName.value = ''
  // Restore previous value
  props.formData.categoryId = previousValue.value
}

async function saveNewCategory() {
  if (!newCategoryName.value.trim() || isSaving.value) return

  isSaving.value = true
  try {
    const newCategory = categoryRepository.create({
      storeId: props.storeId,
      name: newCategoryName.value.trim(),
      parentId: undefined,
    })

    await saveDatabase()

    // Reload categories
    loadCategories()

    // Set the newly created category as selected
    props.formData.categoryId = newCategory.id

    // Close dialog and reset
    showDialog.value = false
    newCategoryName.value = ''
  } catch (error) {
    console.error('Failed to create category:', error)
    alert('Failed to create category. Please try again.')
  } finally {
    isSaving.value = false
  }
}
</script>
