<template>
  <Card v-if="invoice">
    <CardHeader>
      <div class="flex items-center justify-between">
        <div>
          <CardTitle>Invoice {{ invoice.invoiceNumber }}</CardTitle>
          <CardDescription>
            {{ formatDate(invoice.transactionDate) }} at {{ invoice.transactionTime }}
          </CardDescription>
        </div>
        <Badge :variant="getStatusVariant(invoice.status)">
          {{ invoice.status }}
        </Badge>
      </div>
    </CardHeader>

    <CardContent class="space-y-6">
      <!-- Buyer Information -->
      <div v-if="invoice.buyerName">
        <h3 class="text-sm font-semibold mb-3">Buyer Information</h3>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <Label class="text-xs text-muted-foreground">Name</Label>
            <div class="text-sm">{{ invoice.buyerName }}</div>
          </div>
          <div v-if="invoice.buyerTin">
            <Label class="text-xs text-muted-foreground">TIN</Label>
            <div class="text-sm font-mono">{{ invoice.buyerTin }}</div>
          </div>
          <div v-if="invoice.buyerAddress" class="col-span-2">
            <Label class="text-xs text-muted-foreground">Address</Label>
            <div class="text-sm">{{ invoice.buyerAddress }}</div>
          </div>
        </div>
      </div>

      <Separator v-if="invoice.buyerName" />

      <!-- Invoice Lines -->
      <div>
        <h3 class="text-sm font-semibold mb-3">Line Items</h3>
        <div class="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead class="text-right">Qty</TableHead>
                <TableHead class="text-right">Price</TableHead>
                <TableHead class="text-right">Subtotal</TableHead>
                <TableHead class="text-right">Discount</TableHead>
                <TableHead class="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="line in invoice.lines" :key="line.id">
                <TableCell>
                  <div class="font-medium">{{ line.productName }}</div>
                  <div class="text-xs text-muted-foreground">{{ line.productSku }}</div>
                  <div v-if="line.productDescription" class="text-xs text-muted-foreground mt-1">
                    {{ line.productDescription }}
                  </div>
                </TableCell>
                <TableCell class="text-right">
                  {{ line.quantity }} {{ line.unit }}
                </TableCell>
                <TableCell class="text-right">
                  {{ formatAmount(line.unitPrice) }}
                </TableCell>
                <TableCell class="text-right">
                  {{ formatAmount(line.lineSubtotal) }}
                </TableCell>
                <TableCell class="text-right">
                  {{ formatAmount(line.discountAmount) }}
                </TableCell>
                <TableCell class="text-right font-medium">
                  {{ formatAmount(line.lineTotal) }}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </div>

      <Separator />

      <!-- Totals -->
      <div>
        <h3 class="text-sm font-semibold mb-3">Totals</h3>
        <div class="space-y-2">
          <div class="flex items-center justify-between text-sm">
            <span class="text-muted-foreground">Subtotal ({{ invoice.vatType }}):</span>
            <span>{{ formatAmount(invoice.subtotalAmount) }}</span>
          </div>
          <div v-if="invoice.vatType === 'VAT'" class="flex items-center justify-between text-sm">
            <span class="text-muted-foreground">VAT ({{ (invoice.vatRate * 100).toFixed(0) }}%):</span>
            <span>{{ formatAmount(invoice.vatAmount) }}</span>
          </div>
          <div v-if="invoice.vatExemptAmount > 0" class="flex items-center justify-between text-sm">
            <span class="text-muted-foreground">VAT-Exempt:</span>
            <span>{{ formatAmount(invoice.vatExemptAmount) }}</span>
          </div>
          <div v-if="invoice.zeroRatedAmount > 0" class="flex items-center justify-between text-sm">
            <span class="text-muted-foreground">Zero-Rated:</span>
            <span>{{ formatAmount(invoice.zeroRatedAmount) }}</span>
          </div>
          <Separator />
          <div class="flex items-center justify-between text-lg font-bold">
            <span>Total:</span>
            <span>{{ formatAmount(invoice.totalAmount) }}</span>
          </div>
        </div>
      </div>

      <!-- Void Information -->
      <div v-if="invoice.status === 'VOIDED' && invoice.voidedAt">
        <Separator />
        <Alert variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertTitle>Invoice Voided</AlertTitle>
          <AlertDescription>
            <div class="space-y-1">
              <div>Voided on: {{ formatDateTime(invoice.voidedAt) }}</div>
              <div v-if="invoice.voidedBy">Voided by: {{ invoice.voidedBy }}</div>
              <div v-if="invoice.voidReason">Reason: {{ invoice.voidReason }}</div>
            </div>
          </AlertDescription>
        </Alert>
      </div>

      <!-- BIR Information -->
      <div>
        <Separator />
        <h3 class="text-sm font-semibold mb-3">BIR Information</h3>
        <div class="grid grid-cols-2 gap-4 text-xs">
          <div>
            <Label class="text-xs text-muted-foreground">Business Name</Label>
            <div class="text-sm">{{ invoice.sellerBusinessName }}</div>
          </div>
          <div>
            <Label class="text-xs text-muted-foreground">TIN</Label>
            <div class="text-sm font-mono">{{ invoice.sellerTin }}</div>
          </div>
          <div v-if="invoice.ptuNumber">
            <Label class="text-xs text-muted-foreground">PTU Number</Label>
            <div class="text-sm font-mono">{{ invoice.ptuNumber }}</div>
          </div>
          <div v-if="invoice.min">
            <Label class="text-xs text-muted-foreground">MIN</Label>
            <div class="text-sm font-mono">{{ invoice.min }}</div>
          </div>
        </div>
      </div>
    </CardContent>

    <CardFooter class="flex justify-between">
      <Button variant="outline" size="sm" @click="$emit('print')">
        <Printer class="mr-2 h-4 w-4" />
        Print
      </Button>
      <Button
        v-if="invoice.status === 'ISSUED'"
        variant="destructive"
        size="sm"
        @click="$emit('void')"
      >
        <Ban class="mr-2 h-4 w-4" />
        Void Invoice
      </Button>
    </CardFooter>
  </Card>
</template>

<script setup lang="ts">
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { AlertCircle, Printer, Ban } from 'lucide-vue-next'
import type { InvoiceWithLines, InvoiceStatus } from '@/domain/models/invoice/Invoice'

interface Props {
  invoice: InvoiceWithLines | null
}

defineProps<Props>()

defineEmits<{
  print: []
  void: []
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
    month: 'long',
    day: 'numeric',
  })
}

function formatDateTime(dateTimeString: string): string {
  const date = new Date(dateTimeString)
  return date.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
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
