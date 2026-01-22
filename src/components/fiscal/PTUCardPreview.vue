<template>
  <Dialog :open="open" @update:open="$emit('update:open', $event)">
    <DialogContent class="max-w-4xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>PTU Card Preview</DialogTitle>
        <DialogDescription>
          BIR-compliant PTU card for display at point of sale
        </DialogDescription>
      </DialogHeader>

      <div v-if="!cardData" class="text-center py-12 text-muted-foreground">
        No PTU card data available
      </div>

      <div v-else>
        <!-- Print-ready PTU Card -->
        <div
          id="ptu-card-print"
          class="bg-white border-2 border-gray-800 p-8 space-y-6 print:border-black"
          style="font-family: 'Courier New', monospace"
        >
          <!-- Header -->
          <div class="text-center border-b-2 border-gray-800 pb-4 print:border-black">
            <h1 class="text-2xl font-bold mb-2">{{ cardData.authorizationLabel }}</h1>
            <div class="text-lg font-mono">{{ cardData.authorizationNumber }}</div>
          </div>

          <!-- Business Information -->
          <div class="space-y-3">
            <div class="font-bold text-sm border-b border-gray-400 pb-1">BUSINESS INFORMATION</div>
            <div class="grid grid-cols-[140px_1fr] gap-y-2">
              <div class="font-semibold">Business Name:</div>
              <div>{{ cardData.businessName }}</div>

              <div class="font-semibold">TIN:</div>
              <div class="font-mono">{{ cardData.tinFormatted }}</div>

              <div class="font-semibold">Address:</div>
              <div>{{ cardData.businessAddress }}</div>

              <div class="font-semibold">VAT Status:</div>
              <div>{{ cardData.vatRegistered ? 'VAT REGISTERED' : 'NON-VAT' }}</div>
            </div>
          </div>

          <!-- Authorization Details -->
          <div class="space-y-3">
            <div class="font-bold text-sm border-b border-gray-400 pb-1">AUTHORIZATION DETAILS</div>
            <div class="grid grid-cols-[140px_1fr] gap-y-2">
              <div class="font-semibold">{{ cardData.authorizationLabel }}:</div>
              <div class="font-mono">{{ cardData.authorizationNumber }}</div>

              <div v-if="cardData.authorizationDate" class="font-semibold">{{ cardData.authorizationDateLabel }}:</div>
              <div v-if="cardData.authorizationDate">{{ formatDate(cardData.authorizationDate) }}</div>

              <div v-if="cardData.min" class="font-semibold">MIN:</div>
              <div v-if="cardData.min" class="font-mono">{{ cardData.min }}</div>
            </div>
          </div>

          <!-- Supplier Information -->
          <div v-if="cardData.supplierName" class="space-y-3">
            <div class="font-bold text-sm border-b border-gray-400 pb-1">SUPPLIER INFORMATION</div>
            <div class="grid grid-cols-[140px_1fr] gap-y-2">
              <div class="font-semibold">Supplier Name:</div>
              <div>{{ cardData.supplierName }}</div>

              <div v-if="cardData.supplierTinFormatted" class="font-semibold">Supplier TIN:</div>
              <div v-if="cardData.supplierTinFormatted" class="font-mono">
                {{ cardData.supplierTinFormatted }}
              </div>

              <div v-if="cardData.supplierAddress" class="font-semibold">Supplier Address:</div>
              <div v-if="cardData.supplierAddress">{{ cardData.supplierAddress }}</div>

              <div v-if="cardData.accreditationNumber" class="font-semibold">Accreditation No.:</div>
              <div v-if="cardData.accreditationNumber" class="font-mono">
                {{ cardData.accreditationNumber }}
              </div>

              <div v-if="cardData.accreditationValidUntil" class="font-semibold">Valid Until:</div>
              <div v-if="cardData.accreditationValidUntil">
                {{ formatDate(cardData.accreditationValidUntil) }}
              </div>
            </div>
          </div>

          <!-- Footer -->
          <div class="text-center text-xs pt-4 border-t-2 border-gray-800 print:border-black">
            <div class="font-semibold">THIS MACHINE IS REGISTERED WITH THE BUREAU OF INTERNAL REVENUE</div>
            <div class="mt-1">Display this card prominently at point of sale</div>
          </div>
        </div>

        <!-- Print Button -->
        <div class="flex justify-end mt-6 space-x-2 print:hidden">
          <Button variant="outline" @click="$emit('update:open', false)">Close</Button>
          <Button @click="handlePrint">
            <Printer class="mr-2 h-4 w-4" />
            Print PTU Card
          </Button>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Printer } from 'lucide-vue-next'
import type { PTUCardData } from '@/use-cases/fiscal/GeneratePTUCard'

interface Props {
  open: boolean
  cardData: PTUCardData | null
}

defineProps<Props>()

defineEmits<{
  'update:open': [value: boolean]
}>()

function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function handlePrint() {
  window.print()
}
</script>

<style>
@media print {
  body * {
    visibility: hidden;
  }
  #ptu-card-print,
  #ptu-card-print * {
    visibility: visible;
  }
  #ptu-card-print {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
  }
}
</style>
