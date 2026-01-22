<!--
  ProductStatusBadge

  Displays product activation status with appropriate styling and tooltip.
  Shows deactivation reason when applicable.
-->
<template>
  <div class="flex items-center gap-2">
    <Badge
      :variant="product.isActive ? 'default' : 'secondary'"
      class="text-xs"
    >
      {{ product.isActive ? 'Active' : 'Inactive' }}
    </Badge>

    <!-- Deactivation Info -->
    <div
      v-if="!product.isActive && (product.deactivationReason || product.deactivatedAt)"
      class="text-xs text-muted-foreground"
    >
      <span v-if="product.deactivationReason" class="capitalize">
        ({{ formatReason(product.deactivationReason) }})
      </span>
      <span v-if="showDate && product.deactivatedAt" class="ml-1">
        {{ formatDate(product.deactivatedAt) }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Badge } from '@/components/ui/badge'
import type { Product } from '@/domain/models'

interface ProductStatusBadgeProps {
  product: Product
  showDate?: boolean
}

withDefaults(defineProps<ProductStatusBadgeProps>(), {
  showDate: false,
})

function formatReason(reason: string): string {
  return reason.replace(/_/g, ' ')
}

function formatDate(isoDate: string): string {
  const date = new Date(isoDate)
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
</script>
