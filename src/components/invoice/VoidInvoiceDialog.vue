<template>
  <Dialog :open="open" @update:open="$emit('update:open', $event)">
    <DialogContent class="max-w-lg">
      <DialogHeader>
        <DialogTitle>Void Invoice</DialogTitle>
        <DialogDescription>
          Voiding an invoice cannot be undone. The invoice number will not be reused.
        </DialogDescription>
      </DialogHeader>

      <form @submit.prevent="handleSubmit" class="space-y-6">
        <!-- Invoice Information -->
        <div v-if="invoice" class="rounded-lg bg-muted p-4">
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-sm text-muted-foreground">Invoice Number:</span>
              <span class="font-mono font-semibold">{{ invoice.invoiceNumber }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-sm text-muted-foreground">Amount:</span>
              <span class="font-semibold">{{ formatAmount(invoice.totalAmount) }}</span>
            </div>
            <div v-if="invoice.buyerName" class="flex items-center justify-between">
              <span class="text-sm text-muted-foreground">Buyer:</span>
              <span class="text-sm">{{ invoice.buyerName }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-sm text-muted-foreground">Date:</span>
              <span class="text-sm">{{ formatDate(invoice.transactionDate) }}</span>
            </div>
          </div>
        </div>

        <!-- Void Reason -->
        <div class="space-y-2">
          <Label for="voidReason">Void Reason *</Label>
          <Select v-model="formData.voidReason" required>
            <SelectTrigger id="voidReason">
              <SelectValue placeholder="Select reason" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="CUSTOMER_REQUEST">Customer Request</SelectItem>
              <SelectItem value="PRICING_ERROR">Pricing Error</SelectItem>
              <SelectItem value="DUPLICATE_TRANSACTION">Duplicate Transaction</SelectItem>
              <SelectItem value="SYSTEM_ERROR">System Error</SelectItem>
              <SelectItem value="CANCELLED_SALE">Cancelled Sale</SelectItem>
              <SelectItem value="OTHER">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <!-- Void Reason Notes -->
        <div class="space-y-2">
          <Label for="voidReasonNotes">Additional Notes</Label>
          <Textarea
            id="voidReasonNotes"
            v-model="formData.voidReasonNotes"
            placeholder="Provide additional details about why this invoice is being voided..."
            rows="3"
          />
        </div>

        <!-- Supervisor Approval -->
        <div class="space-y-4 rounded-lg border border-orange-200 bg-orange-50 p-4">
          <div class="flex items-start space-x-2">
            <AlertCircle class="h-5 w-5 text-orange-600 mt-0.5" />
            <div class="flex-1">
              <h4 class="font-semibold text-sm text-orange-900">Supervisor Approval Required</h4>
              <p class="text-xs text-orange-700 mt-1">
                A supervisor must approve this void operation
              </p>
            </div>
          </div>

          <div class="space-y-2">
            <Label for="supervisorId">Supervisor ID *</Label>
            <Input
              id="supervisorId"
              v-model="formData.supervisorId"
              placeholder="Enter supervisor user ID"
              required
            />
          </div>

          <div class="space-y-2">
            <Label for="supervisorCode">Supervisor Approval Code</Label>
            <Input
              id="supervisorCode"
              v-model="formData.supervisorApprovalCode"
              type="password"
              placeholder="Enter approval code (optional)"
              autocomplete="off"
            />
            <p class="text-xs text-muted-foreground">
              Optional PIN or approval code for additional security
            </p>
          </div>
        </div>

        <!-- Error Display -->
        <Alert v-if="error" variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>

        <!-- Actions -->
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            @click="$emit('update:open', false)"
            :disabled="isVoiding"
          >
            Cancel
          </Button>
          <Button type="submit" variant="destructive" :disabled="isVoiding || !isFormValid">
            <Loader2 v-if="isVoiding" class="mr-2 h-4 w-4 animate-spin" />
            Void Invoice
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
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { AlertCircle, Loader2 } from 'lucide-vue-next'
import type { Invoice } from '@/domain/models/invoice/Invoice'
import type { VoidReason } from '@/use-cases/invoice/CancelInvoice'

interface Props {
  open: boolean
  invoice: Invoice | null
  isVoiding?: boolean
  error?: string | null
}

const props = withDefaults(defineProps<Props>(), {
  isVoiding: false,
  error: null,
})

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [data: {
    voidReason: VoidReason
    voidReasonNotes?: string
    supervisorId: string
    supervisorApprovalCode?: string
  }]
}>()

// Form data
const formData = ref({
  voidReason: '' as VoidReason | '',
  voidReasonNotes: '',
  supervisorId: '',
  supervisorApprovalCode: '',
})

// Computed
const isFormValid = computed(() => {
  return formData.value.voidReason !== '' && formData.value.supervisorId.trim() !== ''
})

// Watch for dialog open/close to reset form
watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      // Reset form when dialog closes
      formData.value = {
        voidReason: '' as VoidReason | '',
        voidReasonNotes: '',
        supervisorId: '',
        supervisorApprovalCode: '',
      }
    }
  }
)

// Methods
function formatAmount(centavos: number): string {
  const pesos = centavos / 100
  return `₱${pesos.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function handleSubmit() {
  if (!isFormValid.value) return

  emit('submit', {
    voidReason: formData.value.voidReason as VoidReason,
    voidReasonNotes: formData.value.voidReasonNotes || undefined,
    supervisorId: formData.value.supervisorId,
    supervisorApprovalCode: formData.value.supervisorApprovalCode || undefined,
  })
}
</script>
