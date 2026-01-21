<template>
  <Field name="taxClassId" v-slot="{ componentField, errorMessage }" class="w-full">
    <FieldGroup>
      <FieldLabel for="product-tax-class">
        Tax Class <span class="text-destructive">*</span>
      </FieldLabel>
      <Select
        v-bind="componentField"
        :model-value="formData.taxClassId"
        :disabled="isDisabled"
        @update:model-value="handleTaxClassChange"
      >
        <SelectTrigger
          id="product-tax-class"
          :aria-invalid="!!errorMessage || !!fieldError"
          class="w-full"
        >
          <SelectValue placeholder="Select tax class" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="add_new" class="text-primary font-medium">
            <Plus class="h-4 w-4 mr-2 inline" />
            Add Tax Class
          </SelectItem>
          <SelectItem
            v-for="taxClass in taxClasses"
            :key="taxClass.id"
            :value="taxClass.id"
          >
            {{ taxClass.displayName }} ({{ formatTaxRate(taxClass.rate) }})
          </SelectItem>
        </SelectContent>
      </Select>
      <FieldDescription v-if="!errorMessage && !fieldError">
        Required for BIR tax calculation
      </FieldDescription>
      <FieldError v-if="errorMessage || fieldError">
        {{ errorMessage || fieldError }}
      </FieldError>
    </FieldGroup>
  </Field>

  <!-- Add Tax Class Dialog -->
  <Dialog :open="showDialog" @update:open="showDialog = $event">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Add New Tax Class</DialogTitle>
        <DialogDescription>
          Create a new tax classification for BIR compliance.
        </DialogDescription>
      </DialogHeader>
      <div class="space-y-4 py-4">
        <FieldGroup>
          <FieldLabel for="new-tax-code">Code</FieldLabel>
          <Input
            id="new-tax-code"
            v-model="newTaxClassCode"
            placeholder="e.g., VAT, VAT_EXEMPT"
          />
          <FieldDescription>
            Machine-readable code (e.g., VAT, VAT_EXEMPT, ZERO_RATED)
          </FieldDescription>
        </FieldGroup>

        <FieldGroup>
          <FieldLabel for="new-tax-display-name">Display Name</FieldLabel>
          <Input
            id="new-tax-display-name"
            v-model="newTaxClassDisplayName"
            placeholder="e.g., VAT 12%, VAT-Exempt"
          />
          <FieldDescription>
            Human-readable name shown to users
          </FieldDescription>
        </FieldGroup>

        <FieldGroup>
          <FieldLabel for="new-tax-rate">Tax Rate (%)</FieldLabel>
          <Input
            id="new-tax-rate"
            v-model.number="newTaxClassRate"
            type="number"
            step="0.01"
            min="0"
            max="100"
            placeholder="e.g., 12 for 12%"
          />
          <FieldDescription>
            Enter as percentage (e.g., 12 for 12%, 0 for exempt)
          </FieldDescription>
        </FieldGroup>
      </div>
      <DialogFooter>
        <Button variant="outline" @click="cancelAddTaxClass">Cancel</Button>
        <Button @click="saveNewTaxClass" :disabled="!isFormValid || isSaving">
          {{ isSaving ? 'Creating...' : 'Create Tax Class' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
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
  FieldError,
} from '@/components/ui/field'
import { TaxClassRepository } from '@/infrastructure/repositories'
import type { TaxClass } from '@/domain/models'
import type { ProductFormData } from '@/composables/useProductForm'
import { saveDatabase } from '@/infrastructure/database'

interface TaxClassSelectorProps {
  formData: ProductFormData
  storeId: string
  isDisabled: boolean
  getFieldError: (fieldName: string) => string | null
}

const props = defineProps<TaxClassSelectorProps>()

const taxClassRepository = new TaxClassRepository()
const taxClasses = ref<TaxClass[]>([])
const showDialog = ref(false)
const newTaxClassCode = ref('')
const newTaxClassDisplayName = ref('')
const newTaxClassRate = ref<number>(0)
const isSaving = ref(false)
const previousValue = ref<string>('')

const fieldError = computed(() => props.getFieldError('taxClassId'))

const isFormValid = computed(() => {
  return (
    newTaxClassCode.value.trim() !== '' &&
    newTaxClassDisplayName.value.trim() !== '' &&
    newTaxClassRate.value >= 0 &&
    newTaxClassRate.value <= 100
  )
})

onMounted(async () => {
  loadTaxClasses()
})

function loadTaxClasses() {
  try {
    taxClasses.value = taxClassRepository.findByStoreId(props.storeId)
  } catch (error) {
    console.error('Failed to load tax classes:', error)
    taxClasses.value = []
  }
}

function handleTaxClassChange(value: string) {
  if (value === 'add_new') {
    previousValue.value = props.formData.taxClassId
    showDialog.value = true
  } else {
    props.formData.taxClassId = value
  }
}

function cancelAddTaxClass() {
  showDialog.value = false
  newTaxClassCode.value = ''
  newTaxClassDisplayName.value = ''
  newTaxClassRate.value = 0
  // Restore previous value
  props.formData.taxClassId = previousValue.value
}

async function saveNewTaxClass() {
  if (!isFormValid.value || isSaving.value) return

  isSaving.value = true
  try {
    const newTaxClass = taxClassRepository.create({
      storeId: props.storeId,
      code: newTaxClassCode.value.trim().toUpperCase(),
      displayName: newTaxClassDisplayName.value.trim(),
      rate: newTaxClassRate.value / 100, // Convert percentage to decimal
    })

    await saveDatabase()

    // Reload tax classes
    loadTaxClasses()

    // Set the newly created tax class as selected
    props.formData.taxClassId = newTaxClass.id

    // Close dialog and reset
    showDialog.value = false
    newTaxClassCode.value = ''
    newTaxClassDisplayName.value = ''
    newTaxClassRate.value = 0
  } catch (error) {
    console.error('Failed to create tax class:', error)
    alert('Failed to create tax class. Please try again.')
  } finally {
    isSaving.value = false
  }
}

function formatTaxRate(rate: number): string {
  return `${(rate * 100).toFixed(0)}%`
}
</script>
