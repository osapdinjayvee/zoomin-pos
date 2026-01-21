<template>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
    <!-- SKU Field -->
    <Field name="sku" v-slot="{ componentField, errorMessage }" class="w-full">
      <FieldGroup>
        <FieldLabel for="product-sku">
          SKU <span class="text-destructive">*</span>
        </FieldLabel>
        <InputGroup>
          <InputGroupInput
            id="product-sku"
            v-bind="componentField"
            v-model="formData.sku"
            type="text"
            placeholder="e.g., PROD-001"
            :disabled="isDisabled"
            :aria-invalid="!!errorMessage || !!fieldError"
            maxlength="50"
          />
          <InputGroupAddon v-if="!isEditMode" align="inline-end">
            <InputGroupButton
              variant="secondary"
              :disabled="isDisabled"
              @click="onGenerateSku"
            >
              Generate
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        <FieldDescription v-if="!errorMessage && !fieldError">
          Unique product identifier
        </FieldDescription>
        <FieldError v-if="errorMessage || fieldError">
          {{ errorMessage || fieldError }}
        </FieldError>
      </FieldGroup>
    </Field>

    <!-- Name Field -->
    <Field name="name" v-slot="{ componentField, errorMessage }" class="w-full">
      <FieldGroup>
        <FieldLabel for="product-name">
          Product Name <span class="text-destructive">*</span>
        </FieldLabel>
        <Input
          id="product-name"
          v-bind="componentField"
          v-model="formData.name"
          type="text"
          placeholder="e.g., Coca-Cola 1.5L"
          :disabled="isDisabled"
          :aria-invalid="!!errorMessage || !!fieldError"
          maxlength="200"
          class="w-full"
        />
        <FieldDescription v-if="!errorMessage && !fieldError">
          Display name for the product
        </FieldDescription>
        <FieldError v-if="errorMessage || fieldError">
          {{ errorMessage || fieldError }}
        </FieldError>
      </FieldGroup>
    </Field>

    <!-- Description Field (Full Width) -->
    <div class="col-span-full">
      <Field name="description" v-slot="{ componentField }" class="w-full">
        <FieldGroup>
          <FieldLabel for="product-description">Description</FieldLabel>
          <Textarea
            id="product-description"
            v-bind="componentField"
            v-model="formData.description"
            placeholder="Product description (optional)"
            :disabled="isDisabled"
            rows="3"
            class="w-full"
          />
          <FieldDescription>
            Optional detailed description
          </FieldDescription>
        </FieldGroup>
      </Field>
    </div>

    <!-- Unit Field -->
    <Field name="unit" v-slot="{ componentField }" class="w-full">
      <FieldGroup>
        <FieldLabel for="product-unit">
          Unit <span class="text-destructive">*</span>
        </FieldLabel>
        <Select
          v-bind="componentField"
          :model-value="formData.unit"
          :disabled="isDisabled"
          @update:model-value="handleUnitChange"
        >
          <SelectTrigger id="product-unit" class="w-full">
            <SelectValue placeholder="Select unit" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="add_new" class="text-primary font-medium">
              <Plus class="h-4 w-4 mr-2 inline" />
              Add Unit
            </SelectItem>
            <SelectItem
              v-for="unit in commonUnits"
              :key="unit"
              :value="unit"
            >
              {{ unit }}
            </SelectItem>
          </SelectContent>
        </Select>
        <FieldDescription>
          Unit of measure (e.g., pc, kg, box)
        </FieldDescription>
      </FieldGroup>
    </Field>

    <!-- Cost, Price, and Profit Margin in same row -->
    <div class="col-span-full grid grid-cols-1 md:grid-cols-3 gap-2">
      <!-- Cost Field -->
      <Field name="cost" v-slot="{ componentField }" class="w-full">
        <FieldGroup>
          <FieldLabel for="product-cost">Cost</FieldLabel>
          <InputGroup>
            <InputGroupAddon align="inline-start">
              <InputGroupText>₱</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              id="product-cost"
              v-bind="componentField"
              :model-value="formData.cost"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              :disabled="isDisabled"
              @update:model-value="handleCostChange"
            />
          </InputGroup>
          <FieldDescription>
            Cost price
          </FieldDescription>
        </FieldGroup>
      </Field>

      <!-- Price Field -->
      <Field name="price" v-slot="{ componentField, errorMessage }" class="w-full">
        <FieldGroup>
          <FieldLabel for="product-price">
            Price <span class="text-destructive">*</span>
          </FieldLabel>
          <InputGroup>
            <InputGroupAddon align="inline-start">
              <InputGroupText>₱</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              id="product-price"
              v-bind="componentField"
              :model-value="formData.price"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              :disabled="isDisabled"
              :aria-invalid="!!errorMessage || !!priceFieldError || !!fieldWarning"
              @update:model-value="handlePriceChange"
            />
          </InputGroup>
          <FieldDescription v-if="!errorMessage && !priceFieldError && !fieldWarning">
            Selling price
          </FieldDescription>
          <FieldError v-if="errorMessage || priceFieldError">
            {{ errorMessage || priceFieldError }}
          </FieldError>
          <FieldDescription v-else-if="fieldWarning" class="text-amber-600 dark:text-amber-500">
            {{ fieldWarning }}
          </FieldDescription>
        </FieldGroup>
      </Field>

      <!-- Profit Margin Field -->
      <Field name="profitMargin" class="w-full">
        <FieldGroup>
          <FieldLabel for="product-profit-margin">Profit Margin</FieldLabel>
          <InputGroup>
            <InputGroupInput
              id="product-profit-margin"
              :model-value="profitMargin"
              type="number"
              step="0.01"
              placeholder="0.00"
              :disabled="isDisabled"
              @update:model-value="handleProfitMarginChange"
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText>%</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
          <FieldDescription>
            Auto-calculated
          </FieldDescription>
        </FieldGroup>
      </Field>
    </div>

    <!-- Active Status (Edit Mode Only) -->
    <Field v-if="isEditMode" name="isActive" v-slot="{ componentField }" class="w-full">
      <FieldGroup>
        <div class="flex items-center gap-2">
          <Checkbox
            id="product-active"
            v-bind="componentField"
            :checked="formData.isActive"
            :disabled="isDisabled"
            @update:checked="formData.isActive = $event"
          />
          <FieldLabel for="product-active" class="!mt-0 cursor-pointer">
            Active Product
          </FieldLabel>
        </div>
        <FieldDescription>
          Inactive products are hidden from sales
        </FieldDescription>
      </FieldGroup>
    </Field>
  </div>

  <!-- Add Unit Dialog -->
  <Dialog :open="showUnitDialog" @update:open="showUnitDialog = $event">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Add New Unit</DialogTitle>
        <DialogDescription>
          Create a new unit of measure for products.
        </DialogDescription>
      </DialogHeader>
      <div class="space-y-4 py-4">
        <FieldGroup>
          <FieldLabel for="new-unit-name">Unit Name</FieldLabel>
          <Input
            id="new-unit-name"
            v-model="newUnitName"
            placeholder="e.g., bottle, can, sack"
            @keydown.enter="saveNewUnit"
          />
          <FieldDescription>
            Short unit name (e.g., pc, kg, box)
          </FieldDescription>
        </FieldGroup>
      </div>
      <DialogFooter>
        <Button variant="outline" @click="cancelAddUnit">Cancel</Button>
        <Button @click="saveNewUnit" :disabled="!newUnitName.trim()">
          Create Unit
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Field } from 'vee-validate'
import { Plus } from 'lucide-vue-next'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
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
import { Button } from '@/components/ui/button'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group'
import {
  FieldGroup,
  FieldLabel,
  FieldDescription,
  FieldError,
} from '@/components/ui/field'
import type { ProductFormData } from '@/composables/useProductForm'

