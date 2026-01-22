<!--
  ProductBarcodeManagerConnected

  Connected version that integrates with useProductBarcodes for saved products.
  For editing existing products with database persistence.
-->
<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <div>
        <h3 class="text-sm font-medium">Barcodes</h3>
        <p class="text-xs text-muted-foreground">
          Manage scannable barcodes for this product ({{ barcodeCount }})
        </p>
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        :disabled="isDisabled || isSaving"
        @click="showAddDialog = true"
      >
        <Plus class="h-4 w-4 mr-2" />
        Add Barcode
      </Button>
    </div>

    <!-- Error Alert -->
    <Alert v-if="error" variant="destructive" class="mb-4">
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <!-- Barcodes List -->
    <div v-if="hasBarcodes" class="space-y-2">
      <div
        v-for="barcode in barcodes"
        :key="barcode.id"
        class="flex items-start gap-2 p-3 border rounded-lg hover:bg-accent/50 transition-colors"
      >
        <div class="flex-1 space-y-1">
          <div class="flex items-center gap-2">
            <code class="text-sm font-mono font-semibold">{{ barcode.barcode }}</code>
            <Badge variant="secondary" class="text-xs">{{ barcode.barcodeType }}</Badge>
            <Badge v-if="barcode.isPrimary" variant="default" class="text-xs">
              <Star class="h-3 w-3 mr-1 fill-current" />
              Primary
            </Badge>
          </div>
          <p class="text-xs text-muted-foreground">
            Added {{ formatDate(barcode.createdAt) }}
          </p>
        </div>

        <!-- Actions -->
        <div class="flex gap-1">
          <Button
            v-if="!barcode.isPrimary"
            type="button"
            size="sm"
            variant="ghost"
            :disabled="isDisabled || isSaving"
            @click="handleSetPrimary(barcode.id)"
            title="Set as primary"
          >
            <Star class="h-4 w-4 text-muted-foreground" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            :disabled="isDisabled || isSaving || barcodeCount === 1"
            @click="confirmRemove(barcode)"
          >
            <Trash2 class="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else class="text-center py-8 border border-dashed rounded-lg">
      <Package class="h-12 w-12 mx-auto text-muted-foreground mb-2" />
      <p class="text-sm text-muted-foreground">No barcodes added yet</p>
      <Button
        type="button"
        size="sm"
        variant="outline"
        class="mt-2"
        :disabled="isDisabled"
        @click="showAddDialog = true"
      >
        <Plus class="h-4 w-4 mr-2" />
        Add First Barcode
      </Button>
    </div>

    <!-- Add Barcode Dialog -->
    <Dialog v-model:open="showAddDialog">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Barcode</DialogTitle>
          <DialogDescription>
            Add a new scannable barcode for this product
          </DialogDescription>
        </DialogHeader>

        <div class="space-y-4 py-4">
          <div class="space-y-2">
            <label class="text-sm font-medium">Barcode</label>
            <Input
              v-model="newBarcode.barcode"
              placeholder="e.g., 4902430123456"
              class="font-mono"
            />
            <p v-if="barcodeError" class="text-sm text-destructive">{{ barcodeError }}</p>
          </div>

          <div class="space-y-2">
            <label class="text-sm font-medium">Barcode Type</label>
            <Select v-model="newBarcode.barcodeType">
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="EAN13">EAN-13 (13 digits)</SelectItem>
                <SelectItem value="UPC">UPC (12 digits)</SelectItem>
                <SelectItem value="CODE128">Code 128</SelectItem>
                <SelectItem value="QR">QR Code</SelectItem>
                <SelectItem value="INTERNAL">Internal Code</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="flex items-center gap-2">
            <Checkbox
              id="set-primary"
              v-model:checked="newBarcode.isPrimary"
              :disabled="barcodeCount === 0"
            />
            <label for="set-primary" class="text-sm cursor-pointer">
              Set as primary barcode
            </label>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="showAddDialog = false">Cancel</Button>
          <Button :disabled="isSaving || !newBarcode.barcode" @click="handleAddBarcode">
            <Spinner v-if="isSaving" class="mr-2 h-4 w-4" />
            Add Barcode
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- Remove Confirmation Dialog -->
    <Dialog v-model:open="showRemoveDialog">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove Barcode</DialogTitle>
          <DialogDescription>
            Are you sure you want to remove this barcode?
          </DialogDescription>
        </DialogHeader>

        <div class="py-4">
          <div class="p-3 bg-muted rounded-lg">
            <code class="text-sm font-mono font-semibold">
              {{ barcodeToRemove?.barcode }}
            </code>
            <Badge variant="secondary" class="ml-2 text-xs">
              {{ barcodeToRemove?.barcodeType }}
            </Badge>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="showRemoveDialog = false">Cancel</Button>
          <Button
            variant="destructive"
            :disabled="isSaving"
            @click="handleRemoveBarcode"
          >
            <Spinner v-if="isSaving" class="mr-2 h-4 w-4" />
            Remove
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Plus, Star, Trash2, Package } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Alert, AlertDescription } from '@/components/ui/alert'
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
import { useProductBarcodes } from '@/composables/useProductBarcodes'
import type { ProductBarcode } from '@/domain/models'

interface ProductBarcodeManagerConnectedProps {
  productId: string
  storeId: string
  isDisabled?: boolean
}

const props = withDefaults(defineProps<ProductBarcodeManagerConnectedProps>(), {
  isDisabled: false,
})

const {
  barcodes,
  isSaving,
  error,
  hasBarcodes,
  barcodeCount,
  addBarcode,
  removeBarcode,
  setPrimaryBarcode,
  validateBarcode,
} = useProductBarcodes({
  productId: props.productId,
  storeId: props.storeId,
})

const showAddDialog = ref(false)
const showRemoveDialog = ref(false)
const barcodeToRemove = ref<ProductBarcode | null>(null)
const barcodeError = ref<string | null>(null)

const newBarcode = ref({
  barcode: '',
  barcodeType: 'EAN13' as 'EAN13' | 'UPC' | 'CODE128' | 'QR' | 'INTERNAL',
  isPrimary: false,
})

async function handleAddBarcode() {
  barcodeError.value = null

  // Validate barcode
  const validationError = validateBarcode(newBarcode.value.barcode, newBarcode.value.barcodeType)
  if (validationError) {
    barcodeError.value = validationError
    return
  }

  const result = await addBarcode(newBarcode.value)

  if (result.success) {
    showAddDialog.value = false
    newBarcode.value = {
      barcode: '',
      barcodeType: 'EAN13',
      isPrimary: false,
    }
  }
}

function confirmRemove(barcode: ProductBarcode) {
  barcodeToRemove.value = barcode
  showRemoveDialog.value = true
}

async function handleRemoveBarcode() {
  if (!barcodeToRemove.value) return

  const result = await removeBarcode(barcodeToRemove.value.id, 'User removed via UI')

  if (result.success) {
    showRemoveDialog.value = false
    barcodeToRemove.value = null
  }
}

async function handleSetPrimary(barcodeId: string) {
  await setPrimaryBarcode(barcodeId)
}

function formatDate(isoDate: string): string {
  const date = new Date(isoDate)
  return date.toLocaleDateString()
}
</script>
