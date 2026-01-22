<!--
  VATBreakdownCard Component

  Displays detailed VAT breakdown for an invoice with BIR-compliant formatting.

  Usage:
    <VATBreakdownCard
      :subtotalAmount="subtotalAmount"
      :vatAmount="vatAmount"
      :vatExemptAmount="vatExemptAmount"
      :zeroRatedAmount="zeroRatedAmount"
      :totalAmount="totalAmount"
      :vatRate="0.12"
    />
-->

<script setup lang="ts">
import { computed } from 'vue'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

interface Props {
  subtotalAmount: number // in centavos
  vatAmount: number // in centavos
  vatExemptAmount: number // in centavos
  zeroRatedAmount: number // in centavos
  totalAmount: number // in centavos
  vatRate: number // e.g., 0.12 for 12%
}

const props = defineProps<Props>()

/**
 * Format centavos to peso string
 */
function formatPesos(centavos: number): string {
  const pesos = centavos / 100
  return `₱${pesos.toFixed(2)}`
}

/**
 * Format VAT rate as percentage
 */
const vatRatePercentage = computed(() => {
  return `${(props.vatRate * 100).toFixed(0)}%`
})

/**
 * Calculate vatable sales (amount before VAT)
 * Formula: Vatable Sales = Total Amount / (1 + VAT Rate)
 */
const vatableSales = computed(() => {
  if (props.vatAmount === 0) return 0
  return props.subtotalAmount
})

/**
 * Check if there are any special tax categories
 */
const hasSpecialTaxCategories = computed(() => {
  return props.vatExemptAmount > 0 || props.zeroRatedAmount > 0
})
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle class="text-base">VAT Breakdown</CardTitle>
    </CardHeader>
    <CardContent class="space-y-3">
      <!-- Vatable Sales -->
      <div v-if="vatableSales > 0" class="flex justify-between text-sm">
        <span class="text-muted-foreground">Vatable Sales</span>
        <span class="font-medium">{{ formatPesos(vatableSales) }}</span>
      </div>

      <!-- VAT Amount -->
      <div v-if="vatAmount > 0" class="flex justify-between text-sm">
        <span class="text-muted-foreground">VAT {{ vatRatePercentage }}</span>
        <span class="font-medium">{{ formatPesos(vatAmount) }}</span>
      </div>

      <!-- VAT-Exempt Sales -->
      <div v-if="vatExemptAmount > 0" class="flex justify-between text-sm">
        <span class="text-muted-foreground">VAT-Exempt Sales</span>
        <span class="font-medium">{{ formatPesos(vatExemptAmount) }}</span>
      </div>

      <!-- Zero-Rated Sales -->
      <div v-if="zeroRatedAmount > 0" class="flex justify-between text-sm">
        <span class="text-muted-foreground">Zero-Rated Sales</span>
        <span class="font-medium">{{ formatPesos(zeroRatedAmount) }}</span>
      </div>

      <Separator />

      <!-- Subtotal (if multiple categories) -->
      <div v-if="hasSpecialTaxCategories" class="flex justify-between text-sm">
        <span class="text-muted-foreground">Subtotal</span>
        <span class="font-medium">{{ formatPesos(subtotalAmount) }}</span>
      </div>

      <!-- Total Amount -->
      <div class="flex justify-between text-base font-semibold">
        <span>Total Amount</span>
        <span>{{ formatPesos(totalAmount) }}</span>
      </div>

      <!-- BIR Compliance Note -->
      <div class="mt-4 rounded-md bg-muted p-3 text-xs text-muted-foreground">
        <p class="font-medium">BIR-Compliant Breakdown</p>
        <p class="mt-1">
          This breakdown follows Philippine BIR requirements for {{ vatAmount > 0 ? 'VAT' : 'Non-VAT' }} invoices.
        </p>
      </div>
    </CardContent>
  </Card>
</template>
