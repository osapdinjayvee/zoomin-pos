<template>
  <div class="flex flex-col h-[90vh]">
    <!-- Page Header -->
    <div class="flex-none border-b bg-background">
      <div class="container mx-auto py-4 px-4">
        <div class="flex items-center gap-3">
          <Button variant="ghost" size="sm" @click="handleBack">
            <ArrowLeft class="h-4 w-4" />
          </Button>
          <div>
            <h1 class="text-3xl font-bold tracking-tight">
              {{ isEditMode ? 'Edit Product' : 'New Product' }}
            </h1>
            <p class="text-muted-foreground mt-1">
              {{ isEditMode ? 'Update product information' : 'Add a new product to your catalog' }}
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- Scrollable Content Area -->
    <div class="flex-1 overflow-y-auto">
      <div class="container mx-auto py-6 px-4">
        <!-- Loading State -->
        <div v-if="isLoading" class="flex justify-center py-12">
          <Spinner class="h-8 w-8" />
        </div>

        <!-- Form -->
        <ProductFormCard
          v-else
          :form-data="formData"
          :is-loading="isLoading"
          :is-saving="isSaving"
          :is-valid="isValid"
          :has-changes="hasChanges"
          :has-warnings="hasWarnings"
          :is-edit-mode="isEditMode"
          :error="error"
          :validation-warnings="validationWarnings"
          :submit-label="isEditMode ? 'Update Product' : 'Create Product'"
          :get-field-error="getFieldError"
          :get-field-warning="getFieldWarning"
          @submit="handleSubmit"
          @cancel="handleCancel"
          @reset="handleReset"
        >
      <template
        #default="{
          formData: data,
          isLoading: loading,
          getFieldError: fieldError,
          getFieldWarning: fieldWarning,
          isEditMode: editMode,
        }"
      >
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-0">
          <!-- Left Column (2/3) - Main Form Fields -->
          <div class="lg:col-span-2 space-y-2 pr-0 lg:pr-6">
            <!-- Basic Fields -->
            <ProductBasicFields
              :form-data="data"
              :is-disabled="loading || isSaving"
              :is-edit-mode="editMode"
              :get-field-error="fieldError"
              :get-field-warning="fieldWarning"
              @generate-sku="autoGenerateSku"
            />

            <!-- Category, Brand, Tax Class -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-2">
              <CategorySelector
                :form-data="data"
                :store-id="storeId"
                :is-disabled="loading || isSaving"
              />

              <BrandSelector
                :form-data="data"
                :store-id="storeId"
                :is-disabled="loading || isSaving"
              />

              <TaxClassSelector
                :form-data="data"
                :store-id="storeId"
                :is-disabled="loading || isSaving"
                :get-field-error="fieldError"
              />
            </div>
          </div>

          <!-- Right Column (1/3) - Barcodes with Separator -->
          <div class="lg:col-span-1 border-t lg:border-t-0 lg:border-l border-border pt-6 lg:pt-0 mt-6 lg:mt-0 pl-0 lg:pl-6">
            <ProductBarcodeManager
              :barcodes="barcodes"
              :is-disabled="loading || isSaving"
              @update:barcodes="barcodes = $event"
            />
          </div>
        </div>
      </template>
    </ProductFormCard>
      </div>
    </div>

    <!-- Sticky Bottom Action Bar -->
    <div v-if="!isLoading" class="flex-none border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div class="container mx-auto py-4 px-4">
        <div class="flex gap-2 justify-end">
          <Button
            type="button"
            variant="outline"
            :disabled="isSaving"
            @click="handleCancel"
          >
            Cancel
          </Button>
          <Button
            v-if="hasChanges"
            type="button"
            variant="outline"
            :disabled="isSaving"
            @click="handleReset"
          >
            Reset
          </Button>
          <Button
            type="submit"
            :disabled="isSaving || !isValid"
            @click="handleSubmit"
          >
            <Spinner v-if="isSaving" class="mr-2 h-4 w-4" />
            <span v-if="isSaving">Saving...</span>
            <span v-else>{{ isEditMode ? 'Update Product' : 'Create Product' }}</span>
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { ArrowLeft } from 'lucide-vue-next'
import ProductFormCard from '@/components/product/ProductFormCard.vue'
import ProductBasicFields from '@/components/product/ProductBasicFields.vue'
import CategorySelector from '@/components/product/CategorySelector.vue'
import BrandSelector from '@/components/product/BrandSelector.vue'
import TaxClassSelector from '@/components/product/TaxClassSelector.vue'
import ProductBarcodeManager, { type BarcodeData } from '@/components/product/ProductBarcodeManager.vue'
import { useProductForm } from '@/composables/useProductForm'

const router = useRouter()
const route = useRoute()

// TODO: Get storeId from authenticated user context
// For now, using a placeholder - will be replaced when auth is implemented
const storeId = 'store_001'

// Get product ID from route params (undefined for new product)
const productId = route.params.id as string | undefined

// Barcodes state
const barcodes = ref<BarcodeData[]>([])

// Use the product form composable
const {
  formData,
  isLoading,
  isSaving,
  error,
  validationErrors,
  validationWarnings,
  isEditMode,
  hasChanges,
  isValid,
  hasWarnings,
  loadProduct,
  save,
  reset,
  getFieldError,
  getFieldWarning,
  autoGenerateSku,
} = useProductForm({
  storeId,
  productId,
})

// Lifecycle
onMounted(async () => {
  if (productId) {
    await loadProduct()
  }
})

// Methods
async function handleSubmit() {
  const result = await save()

  if (result.success && result.product) {
    // Navigate back to products list on success
    router.push('/products')
  }
}

function handleCancel() {
  router.push('/products')
}

function handleBack() {
  router.push('/products')
}

function handleReset() {
  reset()
}
</script>
