<!--
  DeactivateProductDialog

  Dialog for deactivating a product with reason selection (T094).
  Warns about preventing sales while preserving history.
-->
<template>
  <Dialog v-model:open="isOpen">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Deactivate Product</DialogTitle>
        <DialogDescription>
          This product will no longer be available for sale, but historical data will be preserved.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 py-4">
        <!-- Product Info -->
        <div class="p-3 bg-muted rounded-lg">
          <div class="font-semibold">{{ product?.name }}</div>
          <code class="text-xs text-muted-foreground">{{ product?.sku }}</code>
        </div>

        <!-- Deactivation Reason (T094) -->
        <div class="space-y-2">
          <label class="text-sm font-medium">
            Reason <span class="text-destructive">*</span>
          </label>
          <Select v-model="selectedReason" :disabled="isProcessing">
            <SelectTrigger>
              <SelectValue placeholder="Select a reason..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="discontinued">Discontinued</SelectItem>
              <SelectItem value="out_of_stock">Out of Stock</SelectItem>
              <SelectItem value="recall">Recall</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <!-- Additional Notes -->
        <div class="space-y-2">
          <label class="text-sm font-medium">Notes (Optional)</label>
          <Textarea
            v-model="notes"
            placeholder="Additional context about deactivation..."
            rows="3"
            :disabled="isProcessing"
          />
        </div>

        <!-- Warning Alert -->
        <Alert>
          <AlertCircle class="h-4 w-4" />
          <AlertTitle>Warning</AlertTitle>
          <AlertDescription>
            This product cannot be sold while inactive. Reactivate anytime to resume sales.
          </AlertDescription>
        </Alert>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="handleCancel" :disabled="isProcessing">
          Cancel
        </Button>
        <Button
          variant="destructive"
          :disabled="isProcessing || !selectedReason"
          @click="handleSubmit"
        >
          <Spinner v-if="isProcessing" class="mr-2 h-4 w-4" />
          Deactivate
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { AlertCircle } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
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
import type { Product } from '@/domain/models'
import type { DeactivationReason } from '@/use-cases/catalog/DeactivateProduct'

interface DeactivateProductDialogProps {
  open: boolean
  product: Product | null
  isProcessing?: boolean
}

interface DeactivateProductDialogEmits {
  (e: 'update:open', value: boolean): void
  (e: 'submit', data: { reason: DeactivationReason; notes?: string }): void
}

const props = withDefaults(defineProps<DeactivateProductDialogProps>(), {
  isProcessing: false,
})

const emit = defineEmits<DeactivateProductDialogEmits>()

const isOpen = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
})

const selectedReason = ref<DeactivationReason | ''>('')
const notes = ref('')

function handleSubmit() {
  if (!selectedReason.value) return

  emit('submit', {
    reason: selectedReason.value as DeactivationReason,
    notes: notes.value || undefined,
  })
}

function handleCancel() {
  isOpen.value = false
}

function resetForm() {
  selectedReason.value = ''
  notes.value = ''
}

// Watch for dialog open/close
watch(() => props.open, (open) => {
  if (open) {
    resetForm()
  }
})
</script>
