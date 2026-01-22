<!--
  VariantListTable

  Table display for product variants showing attributes, pricing, and actions.
-->
<template>
  <div class="space-y-4">
    <!-- Variants List -->
    <div v-if="variants.length > 0" class="border rounded-lg overflow-hidden">
      <table class="w-full">
        <thead class="bg-muted/50">
          <tr>
            <th class="text-left text-sm font-medium p-3">Variant</th>
            <th class="text-left text-sm font-medium p-3">SKU</th>
            <th class="text-left text-sm font-medium p-3">Attributes</th>
            <th class="text-right text-sm font-medium p-3">Price</th>
            <th class="text-center text-sm font-medium p-3">Status</th>
            <th class="text-right text-sm font-medium p-3">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="variant in variants"
            :key="variant.id"
            class="border-t hover:bg-accent/50 transition-colors"
            :class="{ 'opacity-50': !variant.isActive }"
          >
            <!-- Variant Name -->
            <td class="p-3">
              <div class="font-medium text-sm">{{ variant.name }}</div>
              <div v-if="variant.barcode" class="text-xs text-muted-foreground font-mono">
                {{ variant.barcode }}
              </div>
            </td>

            <!-- SKU -->
            <td class="p-3">
              <code class="text-xs bg-muted px-2 py-1 rounded">{{ variant.sku }}</code>
            </td>

            <!-- Attributes -->
            <td class="p-3">
              <div class="flex flex-wrap gap-1">
                <Badge
                  v-for="(value, key) in variant.attributes"
                  :key="key"
                  variant="secondary"
                  class="text-xs"
                >
                  {{ key }}: {{ value }}
                </Badge>
              </div>
            </td>

            <!-- Price (T082: shows override or base) -->
            <td class="p-3 text-right">
              <div class="font-medium">₱{{ (variant.effectivePrice / 100).toFixed(2) }}</div>
              <div v-if="variant.price" class="text-xs text-muted-foreground">
                (Override)
              </div>
            </td>

            <!-- Status -->
            <td class="p-3 text-center">
              <Badge :variant="variant.isActive ? 'default' : 'secondary'" class="text-xs">
                {{ variant.isActive ? 'Active' : 'Inactive' }}
              </Badge>
            </td>

            <!-- Actions -->
            <td class="p-3">
              <div class="flex justify-end gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  @click="$emit('edit', variant)"
                  title="Edit variant"
                >
                  <Pencil class="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  @click="$emit('toggle-active', variant.id)"
                  :title="variant.isActive ? 'Deactivate' : 'Activate'"
                >
                  <component :is="variant.isActive ? ArchiveX : ArchiveRestore" class="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  @click="$emit('delete', variant)"
                  title="Delete variant"
                >
                  <Trash2 class="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Empty State -->
    <div v-else class="text-center py-8 border border-dashed rounded-lg">
      <Package class="h-12 w-12 mx-auto text-muted-foreground mb-2" />
      <p class="text-sm text-muted-foreground">No variants created yet</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Pencil, Trash2, ArchiveX, ArchiveRestore, Package } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import type { ProductVariantWithProduct } from '@/domain/models'

interface VariantListTableProps {
  variants: ProductVariantWithProduct[]
}

interface VariantListTableEmits {
  (e: 'edit', variant: ProductVariantWithProduct): void
  (e: 'delete', variant: ProductVariantWithProduct): void
  (e: 'toggle-active', variantId: string): void
}

defineProps<VariantListTableProps>()
defineEmits<VariantListTableEmits>()
</script>
