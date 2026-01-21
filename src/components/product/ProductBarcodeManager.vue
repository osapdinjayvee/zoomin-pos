<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <div>
        <h3 class="text-sm font-medium">Barcodes</h3>
        <p class="text-xs text-muted-foreground">Add multiple scannable barcodes for this product</p>
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        :disabled="isDisabled"
        @click="addBarcode"
      >
        <Plus class="h-4 w-4 mr-2" />
        Add Barcode
      </Button>
    </div>

    <!-- Barcodes List -->
    <div v-if="barcodes.length > 0" class="space-y-2">
      <div
        v-for="(barcode, index) in barcodes"
        :key="index"
        class="flex items-start gap-2 p-3 border rounded-lg"
      >
        <div class="flex-1 grid grid-cols-1 md:grid-cols-3 gap-2">
          <!-- Barcode Input -->
          <div class="md:col-span-2">
            <label class="text-xs text-muted-foreground mb-1 block">Barcode</label>
            <Input
              v-model="barcode.barcode"
              placeholder="e.g., 4902430123456"
              :disabled="isDisabled"
              class="font-mono"
            />
          </div>

          <!-- Barcode Type Select -->
          <div>
            <label class="text-xs text-muted-foreground mb-1 block">Type</label>
            <Select v-model="barcode.barcodeType" :disabled="isDisabled">
              <SelectTrigger class="w-full">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="EAN13">EAN-13</SelectItem>
                <SelectItem value="UPC">UPC</SelectItem>
                <SelectItem value="CODE128">Code 128</SelectItem>
                <SelectItem value="QR">QR Code</SelectItem>
                <SelectItem value="INTERNAL">Internal</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <!-- Actions -->
        <div class="flex flex-col gap-1 pt-6">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            :disabled="isDisabled"
            @click="togglePrimary(index)"
            :title="barcode.isPrimary ? 'Primary barcode' : 'Set as primary'"
          >
            <Star
              :class="[
                'h-4 w-4',
                barcode.isPrimary ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'
              ]"
            />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            :disabled="isDisabled || barcodes.length === 1"
            @click="removeBarcode(index)"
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
        @click="addBarcode"
      >
        <Plus class="h-4 w-4 mr-2" />
        Add First Barcode
      </Button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Plus, Star, Trash2, Package } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export interface BarcodeData {
  barcode: string
  barcodeType: string
  isPrimary: boolean
}

interface ProductBarcodeManagerProps {
  barcodes: BarcodeData[]
  isDisabled: boolean
}

const props = defineProps<ProductBarcodeManagerProps>()

const emit = defineEmits<{
  'update:barcodes': [barcodes: BarcodeData[]]
}>()

function addBarcode() {
  const newBarcodes = [
    ...props.barcodes,
    {
      barcode: '',
      barcodeType: 'EAN13',
      isPrimary: props.barcodes.length === 0, // First barcode is primary
    },
  ]
  emit('update:barcodes', newBarcodes)
}

function removeBarcode(index: number) {
  const newBarcodes = props.barcodes.filter((_, i) => i !== index)

  // If we removed the primary barcode, make the first one primary
  if (props.barcodes[index].isPrimary && newBarcodes.length > 0) {
    newBarcodes[0].isPrimary = true
  }

  emit('update:barcodes', newBarcodes)
}

function togglePrimary(index: number) {
  const newBarcodes = props.barcodes.map((barcode, i) => ({
    ...barcode,
    isPrimary: i === index, // Only the clicked one is primary
  }))
  emit('update:barcodes', newBarcodes)
}
</script>
