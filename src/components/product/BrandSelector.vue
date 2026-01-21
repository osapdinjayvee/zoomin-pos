<template>
  <Field name="brandId" v-slot="{ componentField }" class="w-full">
    <FieldGroup>
      <FieldLabel for="product-brand">Brand</FieldLabel>
      <Select
        v-bind="componentField"
        :model-value="formData.brandId"
        :disabled="isDisabled"
        @update:model-value="handleBrandChange"
      >
        <SelectTrigger id="product-brand" class="w-full">
          <SelectValue placeholder="Select a brand" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="add_new" class="text-primary font-medium">
            <Plus class="h-4 w-4 mr-2 inline" />
            Add Brand
          </SelectItem>
          <SelectItem
            v-for="brand in brands"
            :key="brand.id"
            :value="brand.id"
          >
            {{ brand.name }}
          </SelectItem>
        </SelectContent>
      </Select>
      <FieldDescription>
        Optional product brand
      </FieldDescription>
    </FieldGroup>
  </Field>

  <!-- Add Brand Dialog -->
  <Dialog :open="showDialog" @update:open="showDialog = $event">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Add New Brand</DialogTitle>
        <DialogDescription>
          Create a new product brand for your store.
        </DialogDescription>
      </DialogHeader>
      <div class="space-y-4 py-4">
        <FieldGroup>
          <FieldLabel for="new-brand-name">Brand Name</FieldLabel>
          <Input
            id="new-brand-name"
            v-model="newBrandName"
            placeholder="e.g., Coca-Cola, Nike"
            @keydown.enter="saveNewBrand"
          />
        </FieldGroup>
      </div>
      <DialogFooter>
        <Button variant="outline" @click="cancelAddBrand">Cancel</Button>
        <Button @click="saveNewBrand" :disabled="!newBrandName.trim() || isSaving">
          {{ isSaving ? 'Creating...' : 'Create Brand' }}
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
import { BrandRepository } from '@/infrastructure/repositories'
import type { Brand } from '@/domain/models'
import type { ProductFormData } from '@/composables/useProductForm'
import { saveDatabase } from '@/infrastructure/database'

interface BrandSelectorProps {
  formData: ProductFormData
  storeId: string
  isDisabled: boolean
}

const props = defineProps<BrandSelectorProps>()

const brandRepository = new BrandRepository()
const brands = ref<Brand[]>([])
const showDialog = ref(false)
const newBrandName = ref('')
const isSaving = ref(false)
const previousValue = ref<string>('')

onMounted(async () => {
  loadBrands()
})

function loadBrands() {
  try {
    brands.value = brandRepository.findByStoreId(props.storeId)
  } catch (error) {
    console.error('Failed to load brands:', error)
    brands.value = []
  }
}

function handleBrandChange(value: string) {
  if (value === 'add_new') {
    previousValue.value = props.formData.brandId
    showDialog.value = true
  } else {
    props.formData.brandId = value
  }
}

function cancelAddBrand() {
  showDialog.value = false
  newBrandName.value = ''
  // Restore previous value
  props.formData.brandId = previousValue.value
}

async function saveNewBrand() {
  if (!newBrandName.value.trim() || isSaving.value) return

  isSaving.value = true
  try {
    const newBrand = brandRepository.create({
      storeId: props.storeId,
      name: newBrandName.value.trim(),
    })

    await saveDatabase()

    // Reload brands
    loadBrands()

    // Set the newly created brand as selected
    props.formData.brandId = newBrand.id

    // Close dialog and reset
    showDialog.value = false
    newBrandName.value = ''
  } catch (error) {
    console.error('Failed to create brand:', error)
    alert('Failed to create brand. Please try again.')
  } finally {
    isSaving.value = false
  }
}
</script>
