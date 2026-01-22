# Invoice Generation Integration Guide

This guide explains how to integrate BIR-compliant invoice generation into the sales workflow.

## Overview

The invoice generation system is fully implemented and ready for integration. When the sales module is built, follow this pattern to automatically generate invoices at point of sale.

## Integration Pattern

### 1. In Your Sales Finalization Use-Case

```typescript
import { GenerateInvoice } from '@/use-cases/invoice/GenerateInvoice'
import { InvoiceRepository, InvoiceSeriesRepository, FiscalProfileRepository } from '@/infrastructure/repositories'
import { AuditService } from '@/infrastructure/services/AuditService'

export class FinalizeSale {
  private generateInvoiceUseCase: GenerateInvoice

  constructor(
    // ... other dependencies
    private storeId: string,
    private deviceId: string
  ) {
    // Initialize invoice generation
    const invoiceRepo = new InvoiceRepository()
    const seriesRepo = new InvoiceSeriesRepository()
    const fiscalProfileRepo = new FiscalProfileRepository()
    const auditService = new AuditService(storeId, deviceId)

    this.generateInvoiceUseCase = new GenerateInvoice(
      invoiceRepo,
      seriesRepo,
      fiscalProfileRepo,
      auditService
    )
  }

  async execute(sale: Sale): Promise<SaleResult> {
    // 1. Process payment
    const payment = await this.processPayment(sale)

    // 2. Generate invoice automatically
    const invoiceResult = await this.generateInvoiceUseCase.execute({
      storeId: sale.storeId,
      documentType: 'INVOICE', // or 'OFFICIAL_RECEIPT'
      transactionDate: new Date().toISOString().split('T')[0],
      transactionTime: new Date().toISOString().split('T')[1].split('.')[0],
      buyerName: sale.customer?.name,
      buyerTin: sale.customer?.tin,
      buyerAddress: sale.customer?.address,
      lines: sale.items.map((item, index) => ({
        productId: item.productId,
        productSku: item.sku,
        productName: item.name,
        productDescription: item.description,
        quantity: item.quantity,
        unit: item.unit || 'pc',
        unitPrice: item.priceAtSale, // VAT-inclusive price in centavos
        discountAmount: item.discountAmount || 0,
        taxClassId: item.taxClassId,
      })),
      saleId: sale.id,
      createdBy: sale.cashierId,
    })

    if (!invoiceResult.success) {
      // Handle invoice generation failure
      throw new Error(`Invoice generation failed: ${invoiceResult.error}`)
    }

    // 3. Link invoice to sale
    sale.invoiceId = invoiceResult.invoice!.id
    sale.invoiceNumber = invoiceResult.invoice!.invoiceNumber

    // 4. Print invoice
    await this.printInvoice(invoiceResult.invoice!)

    return {
      success: true,
      sale,
      invoice: invoiceResult.invoice,
    }
  }
}
```

### 2. In Vue Components

```typescript
import { useInvoiceGenerator } from '@/composables/useInvoiceGenerator'

export default defineComponent({
  setup() {
    const storeId = useStore().currentStoreId // Get from store context
    const deviceId = useDevice().deviceId // Get from device context

    const { generateInvoice, isGenerating, error } = useInvoiceGenerator({
      storeId,
      deviceId,
    })

    async function finalizeSale(sale: Sale) {
      const invoice = await generateInvoice({
        storeId: sale.storeId,
        documentType: 'INVOICE',
        transactionDate: new Date().toISOString().split('T')[0],
        transactionTime: new Date().toISOString().split('T')[1].split('.')[0],
        lines: sale.items.map((item) => ({
          productId: item.productId,
          productSku: item.sku,
          productName: item.name,
          quantity: item.quantity,
          unit: 'pc',
          unitPrice: item.priceInCentavos,
          discountAmount: 0,
        })),
        saleId: sale.id,
        createdBy: currentUser.id,
      })

      if (invoice) {
        // Success - invoice generated
        console.log('Invoice generated:', invoice.invoiceNumber)
      } else {
        // Error - check error.value for details
        console.error('Invoice generation failed:', error.value)
      }
    }

    return { finalizeSale, isGenerating, error }
  },
})
```

## Key Points

### 1. Invoice Generation is Automatic

- VAT/Non-VAT detection happens automatically based on fiscal profile
- Invoice series selection happens automatically based on document type and VAT type
- Sequential numbering is handled atomically with database locking

### 2. Data Snapshot

All product data is snapshotted at transaction time:
- Product name, SKU, description
- Prices (unit price, discounts)
- Tax rates and classifications

This ensures historical accuracy even if product data changes later.

### 3. Validation

The system validates:
- TIN format (XXX-XXX-XXX-XXX)
- Required BIR fields
- Business name and address
- Transaction date/time format
- Positive amounts

### 4. Immutability

Once issued, invoices **cannot be modified**. Only status changes (void/refund) are allowed via the `InvoiceRepository.updateStatus()` method.

### 5. Audit Trail

Every invoice issuance creates an `INVOICE_ISSUED` audit event with:
- Invoice number
- Document type and VAT type
- Total amount
- Buyer name
- Actor (cashier) ID

## Prerequisites

Before calling invoice generation, ensure:

1. **Fiscal Profile is configured** for the store
   - TIN registered
   - Business name and address
   - VAT registration status
   - PTU/ATP/MIN numbers

2. **Invoice Series is configured**
   - At least one active series for each document type
   - Series has remaining numbers available

3. **Product prices are VAT-inclusive**
   - The system uses tax-inclusive calculation
   - Prices should include 12% VAT for VAT-registered businesses

## Error Handling

```typescript
const result = await generateInvoice(request)

if (!result.success) {
  if (result.validationErrors && result.validationErrors.length > 0) {
    // Validation errors (TIN format, missing fields, etc.)
    console.error('Validation errors:', result.validationErrors)
  } else {
    // Other errors (no fiscal profile, series exhausted, etc.)
    console.error('Error:', result.error)
  }
}
```

## Testing Checklist

When integrating, verify:

- [ ] Invoice generates with correct VAT/Non-VAT type
- [ ] Invoice number is sequential with no gaps
- [ ] All BIR-required fields are present
- [ ] Product data matches sale data
- [ ] VAT breakdown is correct (12% for VAT)
- [ ] Buyer TIN is validated if provided
- [ ] Audit event is created
- [ ] Invoice is immutable after creation
- [ ] Series counter increments atomically

## BIR Compliance Notes

This implementation follows Philippine BIR requirements:

- **RR 16-2005**: CAS/POS Machine requirements
- **RR 18-2012**: Electronic invoicing
- **Tax Code Section 237**: Invoice requirements

Key compliance features:
- Immutable invoices
- Sequential numbering with no gaps
- PTU/ATP/MIN display
- VAT breakdown calculation
- Audit trail with hash chains
