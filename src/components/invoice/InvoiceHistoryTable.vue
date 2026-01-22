<template>
  <div class="space-y-4">
    <!-- Table -->
    <div class="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Invoice Number</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Document Type</TableHead>
            <TableHead>VAT Type</TableHead>
            <TableHead>Buyer</TableHead>
            <TableHead class="text-right">Total</TableHead>
            <TableHead>Status</TableHead>
            <TableHead class="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-if="invoices.length === 0">
            <TableCell colspan="8" class="text-center text-muted-foreground py-8">
              No invoices found
            </TableCell>
          </TableRow>
          <TableRow v-for="invoice in invoices" :key="invoice.id" class="hover:bg-muted/50">
            <TableCell class="font-mono font-medium">{{ invoice.invoiceNumber }}</TableCell>
            <TableCell>{{ formatDate(invoice.transactionDate) }}</TableCell>
            <TableCell>
              <Badge variant="outline">{{ invoice.documentType }}</Badge>
            </TableCell>
            <TableCell>
              <Badge :variant="invoice.vatType === 'VAT' ? 'default' : 'secondary'">
                {{ invoice.vatType }}
              </Badge>
            </TableCell>
            <TableCell>{{ invoice.buyerName || '-' }}</TableCell>
            <TableCell class="text-right">{{ formatAmount(invoice.totalAmount) }}</TableCell>
            <TableCell>
              <Badge :variant="getStatusVariant(invoice.status)">
                {{ invoice.status }}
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
                  <DropdownMenuItem @click="$emit('view', invoice)">
                    <Eye class="h-4 w-4 mr-2" />
                    View Details
                  </DropdownMenuItem>
                  <DropdownMenuItem @click="$emit('print', invoice)">
                    <Printer class="h-4 w-4 mr-2" />
                    Print
                  </DropdownMenuItem>
                  <DropdownMenuSeparator v-if="invoice.status === 'ISSUED'" />
                  <DropdownMenuItem
                    v-if="invoice.status === 'ISSUED'"
                    @click="$emit('void', invoice)"
                    class="text-destructive focus:text-destructive"
                  >
                    <Ban class="h-4 w-4 mr-2" />
                    Void Invoice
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
import { MoreVertical, Eye, Printer, Ban } from 'lucide-vue-next'
import type { InvoiceSummary, InvoiceStatus } from '@/domain/models/invoice/Invoice'

interface Props {
  invoices: InvoiceSummary[]
}

defineProps<Props>()

defineEmits<{
  view: [invoice: InvoiceSummary]
  print: [invoice: InvoiceSummary]
  void: [invoice: InvoiceSummary]
}>()

function formatAmount(centavos: number): string {
  const pesos = centavos / 100
  return `₱${pesos.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function getStatusVariant(status: InvoiceStatus): 'default' | 'destructive' | 'secondary' {
  switch (status) {
    case 'ISSUED':
      return 'default'
    case 'VOIDED':
      return 'destructive'
    case 'REFUNDED':
      return 'secondary'
    default:
      return 'secondary'
  }
}
</script>
