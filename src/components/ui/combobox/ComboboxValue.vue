<script setup lang="ts">
import { inject, computed } from 'vue'
import type { ComboboxRootContext } from 'reka-ui'
import { COMBOBOX_INJECTION_KEY } from 'reka-ui'

const rootContext = inject<ComboboxRootContext>(COMBOBOX_INJECTION_KEY)

const modelValue = computed(() => {
  return rootContext?.modelValue?.value
})
</script>

<template>
  <slot :values="modelValue" />
</template>
