<!--
  VariantFormDialog

  Dialog for creating or editing a product variant.
  Supports flexible attribute management (size, color, etc.) with auto SKU generation.
--
<template>
  <Dialog v-model:open="isOpen">
    <DialogContent class="max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{{ isEditMode ? 'Edit Variant' : 'New Variant' }}</DialogTitle>
        <DialogDescription>
          {{ isEditMode ? 'Update variant details' : 'Create a new product variant with specific attributes' }}
        </DialogDescription>
      </DialogHeader>

      <!-- Error Alert -->
      <Alert v-if="formError" variant="destructive" class="my-4">
        <AlertDescription>{{ formError }}</AlertDescription>
      </Alert>

      <div class="space-y-4 py-4">
        <!-- Variant Name -->
        <div class="space-y-2">
          <label class="text-sm font-medium">Variant Name <span class="text-destructive">*</span></label>
          <Input
            v-model="formData.name"
            placeholder="e.g., Small / Red, 500ml, 64GB"
            :disabled="isSaving"
          />
          <p v-if="errors.name" class="text-sm text-destructive">{{ errors.name }}</p>
          <p class="text-xs text-muted-foreground">Display name for this variant</p>
        </div>

        <!-- Variant Attributes (T079) -->
        <div class="space-y-2">
          <label class="text-sm font-medium">Attributes <span class="text-destructive">*</span></label>

          <!-- Existing Attributes -->
          <div v-for="(value, key) in formData.attributes" :key="key" class="flex gap-2">
            <Input
              :model-value="key"
              placeholder="Attribute name (e.g., Size, Color)"
              class="flex-1"
              :disabled="isSaving"
              @update:model-value="(newKey) => updateAttributeKey(key as string, newKey)"
            />
            <Input
              v-model="formData.attributes[key]"
              placeholder="Value (e.g., S, Red, 500ml)"
              class="flex-1"
              :disabled="isSaving"
            />
            <Button
              type="button"
              size="sm"
              variant="ghost"
              :disabled="isSaving"
              @click="removeAttribute(key as string)"
            >
              <Trash2 class="h-4 w-4" />
            </Button>
          </div>

          <!-- Add Attribute Button -->
          <Button
            type="button"
            variant="outline"
            size="sm"
            :disabled="isSaving"
            @click="addAttribute"
          >
            <Plus class="h-4 w-4 mr-2" />
            Add Attribute
          </Button>

          <p v-if="errors.attributes" class="text-sm text-destructive">{{ errors.attributes }}</p>
          <p class="text-xs text-muted-foreground">
            Define variant characteristics like Size, Color, Capacity, etc.
          </p>
        </div>

        <!-- SKU (Auto-generated or Manual) -->
        <div class="space-y-2">
          <label class="text-sm font-medium">SKU (T081)</label>
          <Input
            v-model="formData.sku"
            placeholder="Auto-generated from base SKU + attributes"
            :disabled="isSaving"
          />
          <p class="text-xs text-muted-foreground">
            Leave empty for auto-generation: {{ baseSku }} + attributes = {{ previewSku }}
          </p>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <!-- Price Override (T082) -->
          <div class="space-y-2">
            <label class="text-sm font-medium">Price Override</label>
            <Input
              v-model.number="formData.price"
              type="number"
              step="0.01"
              placeholder="Leave empty to use base price"
              :disabled="isSaving"
            />
            <p class="text-xs text-muted-foreground">
              Base: ₱{{ (basePrice / 100).toFixed(2) }}
            </p>
          </div>

          <!-- Cost Override -->
          <div class="space-y-2">
            <label class="text-sm font-medium">Cost Override</label>
            <Input
              v-model.number="formData.cost"
              type="number"
              step="0.01"
              placeholder="Leave empty to use base cost"
              :disabled="isSaving"
            />
            <p class="text-xs text-muted-foreground">
              Base: ₱{{ (baseCost / 100).toFixed(2) }}
            </p>
          </div>
        </div>

        <!-- Barcode (T083) -->
        <div class="space-y-2">
          <label class="text-sm font-medium">Barcode</label>
          <Input
            v-model="formData.barcode"
            placeholder="Variant-specific barcode (optional)"
            class="font-mono"
            :disabled="isSaving"
          />
        </div>

        <!-- Track Inventory -->
        <div class="flex items-center gap-2">
          <Checkbox
            id="track-inventory"
            v-model:checked="formData.trackInventory"
            :disabled="isSaving"
          />
          <label for="track-inventory" class="text-sm cursor-pointer">
            Track inventory separately for this variant
          </label>
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="handleCancel" :disabled="isSaving">Cancel</Button>
        <Button @click="handleSubmit" :disabled="isSaving || !isFormValid">
          <Spinner v-if="isSaving" class="mr-2 h-4 w-4" />
          {{ isEditMode ? 'Update' : 'Create' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Plus, Trash2 } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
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
import type { ProductVariant } from '@/domain/models'

interface VariantFormDialogProps {
  open: boolean
  variant?: ProductVariant | null
  baseSku: string
  basePrice: number
  baseCost: number
  isSaving?: boolean
  error?: string | null
}

interface VariantFormDialogEmits {
  (e: 'update:open', value: boolean): void
  (e: 'submit', data: {
    name: string
    attributes: Record<string, string>
    sku?: string
    price?: number | null
    cost?: number | null
    barcode?: string
    trackInventory?: boolean
  }): void
}

const props = withDefaults(defineProps<VariantFormDialogProps>(), {
  variant: null,
  isSaving: false,
  error: null,
})

const emit = defineEmits<VariantFormDialogEmits>()

const isOpen = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
})

