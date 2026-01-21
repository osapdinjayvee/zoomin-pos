<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ title }}</CardTitle>
      <CardDescription v-if="description">{{ description }}</CardDescription>
    </CardHeader>
    <CardContent>
      <form class="flex flex-col gap-2" @submit="onSubmit">
        <!-- Error Alert -->
        <Alert v-if="error" variant="destructive">
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>

        <!-- Warnings Alert -->
        <Alert v-if="hasWarnings" variant="warning" class="border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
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

        <!-- Form Actions -->
        <div class="flex gap-2 justify-end mt-6">
          <Button
            v-if="showCancel"
            type="button"
            variant="outline"
            :disabled="isSaving"
            @click="onCancel"
          >
            Cancel
          </Button>
          <Button
            v-if="showReset && hasChanges"
            type="button"
            variant="outline"
            :disabled="isSaving"
            @click="onReset"
          >
            Reset
          </Button>
          <Button
            type="submit"
            :disabled="isSaving || !isValid"
          >
            <Spinner v-if="isSaving" class="mr-2 h-4 w-4" />
            <span v-if="isSaving">Saving...</span>
            <span v-else>{{ submitLabel }}</span>
          </Button>
        </div>
      </form>
    </CardContent>
  </Card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import type { ProductFormData } from '@/composables/useProductForm'
import type { ValidationRule } from '@/use-cases/catalog/ValidateProductData'

interface ProductFormCardProps {
  title: string
  description?: string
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
  showCancel?: boolean
  showReset?: boolean
  getFieldError: (fieldName: string) => string | null
  getFieldWarning: (fieldName: string) => string | null
}

const props = withDefaults(defineProps<ProductFormCardProps>(), {
  submitLabel: 'Save Product',
  showCancel: true,
  showReset: true,
})

const emit = defineEmits<{
  submit: []
  cancel: []
  reset: []
}>()

function onSubmit(event: Event) {
  event.preventDefault()
  emit('submit')
}

function onCancel() {
  emit('cancel')
}

function onReset() {
  emit('reset')
}
</script>
