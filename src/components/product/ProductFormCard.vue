<template>
  <div class="w-full">
    <!-- Error Alert -->
    <Alert v-if="error" variant="destructive" class="mb-4">
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <!-- Warnings Alert -->
    <Alert v-if="hasWarnings" variant="warning" class="mb-4 border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
      <AlertDescription>
        <ul class="list-disc list-inside space-y-1">
          <li v-for="warning in validationWarnings" :key="warning.field">
            {{ warning.message }}
          </li>
        </ul>
      </AlertDescription>
    </Alert>

    <!-- Form Fields Slot -->
    <slot
      :formData="formData"
      :isLoading="isLoading"
      :isSaving="isSaving"
      :getFieldError="getFieldError"
      :getFieldWarning="getFieldWarning"
      :isEditMode="isEditMode"
    />
  </div>
</template>

<script setup lang="ts">
import { Alert, AlertDescription } from '@/components/ui/alert'
import type { ProductFormData } from '@/composables/useProductForm'
import type { ValidationRule } from '@/use-cases/catalog/ValidateProductData'

interface ProductFormCardProps {
  formData: ProductFormData
  isLoading: boolean
  isSaving: boolean
  isValid: boolean
  hasChanges: boolean
  hasWarnings: boolean
  isEditMode: boolean
  error: string | null
  validationWarnings: ValidationRule[]
  submitLabel?: string
  getFieldError: (fieldName: string) => string | null
  getFieldWarning: (fieldName: string) => string | null
}

const props = defineProps<ProductFormCardProps>()
</script>
