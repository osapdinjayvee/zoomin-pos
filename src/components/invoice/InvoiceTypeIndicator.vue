<!--
  InvoiceTypeIndicator Component

  Displays invoice document type and VAT type with appropriate styling.

  Usage:
    <InvoiceTypeIndicator documentType="INVOICE" vatType="VAT" />
    <InvoiceTypeIndicator documentType="OFFICIAL_RECEIPT" vatType="NON_VAT" />
-->

<script setup lang="ts">
import { computed } from 'vue'
import type { DocumentType, VATType } from '@/domain/models/invoice/Invoice'
import { Badge } from '@/components/ui/badge'
import { FileText, Receipt } from 'lucide-vue-next'

interface Props {
  documentType: DocumentType
  vatType: VATType
  showIcon?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  showIcon: true,
})

const documentTypeConfig = computed(() => {
  switch (props.documentType) {
    case 'INVOICE':
      return {
        label: 'Invoice',
        icon: FileText,
        class: 'bg-blue-100 text-blue-800',
      }
    case 'OFFICIAL_RECEIPT':
      return {
        label: 'Official Receipt',
        icon: Receipt,
        class: 'bg-purple-100 text-purple-800',
      }
    default:
      return {
        label: props.documentType,
        icon: FileText,
        class: 'bg-gray-100 text-gray-800',
      }
  }
})

const vatTypeConfig = computed(() => {
  switch (props.vatType) {
    case 'VAT':
      return {
        label: 'VAT',
        class: 'bg-green-100 text-green-800',
      }
    case 'NON_VAT':
      return {
        label: 'Non-VAT',
        class: 'bg-gray-100 text-gray-800',
      }
    case 'ZERO_RATED':
      return {
        label: 'Zero-Rated',
        class: 'bg-blue-100 text-blue-800',
      }
    case 'VAT_EXEMPT':
      return {
        label: 'VAT-Exempt',
        class: 'bg-yellow-100 text-yellow-800',
      }
    default:
      return {
        label: props.vatType,
        class: 'bg-gray-100 text-gray-800',
      }
  }
})
</script>

<template>
  <div class="flex items-center gap-2">
    <Badge :class="documentTypeConfig.class" class="font-medium">
      <component
        :is="documentTypeConfig.icon"
        v-if="showIcon"
        class="mr-1 h-3 w-3"
      />
      {{ documentTypeConfig.label }}
    </Badge>
    <Badge :class="vatTypeConfig.class" class="font-medium">
      {{ vatTypeConfig.label }}
    </Badge>
  </div>
</template>
