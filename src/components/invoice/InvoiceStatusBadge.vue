<!--
  InvoiceStatusBadge Component

  Displays invoice status with color-coded badge styling.

  Usage:
    <InvoiceStatusBadge status="ISSUED" />
    <InvoiceStatusBadge status="VOIDED" />
    <InvoiceStatusBadge status="REFUNDED" />
-->

<script setup lang="ts">
import { computed } from 'vue'
import type { InvoiceStatus } from '@/domain/models/invoice/Invoice'
import { Badge } from '@/components/ui/badge'

interface Props {
  status: InvoiceStatus
}

const props = defineProps<Props>()

const statusConfig = computed(() => {
  switch (props.status) {
    case 'ISSUED':
      return {
        label: 'Issued',
        variant: 'default' as const,
        class: 'bg-green-100 text-green-800 hover:bg-green-100',
      }
    case 'VOIDED':
      return {
        label: 'Voided',
        variant: 'destructive' as const,
        class: 'bg-red-100 text-red-800 hover:bg-red-100',
      }
    case 'REFUNDED':
      return {
        label: 'Refunded',
        variant: 'secondary' as const,
        class: 'bg-orange-100 text-orange-800 hover:bg-orange-100',
      }
    default:
      return {
        label: props.status,
        variant: 'outline' as const,
        class: '',
      }
  }
})
</script>

<template>
  <Badge :variant="statusConfig.variant" :class="statusConfig.class">
    {{ statusConfig.label }}
  </Badge>
</template>
