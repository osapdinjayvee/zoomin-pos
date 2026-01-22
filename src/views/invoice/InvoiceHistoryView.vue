<template>
  <div class="container mx-auto py-6 space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">Invoice History</h1>
        <p class="text-muted-foreground">
          View and manage issued invoices
        </p>
      </div>
    </div>

    <!-- Filters -->
    <Card>
      <CardHeader>
        <CardTitle class="text-sm font-medium">Filters</CardTitle>
      </CardHeader>
      <CardContent>
        <div class="grid grid-cols-4 gap-4">
          <div class="space-y-2">
            <Label for="startDate">Start Date</Label>
            <Input id="startDate" v-model="startDate" type="date" />
          </div>

          <div class="space-y-2">
            <Label for="endDate">End Date</Label>
            <Input id="endDate" v-model="endDate" type="date" />
          </div>

          <div class="space-y-2">
            <Label for="status">Status</Label>
            <Select v-model="filterStatus">
              <SelectTrigger id="status">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All</SelectItem>
                <SelectItem value="ISSUED">Issued</SelectItem>
                <SelectItem value="VOIDED">Voided</SelectItem>
                <SelectItem value="REFUNDED">Refunded</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-2">
            <Label for="buyerName">Buyer Name</Label>
            <Input id="buyerName" v-model="filterBuyerName" placeholder="Search buyer..." />
          </div>
        </div>

        <div class="flex justify-end gap-2 mt-4">
          <Button variant="outline" @click="handleClearFilters">Clear</Button>
          <Button @click="handleSearch">
            <Search class="mr-2 h-4 w-4" />
            Search
          </Button>
        </div>
      </CardContent>
    </Card>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex items-center justify-center py-12">
      <Loader2 class="h-8 w-8 animate-spin text-muted-foreground" />
    </div>

    <!-- Error State -->
    <Alert v-else-if="hasError" variant="destructive">
      <AlertCircle class="h-4 w-4" />
      <AlertTitle>Error</AlertTitle>
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <!-- Content -->
    <div v-else>
      <InvoiceHistoryTable
        :invoices="invoices"
        @view="handleViewInvoice"
        @print="handlePrintInvoice"
        @void="handleOpenVoidDialog"
      />
    </div>

    <!-- Invoice Detail Dialog -->
    <Dialog v-model:open="isDetailDialogOpen">
      <DialogContent class="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Invoice Details</DialogTitle>
          <DialogDescription>Complete invoice information</DialogDescription>
        </DialogHeader>

        <div v-if="isLoadingDetail" class="flex items-center justify-center py-12">
          <Loader2 class="h-8 w-8 animate-spin text-muted-foreground" />
        </div>

        <InvoiceDetailCard
          v-else
          :invoice="selectedInvoice"
          @print="handlePrintInvoice"
          @void="handleOpenVoidDialogFromDetail"
        />
      </DialogContent>
    </Dialog>

    <!-- Void Invoice Dialog -->
    <VoidInvoiceDialog
      v-model:open="isVoidDialogOpen"
      :invoice="invoiceToVoid"
      :is-voiding="isVoiding"
      :error="error"
      @submit="handleVoidInvoice"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { AlertCircle, Loader2, Search } from 'lucide-vue-next'
import InvoiceHistoryTable from '@/components/invoice/InvoiceHistoryTable.vue'
import InvoiceDetailCard from '@/components/invoice/InvoiceDetailCard.vue'
import VoidInvoiceDialog from '@/components/invoice/VoidInvoiceDialog.vue'
import { useInvoiceHistory } from '@/composables/useInvoiceHistory'
import type { InvoiceSummary } from '@/domain/models/invoice/Invoice'
import type { VoidReason } from '@/use-cases/invoice/CancelInvoice'

// TODO: Get storeId from application context
const storeId = ref('STORE_ID')

// Composable
const {
  isLoading,
  isVoiding,
  error,
  invoices,
  selectedInvoice,
  hasError,
  loadInvoices,
  loadInvoiceDetail,
  voidInvoice,
  setFilters,
  clearFilters,
} = useInvoiceHistory({ storeId: storeId.value })

// State
const startDate = ref('')
const endDate = ref('')
const filterStatus = ref<string>('')
const filterBuyerName = ref('')
const isDetailDialogOpen = ref(false)
const isVoidDialogOpen = ref(false)
const isLoadingDetail = ref(false)
const invoiceToVoid = ref<any>(null)

// Methods
function getDefaultDateRange() {
  const end = new Date()
  const start = new Date()
  start.setDate(start.getDate() - 30) // Last 30 days by default

  startDate.value = start.toISOString().split('T')[0]
  endDate.value = end.toISOString().split('T')[0]
}

async function handleSearch() {
  if (!startDate.value || !endDate.value) {
    return
  }

  setFilters({
    startDate: startDate.value,
    endDate: endDate.value,
    status: filterStatus.value as any,
    buyerName: filterBuyerName.value,
  })

  await loadInvoices(startDate.value, endDate.value)
}

function handleClearFilters() {
  filterStatus.value = ''
  filterBuyerName.value = ''
  clearFilters()
  getDefaultDateRange()
  handleSearch()
}

async function handleViewInvoice(invoice: InvoiceSummary) {
  isLoadingDetail.value = true
  isDetailDialogOpen.value = true
  await loadInvoiceDetail(invoice.id)
  isLoadingDetail.value = false
}

function handlePrintInvoice(invoice?: InvoiceSummary) {
  // TODO: Implement print functionality
  console.log('Print invoice:', invoice || selectedInvoice.value)
}

function handleOpenVoidDialog(invoice: InvoiceSummary) {
  invoiceToVoid.value = invoice
  isVoidDialogOpen.value = true
}

function handleOpenVoidDialogFromDetail() {
  if (selectedInvoice.value) {
    invoiceToVoid.value = selectedInvoice.value
    isDetailDialogOpen.value = false
    isVoidDialogOpen.value = true
  }
}

async function handleVoidInvoice(data: {
  voidReason: VoidReason
  voidReasonNotes?: string
  supervisorId: string
}) {
  if (!invoiceToVoid.value) return

  // TODO: Get actual user ID from auth context
  const userId = 'USER_ID'

  const success = await voidInvoice(
    invoiceToVoid.value.id,
    data.voidReason,
    data.voidReasonNotes,
    userId,
    data.supervisorId
  )

  if (success) {
    isVoidDialogOpen.value = false
    invoiceToVoid.value = null
  }
}

// Lifecycle
onMounted(() => {
  getDefaultDateRange()
  handleSearch()
})
</script>