const formData = ref({
  name: '',
  attributes: {} as Record<string, string>,
  sku: '',
  price: null as number | null,
  cost: null as number | null,
  barcode: '',
  trackInventory: false,
})

const errors = ref({
  name: '',
  attributes: '',
})

const formError = ref<string | null>(null)

const isEditMode = computed(() => !!props.variant)

const isFormValid = computed(() => {
  return (
    formData.value.name.trim().length > 0 &&
    Object.keys(formData.value.attributes).length > 0
  )
})

// T081: Preview auto-generated SKU
const previewSku = computed(() => {
  if (formData.value.sku) return formData.value.sku

  const suffix = Object.values(formData.value.attributes)
    .map((value) => value.toUpperCase().replace(/\s+/g, '-'))
    .join('-')

  return suffix ? `${props.baseSku}-${suffix}` : props.baseSku
})

function addAttribute() {
  const newKey = `Attribute${Object.keys(formData.value.attributes).length + 1}`
  formData.value.attributes[newKey] = ''
}

function removeAttribute(key: string) {
  delete formData.value.attributes[key]
  formData.value.attributes = { ...formData.value.attributes }
}

function updateAttributeKey(oldKey: string, newKey: string) {
  if (oldKey === newKey) return
  if (!newKey || newKey.trim().length === 0) return

  const value = formData.value.attributes[oldKey]
  delete formData.value.attributes[oldKey]
  formData.value.attributes[newKey] = value
  formData.value.attributes = { ...formData.value.attributes }
}

function validateForm(): boolean {
  errors.value.name = ''
  errors.value.attributes = ''

  if (!formData.value.name || formData.value.name.trim().length === 0) {
    errors.value.name = 'Variant name is required'
    return false
  }

  if (Object.keys(formData.value.attributes).length === 0) {
    errors.value.attributes = 'At least one attribute is required'
    return false
  }

  // Check for empty attribute keys or values
  for (const [key, value] of Object.entries(formData.value.attributes)) {
    if (!key || key.trim().length === 0 || !value || value.trim().length === 0) {
      errors.value.attributes = 'Attribute names and values cannot be empty'
      return false
    }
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
    attributes: formData.value.attributes,
    sku: formData.value.sku || undefined,
    price: formData.value.price ? Math.round(formData.value.price * 100) : null,
    cost: formData.value.cost ? Math.round(formData.value.cost * 100) : null,
    barcode: formData.value.barcode || undefined,
    trackInventory: formData.value.trackInventory,
  })
}

function handleCancel() {
  isOpen.value = false
}

function resetForm() {
  formData.value = {
    name: '',
    attributes: {},
    sku: '',
    price: null,
    cost: null,
    barcode: '',
    trackInventory: false,
  }
  errors.value = {
    name: '',
    attributes: '',
  }
  formError.value = null
}

// Watch for dialog open/close
watch(() => props.open, (open) => {
  if (open) {
    if (props.variant) {
      // Edit mode
      formData.value = {
        name: props.variant.name,
        attributes: { ...props.variant.attributes },
        sku: props.variant.sku,
        price: props.variant.price ? props.variant.price / 100 : null,
        cost: props.variant.cost ? props.variant.cost / 100 : null,
        barcode: props.variant.barcode || '',
        trackInventory: props.variant.trackInventory,
      }
    } else {
      // Create mode
      resetForm()
      // Add one default attribute
      addAttribute()
    }
  }
})

// Watch for external error
watch(() => props.error, (error) => {
  formError.value = error
})
</script>
