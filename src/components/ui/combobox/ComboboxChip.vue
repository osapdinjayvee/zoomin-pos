<script setup lang="ts">
import { X } from 'lucide-vue-next'
import { ComboboxCancel } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'

defineProps<{
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <span
    data-slot="combobox-chip"
    :class="
      cn(
        'inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground',
        $props.class
      )
    "
  >
    <slot />
    <ComboboxCancel
      :class="
        cn(
          'inline-flex h-3 w-3 items-center justify-center rounded-sm hover:bg-secondary-foreground/20'
        )
      "
    >
      <X class="h-2.5 w-2.5" />
    </ComboboxCancel>
  </span>
</template>
