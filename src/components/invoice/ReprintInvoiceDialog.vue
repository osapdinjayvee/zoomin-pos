<!--
  ReprintInvoiceDialog Component

  Modal dialog for reprinting an existing invoice.
  Captures reprint reason and logs the event.

  Usage:
    <ReprintInvoiceDialog
      v-model:open="isOpen"
      :invoice="invoice"
      :storeId="storeId"
      :deviceId="deviceId"
      @reprint-success="handleSuccess"
    />
-->

<script setup lang="ts">
import { ref, computed } from 'vue'
import type { InvoiceWithLines } from '@/domain/models/invoice/Invoice'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Printer, AlertCircle } from 'lucide-vue-next'
import { ReprintInvoice } from '@/use-cases/invoice'
import { InvoiceRepository } from '@/infrastructure/repositories'
import { AuditService } from '@/infrastructure/services/AuditService'
import InvoiceStatusBadge from './InvoiceStatusBadge.vue'
import InvoiceTypeIndicator from './InvoiceTypeIndicator.vue'

interface Props {
  open: boolean
  invoice: InvoiceWithLines | null
  storeId: string
  deviceId?: string
}

interface Emits {
  (e: 'update:open', value: boolean): void
  (e: 'reprint-success', invoice: InvoiceWithLines): void
}

const props = withDefaults(defineProps<Props>(), {
  deviceId: 'SYSTEM',
})

const emit = defineEmits<Emits>()

// Form state
const reprintedBy = ref('')
const reason = ref('Customer requested copy')
const isReprinting = ref(false)
const error = ref<string | null>(null)

// Use-case instance
const invoiceRepository = new InvoiceRepository()
const auditService = new AuditService(props.storeId, props.deviceId)
const reprintInvoiceUseCase = new ReprintInvoice(invoiceRepository, auditService)

/**
 * Format centavos to peso string
 */
function formatPesos(centavos: number): string {
  const pesos = centavos / 100
  return `₱${pesos.toFixed(2)}`
}

/**
 * Check if form is valid
 */
const isFormValid = computed(() => {
  return reprintedBy.value.trim() !== ''
})

/**
 * Handle reprint invoice
 */
async function handleReprint() {
  if (!props.invoice || !isFormValid.value) return

  isReprinting.value = true
  error.value = null

  try {
    const response = await reprintInvoiceUseCase.execute({
      invoiceId: props.invoice.id,
      reprintedBy: reprintedBy.value,
      reason: reason.value || undefined,
    })

    if (response.success && response.invoice) {
      emit('reprint-success', response.invoice)
      emit('update:open', false)
      resetForm()
    } else {
      error.value = response.error || 'Failed to reprint invoice'
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Unknown error'
  } finally {
    isReprinting.value = false
  }
}

/**
 * Reset form
 */
function resetForm() {
  reprintedBy.value = ''
  reason.value = 'Customer requested copy'
  error.value = null
}

/**
 * Handle dialog close
 */
function handleClose() {
  emit('update:open', false)
  resetForm()
}
</script>

<template>
  <Dialog :open="open" @update:open="handleClose">
    <DialogContent class="max-w-md">
      <DialogHeader>
        <DialogTitle class="flex items-center space-x-2">
          <Printer class="h-5 w-5" />
          <span>Reprint Invoice</span>
        </DialogTitle>
        <DialogDescription>
          Print a duplicate copy of this invoice. The reprint event will be logged for audit purposes.
        </DialogDescription>
      </DialogHeader>

      <div v-if="invoice" class="space-y-4">
        <!-- Invoice Summary -->
        <div class="rounded-lg border bg-muted/50 p-4 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-sm font-medium">Invoice Number</span>
            <span class="font-mono font-semibold">{{ invoice.invoiceNumber }}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-sm font-medium">Date</span>
            <span class="text-sm">{{ invoice.transactionDate }}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-sm font-medium">Type</span>
            <InvoiceTypeIndicator
              :documentType="invoice.documentType"
              :vatType="invoice.vatType"
              :showIcon="false"
            />
          </div>
          <div class="flex items-center justify-between">
            <span class="text-sm font-medium">Status</span>
            <InvoiceStatusBadge :status="invoice.status" />
          </div>
          <div class="flex items-center justify-between">
            <span class="text-sm font-medium">Total</span>
            <span class="font-semibold">{{ formatPesos(invoice.totalAmount) }}</span>
          </div>
          <div v-if="invoice.buyerName" class="flex items-center justify-between">
            <span class="text-sm font-medium">Buyer</span>
            <span class="text-sm">{{ invoice.buyerName }}</span>
          </div>
        </div>

        <!-- Error Alert -->
        <Alert v-if="error" variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>

        <!-- Reprint Form -->
        <div class="space-y-4">
          <div class="space-y-2">
            <Label for="reprintedBy">
              User ID <span class="text-destructive">*</span>
            </Label>
            <Input
              id="reprintedBy"
              v-model="reprintedBy"
              placeholder="Enter your user ID"
              required
            />
          </div>

          <div class="space-y-2">
            <Label for="reason">Reason for Reprint</Label>
            <Textarea
              id="reason"
              v-model="reason"
              placeholder="Optional reason for reprinting"
              rows="2"
            />
          </div>
        </div>

        <!-- Audit Notice -->
        <Alert>
          <AlertCircle class="h-4 w-4" />
          <AlertDescription>
            This reprint will be logged in the audit trail with timestamp and user information.
          </AlertDescription>
        </Alert>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="handleClose" :disabled="isReprinting">
          Cancel
        </Button>
        <Button @click="handleReprint" :disabled="!isFormValid || isReprinting">
          <Printer class="mr-2 h-4 w-4" />
          {{ isReprinting ? 'Reprinting...' : 'Print Invoice' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
