<template>
  <div class="container mx-auto py-6 space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">Invoice Series</h1>
        <p class="text-muted-foreground">
          Manage invoice series for sequential numbering and BIR compliance
        </p>
      </div>
      <Button @click="openCreateDialog">
        <Plus class="mr-2 h-4 w-4" />
        New Series
      </Button>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex items-center justify-center py-12">
      <Loader2 class="h-8 w-8 animate-spin text-muted-foreground" />
    </div>

    <!-- Error State -->
    <Alert v-else-if="hasError" variant="destructive">
      <AlertCircle class="h-4 w-4" />
      <AlertTitle>Error</AlertTitle>
      <AlertDescription>
        {{ error }}
        <div v-if="validationErrors.length > 0" class="mt-2">
          <ul class="list-disc pl-4 space-y-1">
            <li v-for="(err, index) in validationErrors" :key="index">{{ err }}</li>
          </ul>
        </div>
      </AlertDescription>
    </Alert>

    <!-- Content -->
    <div v-else>
      <SeriesManagementTable
        :series="allSeries"
        :alerts="seriesAlerts"
        @view="handleViewSeries"
        @edit="handleEditSeries"
        @activate="handleActivateSeries"
        @deactivate="handleDeactivateSeries"
      />
    </div>

    <!-- Create/Edit Dialog -->
    <SeriesFormDialog
      v-model:open="isDialogOpen"
      :series="selectedSeries"
      :store-id="storeId"
      :is-saving="isSaving"
      :validation-errors="validationErrors"
      @submit="handleSubmitSeries"
    />

    <!-- View Details Dialog -->
    <Dialog v-model:open="isViewDialogOpen">
      <DialogContent class="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{{ viewingSeries?.seriesName }}</DialogTitle>
          <DialogDescription>Invoice Series Details</DialogDescription>
        </DialogHeader>

        <div v-if="viewingSeries" class="space-y-6">
          <!-- Basic Info -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <Label class="text-muted-foreground">Series Prefix</Label>
              <div class="text-lg font-mono">{{ viewingSeries.seriesPrefix }}</div>
            </div>
            <div>
              <Label class="text-muted-foreground">Document Type</Label>
              <div class="text-lg">
                <Badge variant="outline">{{ viewingSeries.documentType }}</Badge>
              </div>
            </div>
            <div>
              <Label class="text-muted-foreground">VAT Type</Label>
              <div class="text-lg">
                <Badge :variant="viewingSeries.vatType === 'VAT' ? 'default' : 'secondary'">
                  {{ viewingSeries.vatType }}
                </Badge>
              </div>
            </div>
            <div>
              <Label class="text-muted-foreground">Status</Label>
              <div class="text-lg">
                <Badge :variant="viewingSeries.isActive ? 'default' : 'secondary'">
                  {{ viewingSeries.isActive ? 'Active' : 'Inactive' }}
                </Badge>
              </div>
            </div>
          </div>

          <Separator />

          <!-- Number Range -->
          <div>
            <Label class="text-muted-foreground">Number Range</Label>
            <div class="grid grid-cols-3 gap-4 mt-2">
              <div>
                <div class="text-sm text-muted-foreground">Starting</div>
                <div class="text-xl font-bold">{{ viewingSeries.startingNumber.toLocaleString() }}</div>
              </div>
              <div>
                <div class="text-sm text-muted-foreground">Current</div>
                <div class="text-xl font-bold">{{ viewingSeries.currentNumber.toLocaleString() }}</div>
              </div>
              <div>
                <div class="text-sm text-muted-foreground">Ending</div>
                <div class="text-xl font-bold">{{ viewingSeries.endingNumber.toLocaleString() }}</div>
              </div>
            </div>
          </div>

          <Separator />

          <!-- Usage Stats -->
          <div>
            <Label class="text-muted-foreground">Usage Statistics</Label>
            <div class="grid grid-cols-3 gap-4 mt-2">
              <div>
                <div class="text-sm text-muted-foreground">Issued</div>
                <div class="text-xl font-bold">{{ viewingSeries.totalIssued.toLocaleString() }}</div>
              </div>
              <div>
                <div class="text-sm text-muted-foreground">Voided</div>
                <div class="text-xl font-bold">{{ viewingSeries.totalVoided.toLocaleString() }}</div>
              </div>
              <div>
                <div class="text-sm text-muted-foreground">Remaining</div>
                <div
                  class="text-xl font-bold"
                  :class="viewingSeries.remainingNumbers < 100 ? 'text-destructive' : viewingSeries.remainingNumbers < 500 ? 'text-orange-600' : ''"
                >
                  {{ viewingSeries.remainingNumbers.toLocaleString() }}
                </div>
              </div>
            </div>
            <div class="mt-4">
              <div class="flex items-center justify-between text-sm mb-2">
                <span>Usage: {{ viewingSeries.usagePercentage.toFixed(1) }}%</span>
              </div>
              <div class="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  class="h-full bg-primary transition-all"
                  :style="{ width: `${Math.min(viewingSeries.usagePercentage, 100)}%` }"
                ></div>
              </div>
            </div>
          </div>

          <!-- ATP Info -->
          <div v-if="viewingSeries.atpNumber">
            <Separator />
            <div>
              <Label class="text-muted-foreground">ATP Information</Label>
              <div class="grid grid-cols-2 gap-4 mt-2">
                <div>
                  <div class="text-sm text-muted-foreground">ATP Number</div>
                  <div class="text-lg font-mono">{{ viewingSeries.atpNumber }}</div>
                </div>
                <div v-if="viewingSeries.atpValidFrom && viewingSeries.atpValidUntil">
                  <div class="text-sm text-muted-foreground">Valid Period</div>
                  <div class="text-sm">
                    {{ new Date(viewingSeries.atpValidFrom).toLocaleDateString() }} -
                    {{ new Date(viewingSeries.atpValidUntil).toLocaleDateString() }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="isViewDialogOpen = false">Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { AlertCircle, Loader2, Plus } from 'lucide-vue-next'
import SeriesManagementTable from '@/components/invoice/SeriesManagementTable.vue'
import SeriesFormDialog from '@/components/invoice/SeriesFormDialog.vue'
import { useInvoiceSeries } from '@/composables/useInvoiceSeries'
import type { InvoiceSeriesWithStats } from '@/domain/models/invoice/InvoiceSeries'

// TODO: Get storeId from application context (user store, device settings, etc.)
const storeId = ref('STORE_ID')

// Composable
const {
  isLoading,
  isSaving,
  error,
  validationErrors,
  allSeries,
  hasError,
  loadSeries,
  createSeries,
  updateSeries,
  activateSeries,
  deactivateSeries,
  getSeriesAlerts,
} = useInvoiceSeries({ storeId: storeId.value })

// State
const isDialogOpen = ref(false)
const isViewDialogOpen = ref(false)
const selectedSeries = ref<InvoiceSeriesWithStats | undefined>()
const viewingSeries = ref<InvoiceSeriesWithStats | undefined>()

// Computed
const seriesAlerts = computed(() => getSeriesAlerts())

// Methods
function openCreateDialog() {
  selectedSeries.value = undefined
  isDialogOpen.value = true
}

function handleViewSeries(series: InvoiceSeriesWithStats) {
  viewingSeries.value = series
  isViewDialogOpen.value = true
}

function handleEditSeries(series: InvoiceSeriesWithStats) {
  selectedSeries.value = series
  isDialogOpen.value = true
}

async function handleSubmitSeries(data: any) {
  // TODO: Get actual user ID from auth context
  const userId = 'USER_ID'

  if (selectedSeries.value) {
    // Edit mode - only allow updating certain fields
    const success = await updateSeries(selectedSeries.value.id, {
      seriesName: data.seriesName,
      atpNumber: data.atpNumber,
      atpValidFrom: data.atpValidFrom,
      atpValidUntil: data.atpValidUntil,
      isActive: data.isActive,
    }, userId)

    if (success) {
      isDialogOpen.value = false
    }
  } else {
    // Create mode
    const series = await createSeries({
      storeId: storeId.value,
      seriesName: data.seriesName,
      seriesPrefix: data.seriesPrefix,
      documentType: data.documentType,
      vatType: data.vatType,
      startingNumber: data.startingNumber,
      endingNumber: data.endingNumber,
      atpNumber: data.atpNumber,
      atpValidFrom: data.atpValidFrom,
      atpValidUntil: data.atpValidUntil,
      isActive: data.isActive,
      createdBy: userId,
    })

    if (series) {
      isDialogOpen.value = false
    }
  }
}

async function handleActivateSeries(series: InvoiceSeriesWithStats) {
  // TODO: Get actual user ID from auth context
  const userId = 'USER_ID'
  await activateSeries(series.id, userId)
}

async function handleDeactivateSeries(series: InvoiceSeriesWithStats) {
  // TODO: Get actual user ID from auth context
  const userId = 'USER_ID'
  await deactivateSeries(series.id, userId)
}

// Lifecycle
onMounted(async () => {
  await loadSeries()
})
</script>