interface ProductBasicFieldsProps {
  formData: ProductFormData
  isDisabled: boolean
  isEditMode: boolean
  getFieldError: (fieldName: string) => string | null
  getFieldWarning: (fieldName: string) => string | null
}

const props = defineProps<ProductBasicFieldsProps>()

const emit = defineEmits<{
  generateSku: []
}>()

// Common units
const commonUnits = ref<string[]>([
  'pc',
  'pcs',
  'box',
  'case',
  'pack',
  'kg',
  'g',
  'mg',
  'liter',
  'ml',
  'dozen',
  'pair',
  'set',
])

// Unit dialog state
const showUnitDialog = ref(false)
const newUnitName = ref('')
const previousUnit = ref('')

// Computed field errors and warnings
const fieldError = computed(() => props.getFieldError('sku'))
const priceFieldError = computed(() => props.getFieldError('price'))
const fieldWarning = computed(() => props.getFieldWarning('price'))

// Profit margin calculation
const profitMargin = computed(() => {
  if (props.formData.price > 0 && props.formData.cost > 0) {
    const margin = ((props.formData.price - props.formData.cost) / props.formData.price) * 100
    return Math.round(margin * 100) / 100 // Round to 2 decimals
  }
  return 0
})

function onGenerateSku() {
  emit('generateSku')
}

function handleUnitChange(value: string) {
  if (value === 'add_new') {
    previousUnit.value = props.formData.unit
    showUnitDialog.value = true
  } else {
    props.formData.unit = value
  }
}

function cancelAddUnit() {
  showUnitDialog.value = false
  newUnitName.value = ''
  // Restore previous value
  props.formData.unit = previousUnit.value
}

function saveNewUnit() {
  if (!newUnitName.value.trim()) return

  const newUnit = newUnitName.value.trim().toLowerCase()

  // Add to common units if not already present
  if (!commonUnits.value.includes(newUnit)) {
    commonUnits.value.push(newUnit)
    // Sort alphabetically
    commonUnits.value.sort()
  }

  // Set as selected
  props.formData.unit = newUnit

  // Close dialog and reset
  showUnitDialog.value = false
  newUnitName.value = ''
}

function handleCostChange(value: string | number) {
  const numValue = typeof value === 'string' ? parseFloat(value) : value
  props.formData.cost = isNaN(numValue) ? 0 : numValue
  // Note: When cost changes, margin will auto-recalculate if price exists
}

function handlePriceChange(value: string | number) {
  const numValue = typeof value === 'string' ? parseFloat(value) : value
  props.formData.price = isNaN(numValue) ? 0 : numValue
  // Note: When price changes, margin will auto-recalculate based on cost
}

function handleProfitMarginChange(value: string | number) {
  const marginValue = typeof value === 'string' ? parseFloat(value) : value
  if (isNaN(marginValue) || marginValue < 0 || marginValue >= 100 || props.formData.cost <= 0) return

  // Calculate price from cost and margin: price = cost / (1 - margin/100)
  const newPrice = props.formData.cost / (1 - marginValue / 100)
  props.formData.price = Math.round(newPrice * 100) / 100 // Round to 2 decimals
}
</script>
