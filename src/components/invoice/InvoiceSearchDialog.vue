<!--
  InvoiceSearchDialog Component

  Advanced search dialog for finding invoices by various criteria.

  Usage:
    <InvoiceSearchDialog
      v-model:open="isOpen"
      :storeId="storeId"
      @invoice-selected="handleSelect"
    />
-->

<script setup lang="ts">
import { ref, computed } from 'vue'
import type { Invoice, InvoiceStatus } from '@/domain/models/invoice/Invoice'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Search, AlertCircle, FileText } from 'lucide-vue-next'
import { InvoiceRepository } from '@/infrastructure/repositories'
import InvoiceStatusBadge from './InvoiceStatusBadge.vue'
import InvoiceTypeIndicator from './InvoiceTypeIndicator.vue'

interface Props {
  open: boolean
  storeId: string
}

interface Emits {
  (e: 'update:open', value: boolean): void
  (e: 'invoice-selected', invoice: Invoice): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

// Form state
const searchCriteria = ref({
  invoiceNumber: '',
  buyerName: '',
  startDate: '',
  endDate: '',
  status: 'all' as InvoiceStatus | 'all',
})

// Search state
const isSearching = ref(false)
const searchResults = ref<Invoice[]>([])
const error = ref<string | null>(null)
const hasSearched = ref(false)

// Repository instance
const invoiceRepository = new InvoiceRepository()

/**
 * Format centavos to peso string
 */
function formatPesos(centavos: number): string {
  const pesos = centavos / 100
  return `₱${pesos.toFixed(2)}`
}

/**
 * Check if form has any search criteria
 */
const hasSearchCriteria = computed(() => {
  return (
    searchCriteria.value.invoiceNumber.trim() !== '' ||
    searchCriteria.value.buyerName.trim() !== '' ||
    searchCriteria.value.startDate !== '' ||
    searchCriteria.value.endDate !== ''
  )
})

/**
 * Handle search
 */
function handleSearch() {
  isSearching.value = true
  error.value = null
  searchResults.value = []
  hasSearched.value = true

  try {
    let results: Invoice[] = []

    // Search by invoice number (exact match)
    if (searchCriteria.value.invoiceNumber.trim() !== '') {
      const invoice = invoiceRepository.findByInvoiceNumber(
        searchCriteria.value.invoiceNumber.trim()
      )
      if (invoice) {
        results = [invoice]
      }
    }
    // Search by date range
    else if (searchCriteria.value.startDate && searchCriteria.value.endDate) {
      results = invoiceRepository.findByStoreAndDateRange(
        props.storeId,
        searchCriteria.value.startDate,
        searchCriteria.value.endDate
      )
    }
    // Default: get recent invoices
    else {
      const endDate = new Date().toISOString().split('T')[0]
      const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0]
      results = invoiceRepository.findByStoreAndDateRange(props.storeId, startDate, endDate)
    }

    // Apply filters
    if (searchCriteria.value.buyerName.trim() !== '') {
      const buyerNameLower = searchCriteria.value.buyerName.trim().toLowerCase()
      results = results.filter((invoice) =>
        invoice.buyerName?.toLowerCase().includes(buyerNameLower)
      )
    }

    if (searchCriteria.value.status !== 'all') {
      results = results.filter((invoice) => invoice.status === searchCriteria.value.status)
    }

    // Sort by date descending
    results.sort((a, b) => {
      const dateCompare = b.transactionDate.localeCompare(a.transactionDate)
      if (dateCompare !== 0) return dateCompare
      return b.transactionTime.localeCompare(a.transactionTime)
    })

    searchResults.value = results

    if (results.length === 0) {
      error.value = 'No invoices found matching your search criteria'
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Search failed'
  } finally {
    isSearching.value = false
  }
}

/**
 * Handle invoice selection
 */
function handleSelect(invoice: Invoice) {
  emit('invoice-selected', invoice)
  emit('update:open', false)
  resetForm()
}

/**
 * Reset form
 */
function resetForm() {
  searchCriteria.value = {
    invoiceNumber: '',
    buyerName: '',
    startDate: '',
    endDate: '',
    status: 'all',
  }
  searchResults.value = []
  error.value = null
  hasSearched.value = false
}

/**
 * Handle dialog close
 */
function handleClose() {
  emit('update:open', false)
  resetForm()
}
</script>

<template>
  <Dialog :open="open" @update:open="handleClose">
    <DialogContent class="max-w-3xl max-h-[80vh] flex flex-col">
      <DialogHeader>
        <DialogTitle class="flex items-center space-x-2">
          <Search class="h-5 w-5" />
          <span>Search Invoices</span>
        </DialogTitle>
        <DialogDescription>
          Search for invoices by invoice number, buyer name, date range, or status.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 flex-1 overflow-y-auto">
        <!-- Search Form -->
        <div class="grid grid-cols-2 gap-4">
          <div class="space-y-2">
            <Label for="invoiceNumber">Invoice Number</Label>
            <Input
              id="invoiceNumber"
              v-model="searchCriteria.invoiceNumber"
              placeholder="e.g., VAT-2026-00001"
              @keyup.enter="handleSearch"
            />
          </div>

