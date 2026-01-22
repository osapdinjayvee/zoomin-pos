<!--
  VariantsManagementCard

  Complete variant management UI for product edit page.
  Displays variant list and handles create/edit/delete operations.
-->
<template>
  <div class="space-y-4">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h3 class="text-sm font-medium">Product Variants</h3>
        <p class="text-xs text-muted-foreground">
          Manage size, color, packaging variations ({{ variantCount }})
        </p>
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        :disabled="isDisabled || isSaving"
        @click="showFormDialog = true"
      >
        <Plus class="h-4 w-4 mr-2" />
        Add Variant
      </Button>
    </div>

    <!-- Error Alert -->
    <Alert v-if="error" variant="destructive" class="mb-4">
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <!-- Variants List -->
    <VariantListTable
      :variants="variants"
      @edit="openEditDialog"
      @delete="confirmDelete"
      @toggle-active="handleToggleActive"
    />

    <!-- Form Dialog -->
    <VariantFormDialog
      v-model:open="showFormDialog"
      :variant="selectedVariant"
      :base-sku="baseSku"
      :base-price="basePrice"
      :base-cost="baseCost"
      :is-saving="isSaving"
      :error="formError"
      @submit="handleFormSubmit"
    />

    <!-- Delete Confirmation Dialog -->
    <Dialog v-model:open="showDeleteDialog">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Variant</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete this variant?
          </DialogDescription>
        </DialogHeader>

        <div class="py-4">
          <div class="p-3 bg-muted rounded-lg">
            <div class="font-semibold">{{ variantToDelete?.name }}</div>
            <code class="text-xs text-muted-foreground">{{ variantToDelete?.sku }}</code>
            <div class="flex flex-wrap gap-1 mt-2">
              <Badge
                v-for="(value, key) in variantToDelete?.attributes"
                :key="key"
                variant="secondary"
                class="text-xs"
              >
                {{ key }}: {{ value }}
              </Badge>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="showDeleteDialog = false" :disabled="isSaving">
            Cancel
          </Button>
          <Button
            variant="destructive"
            :disabled="isSaving"
            @click="handleDelete"
          >
            <Spinner v-if="isSaving" class="mr-2 h-4 w-4" />
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Plus } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import VariantListTable from './VariantListTable.vue'
import VariantFormDialog from './VariantFormDialog.vue'
import { useProductVariants } from '@/composables/useProductVariants'
import type { ProductVariantWithProduct } from '@/domain/models'

interface VariantsManagementCardProps {
  productId: string
  storeId: string
  baseSku: string
  basePrice: number  // in centavos
  baseCost: number   // in centavos
  isDisabled?: boolean
}

const props = withDefaults(defineProps<VariantsManagementCardProps>(), {
  isDisabled: false,
})

const {
  variants,
  isSaving,
  error,
  variantCount,
  createVariant,
  updateVariant,
  deleteVariant,
  toggleActive,
} = useProductVariants({
  productId: props.productId,
  storeId: props.storeId,
})

const showFormDialog = ref(false)
const showDeleteDialog = ref(false)
const selectedVariant = ref<ProductVariantWithProduct | null>(null)
const variantToDelete = ref<ProductVariantWithProduct | null>(null)
const formError = ref<string | null>(null)

function openEditDialog(variant: ProductVariantWithProduct) {
  selectedVariant.value = variant
  formError.value = null
  showFormDialog.value = true
}

function confirmDelete(variant: ProductVariantWithProduct) {
  variantToDelete.value = variant
  showDeleteDialog.value = true
}

async function handleFormSubmit(data: {
  name: string
  attributes: Record<string, string>
  sku?: string
  price?: number | null
  cost?: number | null
  barcode?: string
  trackInventory?: boolean
}) {
  formError.value = null

  if (selectedVariant.value) {
    // Edit mode
    const result = await updateVariant(selectedVariant.value.id, data)
    if (result.success) {
      showFormDialog.value = false
      selectedVariant.value = null
    }
  } else {
    // Create mode
    const result = await createVariant(data)
    if (result.success) {
      showFormDialog.value = false
    }
  }
}

async function handleDelete() {
  if (!variantToDelete.value) return

  const result = await deleteVariant(variantToDelete.value.id, 'User deleted via UI')
  if (result.success) {
    showDeleteDialog.value = false
    variantToDelete.value = null
  }
}

async function handleToggleActive(variantId: string) {
  await toggleActive(variantId)
}
</script>
