<template>
  <Dialog :open="open" @update:open="$emit('update:open', $event)">
    <DialogContent class="max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{{ isEditMode ? 'Edit' : 'Create' }} Invoice Series</DialogTitle>
        <DialogDescription>
          {{ isEditMode ? 'Update the invoice series configuration' : 'Create a new invoice series with sequential numbering' }}
        </DialogDescription>
      </DialogHeader>

      <form @submit.prevent="handleSubmit" class="space-y-6">
        <!-- Series Name and Prefix -->
        <div class="grid grid-cols-2 gap-4">
          <div class="space-y-2">
            <Label for="seriesName">Series Name</Label>
            <Input
              id="seriesName"
              v-model="formData.seriesName"
              placeholder="e.g., VAT Sales 2026"
              required
            />
            <p class="text-xs text-muted-foreground">
              Descriptive name for this series
            </p>
          </div>

          <div class="space-y-2">
            <Label for="seriesPrefix">Series Prefix</Label>
            <Input
              id="seriesPrefix"
              v-model="formData.seriesPrefix"
              placeholder="e.g., VAT-2026-"
              required
              :disabled="isEditMode"
            />
            <p class="text-xs text-muted-foreground">
              Prefix for invoice numbers (e.g., VAT-2026-)
            </p>
          </div>
        </div>

        <!-- Document Type and VAT Type -->
        <div class="grid grid-cols-2 gap-4">
          <div class="space-y-2">
            <Label for="documentType">Document Type</Label>
            <Select v-model="formData.documentType" :disabled="isEditMode">
              <SelectTrigger id="documentType">
                <SelectValue placeholder="Select document type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="INVOICE">Invoice</SelectItem>
                <SelectItem value="OFFICIAL_RECEIPT">Official Receipt</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-2">
            <Label for="vatType">VAT Type</Label>
            <Select v-model="formData.vatType" :disabled="isEditMode">
              <SelectTrigger id="vatType">
                <SelectValue placeholder="Select VAT type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="VAT">VAT</SelectItem>
                <SelectItem value="NON_VAT">Non-VAT</SelectItem>
                <SelectItem value="ZERO_RATED">Zero-Rated</SelectItem>
                <SelectItem value="VAT_EXEMPT">VAT-Exempt</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <!-- Number Range -->
        <div class="space-y-2">
          <Label>Invoice Number Range</Label>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <Input
                v-model.number="formData.startingNumber"
                type="number"
                placeholder="Starting number"
                min="1"
                required
                :disabled="isEditMode"
              />
            </div>
            <div>
              <Input
                v-model.number="formData.endingNumber"
                type="number"
                placeholder="Ending number"
                min="1"
                required
                :disabled="isEditMode"
              />
            </div>
          </div>
          <p class="text-xs text-muted-foreground">
            Total capacity: {{ totalCapacity.toLocaleString() }} numbers
          </p>
        </div>

        <!-- ATP Information -->
        <div class="space-y-4">
          <div class="flex items-center space-x-2">
            <Checkbox id="hasAtp" v-model:checked="hasAtp" />
            <Label for="hasAtp" class="font-normal">
              This series has an ATP (Authority to Print)
            </Label>
          </div>

          <div v-if="hasAtp" class="space-y-4 pl-6 border-l-2 border-muted">
            <div class="space-y-2">
              <Label for="atpNumber">ATP Number</Label>
              <Input
                id="atpNumber"
                v-model="formData.atpNumber"
                placeholder="Enter ATP number"
              />
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div class="space-y-2">
                <Label for="atpValidFrom">Valid From</Label>
                <Input
                  id="atpValidFrom"
                  v-model="formData.atpValidFrom"
                  type="date"
                />
              </div>

              <div class="space-y-2">
                <Label for="atpValidUntil">Valid Until</Label>
                <Input
                  id="atpValidUntil"
                  v-model="formData.atpValidUntil"
                  type="date"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- Active Status -->
        <div class="flex items-center space-x-2">
          <Checkbox id="isActive" v-model:checked="formData.isActive" />
          <Label for="isActive" class="font-normal">
            Series is active (can be used for new invoices)
          </Label>
        </div>

        <!-- Validation Errors -->
        <Alert v-if="validationErrors.length > 0" variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertTitle>Validation Errors</AlertTitle>
          <AlertDescription>
            <ul class="list-disc pl-4 space-y-1">
              <li v-for="(error, index) in validationErrors" :key="index">{{ error }}</li>
            </ul>
          </AlertDescription>
        </Alert>

        <!-- Actions -->
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            @click="$emit('update:open', false)"
            :disabled="isSaving"
          >
            Cancel
          </Button>
          <Button type="submit" :disabled="isSaving">
            <Loader2 v-if="isSaving" class="mr-2 h-4 w-4 animate-spin" />
            {{ isEditMode ? 'Update' : 'Create' }} Series
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { AlertCircle, Loader2 } from 'lucide-vue-next'
import type { InvoiceSeries, DocumentType, VATType } from '@/domain/models/invoice/InvoiceSeries'

interface Props {
  open: boolean
  series?: InvoiceSeries
  storeId: string
  isSaving?: boolean
  validationErrors?: string[]
}

const props = withDefaults(defineProps<Props>(), {
  isSaving: false,
  validationErrors: () => [],
})

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [data: {
    seriesName: string
    seriesPrefix: string
    documentType: DocumentType
    vatType: VATType
    startingNumber: number
    endingNumber: number
    atpNumber?: string
    atpValidFrom?: string
    atpValidUntil?: string
    isActive: boolean
  }]
}>()

// Form data
const formData = ref({
  seriesName: '',
  seriesPrefix: '',
  documentType: 'INVOICE' as DocumentType,
  vatType: 'VAT' as VATType,
  startingNumber: 1,
  endingNumber: 10000,
  atpNumber: '',
  atpValidFrom: '',
  atpValidUntil: '',
  isActive: true,
})

const hasAtp = ref(false)

// Computed
const isEditMode = computed(() => !!props.series)

const totalCapacity = computed(() => {
  return Math.max(0, formData.value.endingNumber - formData.value.startingNumber + 1)
})

// Watch for series prop changes (edit mode)
watch(
  () => props.series,
  (series) => {
    if (series) {
      formData.value = {
        seriesName: series.seriesName,
        seriesPrefix: series.seriesPrefix,
        documentType: series.documentType,
        vatType: series.vatType,
        startingNumber: series.startingNumber,
        endingNumber: series.endingNumber,
        atpNumber: series.atpNumber || '',
        atpValidFrom: series.atpValidFrom || '',
        atpValidUntil: series.atpValidUntil || '',
        isActive: series.isActive,
      }
      hasAtp.value = !!series.atpNumber
    } else {
      // Reset form for create mode
      formData.value = {
        seriesName: '',
        seriesPrefix: '',
        documentType: 'INVOICE',
        vatType: 'VAT',
        startingNumber: 1,
        endingNumber: 10000,
        atpNumber: '',
        atpValidFrom: '',
        atpValidUntil: '',
        isActive: true,
      }
      hasAtp.value = false
    }
  },
  { immediate: true }
)

// Methods
function handleSubmit() {
  const data = {
    ...formData.value,
    atpNumber: hasAtp.value ? formData.value.atpNumber : undefined,
    atpValidFrom: hasAtp.value ? formData.value.atpValidFrom : undefined,
    atpValidUntil: hasAtp.value ? formData.value.atpValidUntil : undefined,
  }
  emit('submit', data)
}
</script>