          <div class="space-y-2">
            <Label for="buyerName">Buyer Name</Label>
            <Input
              id="buyerName"
              v-model="searchCriteria.buyerName"
              placeholder="Search by buyer name"
              @keyup.enter="handleSearch"
            />
          </div>

          <div class="space-y-2">
            <Label for="startDate">Start Date</Label>
            <Input
              id="startDate"
              v-model="searchCriteria.startDate"
              type="date"
            />
          </div>

          <div class="space-y-2">
            <Label for="endDate">End Date</Label>
            <Input
              id="endDate"
              v-model="searchCriteria.endDate"
              type="date"
            />
          </div>

          <div class="space-y-2">
            <Label for="status">Status</Label>
            <Select v-model="searchCriteria.status">
              <SelectTrigger id="status">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="ISSUED">Issued</SelectItem>
                <SelectItem value="VOIDED">Voided</SelectItem>
                <SelectItem value="REFUNDED">Refunded</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <!-- Search Button -->
        <Button @click="handleSearch" :disabled="isSearching" class="w-full">
          <Search class="mr-2 h-4 w-4" />
          {{ isSearching ? 'Searching...' : 'Search Invoices' }}
        </Button>

        <!-- Error Alert -->
        <Alert v-if="error" variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>

        <!-- Search Results -->
        <div v-if="searchResults.length > 0" class="space-y-2">
          <div class="flex items-center justify-between">
            <h4 class="font-semibold text-sm">
              Search Results ({{ searchResults.length }})
            </h4>
          </div>

          <div class="space-y-2 max-h-96 overflow-y-auto border rounded-lg">
            <button
              v-for="invoice in searchResults"
              :key="invoice.id"
              @click="handleSelect(invoice)"
              class="w-full text-left p-4 hover:bg-muted/50 transition-colors border-b last:border-b-0"
            >
              <div class="space-y-2">
                <div class="flex items-start justify-between">
                  <div class="space-y-1">
                    <div class="flex items-center space-x-2">
                      <FileText class="h-4 w-4 text-muted-foreground" />
                      <span class="font-mono font-semibold">{{
                        invoice.invoiceNumber
                      }}</span>
                    </div>
                    <div class="text-sm text-muted-foreground">
                      {{ invoice.transactionDate }} {{ invoice.transactionTime }}
                    </div>
                  </div>
                  <div class="flex flex-col items-end space-y-2">
                    <InvoiceStatusBadge :status="invoice.status" />
                    <span class="font-semibold">{{
                      formatPesos(invoice.totalAmount)
                    }}</span>
                  </div>
                </div>

                <div class="flex items-center justify-between">
                  <InvoiceTypeIndicator
                    :documentType="invoice.documentType"
                    :vatType="invoice.vatType"
                    :showIcon="false"
                  />
                  <div v-if="invoice.buyerName" class="text-sm text-muted-foreground">
                    {{ invoice.buyerName }}
                  </div>
                </div>
              </div>
            </button>
          </div>
        </div>

        <!-- No Results -->
        <div
          v-else-if="hasSearched && searchResults.length === 0 && !error"
          class="text-center py-8 text-muted-foreground"
        >
          <Search class="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>No invoices found</p>
        </div>

        <!-- Initial State -->
        <div v-else-if="!hasSearched" class="text-center py-8 text-muted-foreground">
          <Search class="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>Enter search criteria and click Search</p>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>
