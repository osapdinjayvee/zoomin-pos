<template>
  <div class="space-y-4">
    <!-- Filter Tabs -->
    <div class="border-b border-border">
      <div class="flex items-center gap-4">
        <button
          v-for="tab in tabs"
          :key="tab.value"
          class="px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap border-b-2"
          :class="
            activeTab === tab.value
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
          "
          @click="activeTab = tab.value"
        >
          {{ tab.label }}
          <span
            v-if="tab.count !== undefined"
            class="ml-2 rounded-full px-2 py-0.5 text-xs"
            :class="
              activeTab === tab.value
                ? 'bg-primary/10 text-primary'
                : 'bg-muted text-muted-foreground'
            "
          >
            {{ tab.count }}
          </span>
        </button>
      </div>
    </div>

    <!-- Alerts for series nearing end -->
    <div v-if="alerts.length > 0" class="space-y-2">
      <Alert
        v-for="alert in alerts"
        :key="alert.seriesId"
        :variant="alert.severity === 'error' ? 'destructive' : 'default'"
      >
        <AlertCircle class="h-4 w-4" />
        <AlertTitle>{{ alert.seriesName }}</AlertTitle>
        <AlertDescription>{{ alert.message }}</AlertDescription>
      </Alert>
    </div>

    <!-- Table -->
    <div class="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Series Name</TableHead>
            <TableHead>Prefix</TableHead>
            <TableHead>Document Type</TableHead>
            <TableHead>VAT Type</TableHead>
            <TableHead class="text-right">Range</TableHead>
            <TableHead class="text-right">Usage</TableHead>
            <TableHead class="text-right">Remaining</TableHead>
            <TableHead>Status</TableHead>
            <TableHead class="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-if="filteredSeries.length === 0">
            <TableCell colspan="9" class="text-center text-muted-foreground py-8">
              No invoice series found
            </TableCell>
          </TableRow>
          <TableRow v-for="series in filteredSeries" :key="series.id" class="hover:bg-muted/50">
            <TableCell class="font-medium">{{ series.seriesName }}</TableCell>
            <TableCell>
              <code class="text-sm">{{ series.seriesPrefix }}</code>
            </TableCell>
            <TableCell>
              <Badge variant="outline">{{ series.documentType }}</Badge>
            </TableCell>
            <TableCell>
              <Badge :variant="series.vatType === 'VAT' ? 'default' : 'secondary'">
                {{ series.vatType }}
              </Badge>
            </TableCell>
            <TableCell class="text-right">
              <div class="text-sm">
                <div>{{ series.startingNumber.toLocaleString() }} - {{ series.endingNumber.toLocaleString() }}</div>
                <div class="text-xs text-muted-foreground">
                  {{ (series.endingNumber - series.startingNumber + 1).toLocaleString() }} total
                </div>
              </div>
            </TableCell>
            <TableCell class="text-right">
              <div class="text-sm">
                <div>{{ series.totalIssued.toLocaleString() }}</div>
                <div class="text-xs text-muted-foreground">
                  {{ series.usagePercentage.toFixed(1) }}%
                </div>
              </div>
            </TableCell>
            <TableCell class="text-right">
              <div
                class="text-sm"
                :class="series.remainingNumbers < 100 ? 'text-destructive font-semibold' : series.remainingNumbers < 500 ? 'text-orange-600' : ''"
              >
                {{ series.remainingNumbers.toLocaleString() }}
              </div>
            </TableCell>
            <TableCell>
              <Badge :variant="series.isActive ? 'default' : 'secondary'">
                {{ series.isActive ? 'Active' : 'Inactive' }}
              </Badge>
            </TableCell>
            <TableCell class="text-right">
              <DropdownMenu>
                <DropdownMenuTrigger as-child>
                  <Button variant="ghost" size="sm">
                    <MoreVertical class="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem @click="$emit('view', series)">
                    <Eye class="h-4 w-4 mr-2" />
                    View Details
                  </DropdownMenuItem>
                  <DropdownMenuItem @click="$emit('edit', series)">
                    <Edit class="h-4 w-4 mr-2" />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    v-if="series.isActive"
                    @click="$emit('deactivate', series)"
                  >
                    <Ban class="h-4 w-4 mr-2" />
                    Deactivate
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    v-else
                    @click="$emit('activate', series)"
                  >
                    <CheckCircle class="h-4 w-4 mr-2" />
                    Activate
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { AlertCircle, MoreVertical, Eye, Edit, Ban, CheckCircle } from 'lucide-vue-next'
import type { InvoiceSeriesWithStats } from '@/domain/models/invoice/InvoiceSeries'

interface Props {
  series: InvoiceSeriesWithStats[]
  alerts: Array<{
    seriesId: string
    seriesName: string
    alertType: 'low_numbers' | 'atp_expiring' | 'atp_expired'
    message: string
    severity: 'warning' | 'error'
  }>
}

const props = defineProps<Props>()

defineEmits<{
  view: [series: InvoiceSeriesWithStats]
  edit: [series: InvoiceSeriesWithStats]
  activate: [series: InvoiceSeriesWithStats]
  deactivate: [series: InvoiceSeriesWithStats]
}>()

// State
const activeTab = ref<'all' | 'active' | 'inactive'>('active')

// Computed
const activeSeries = computed(() => props.series.filter((s) => s.isActive))
const inactiveSeries = computed(() => props.series.filter((s) => !s.isActive))

const tabs = computed(() => [
  { label: 'Active', value: 'active', count: activeSeries.value.length },
  { label: 'All', value: 'all', count: props.series.length },
  { label: 'Inactive', value: 'inactive', count: inactiveSeries.value.length },
])

const filteredSeries = computed(() => {
  if (activeTab.value === 'active') return activeSeries.value
  if (activeTab.value === 'inactive') return inactiveSeries.value
  return props.series
})
</script>
