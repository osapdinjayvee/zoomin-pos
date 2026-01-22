<!--
  MultiSelectCombobox - Reusable multi-select combobox component

  Based on shadcn-ui combobox pattern with multi-select support.

  Usage:
  ```vue
  <MultiSelectCombobox
    v-model="selectedIds"
    :items="items"
    label="Select Items"
    placeholder="Choose items..."
    value-key="id"
    label-key="name"
  />
  ```

  Props:
  - modelValue: string[] - Array of selected values (v-model)
  - items: T[] - Array of items to display
  - valueKey: keyof T - Key to use as value (default: 'id')
  - labelKey: keyof T - Key to use as label (default: 'name')
  - placeholder: string - Placeholder text
  - label: string - Label text above combobox
  - description: string - Help text below combobox
  - emptyMessage: string - Message when no items match search
  - searchable: boolean - Enable search filtering (default: true)
-->
<template>
  <div class="w-full">
    <label v-if="label" class="text-sm font-medium mb-2 block">
      {{ label }}
    </label>
    <Combobox
      :model-value="modelValue"
      :multiple="true"
      :open="isOpen"
      @update:open="isOpen = $event"
      @update:model-value="handleValueChange"
    >
      <ComboboxAnchor class="w-full">
        <ComboboxChips class="w-full !min-h-9 h-auto !py-1">
          <ComboboxChip v-for="val in modelValue" :key="val" :value="val">
            {{ getDisplayValue(val) }}
          </ComboboxChip>
          <ComboboxChipsInput
            :placeholder="selectedCount > 0 ? '' : placeholder"
            v-model="searchTerm"
            @focus="handleFocus"
          />
        </ComboboxChips>
      </ComboboxAnchor>
      <ComboboxList
        :style="{ width: 'var(--reka-combobox-trigger-width)' }"
        align="start"
      >
        <ComboboxViewport>
          <ComboboxEmpty>{{ emptyMessage }}</ComboboxEmpty>
          <ComboboxItem
            v-for="item in filteredItems"
            :key="getItemValue(item)"
            :value="getItemValue(item)"
            class="!flex !items-center !justify-between"
          >
            <span class="flex-1">{{ getItemLabel(item) }}</span>
            <ComboboxItemIndicator>
              <Check class="h-4 w-4" />
            </ComboboxItemIndicator>
          </ComboboxItem>
        </ComboboxViewport>
      </ComboboxList>
    </Combobox>
    <p v-if="description" class="text-sm text-muted-foreground mt-1">
      {{ description }}
    </p>
  </div>
</template>

<script setup lang="ts" generic="T extends Record<string, any>">
import { ref, computed } from 'vue'
import {
  Combobox,
  ComboboxAnchor,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxList,
  ComboboxViewport,
} from '@/components/ui/combobox'
import { Check } from 'lucide-vue-next'

interface MultiSelectComboboxProps<T> {
  /**
   * Array of selected values
   */
  modelValue: string[]

  /**
   * Array of items to display
   */
  items: T[]

  /**
   * Key to use as the value (default: 'id')
   */
  valueKey?: keyof T

  /**
   * Key to use as the label (default: 'name')
   */
  labelKey?: keyof T

  /**
   * Placeholder text when no items are selected
   */
  placeholder?: string

  /**
   * Label text above the combobox
   */
  label?: string

  /**
   * Description text below the combobox
   */
  description?: string

  /**
   * Message to show when no items match search
   */
  emptyMessage?: string

  /**
   * Enable search filtering (default: true)
   */
  searchable?: boolean
}

const props = withDefaults(defineProps<MultiSelectComboboxProps<T>>(), {
  valueKey: 'id' as keyof T,
  labelKey: 'name' as keyof T,
  placeholder: 'Select items...',
  emptyMessage: 'No items found.',
  searchable: true,
})

const emit = defineEmits<{
  'update:modelValue': [value: string[]]
}>()

const searchTerm = ref('')
const isOpen = ref(false)

const selectedCount = computed(() => props.modelValue.length)

const filteredItems = computed(() => {
  if (!props.searchable || !searchTerm.value.trim()) {
    return props.items
  }

  const query = searchTerm.value.toLowerCase()
  return props.items.filter((item) => {
    const label = String(item[props.labelKey]).toLowerCase()
    return label.includes(query)
  })
})

function getItemValue(item: T): string {
  return String(item[props.valueKey])
}

function getItemLabel(item: T): string {
  return String(item[props.labelKey])
}

function getDisplayValue(value: string): string {
  const item = props.items.find((item) => getItemValue(item) === value)
  return item ? getItemLabel(item) : value
}

function handleValueChange(value: string[]) {
  emit('update:modelValue', value)
  // Keep dropdown open after selection in multiple mode
  isOpen.value = true
}

function handleFocus() {
  isOpen.value = true
}
</script>
