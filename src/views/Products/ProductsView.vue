<template>
  <div class="container mx-auto py-6 px-4 space-y-2 h-[90vh]">
    <!-- Page Header -->
    <div class="flex flex-col gap-2">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-3xl font-bold tracking-tight">Products</h1>
          <p class="text-muted-foreground mt-1">
            Manage your product catalog
          </p>
        </div>
      </div>
    </div>

    <!-- Products Table -->
    <ProductListTable
      :products="productsWithRelations"
      :store-id="storeId"
      :is-loading="isLoading"
      @create="handleCreate"
      @edit="handleEdit"
      @delete="handleDelete"
      @toggle-active="handleToggleActive"
    />

    <!-- Delete Confirmation Dialog -->
    <Dialog v-model:open="showDeleteDialog">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Product</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete this product? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" @click="showDeleteDialog = false">
            Cancel
          </Button>
          <Button
            variant="destructive"
            :disabled="isDeleting"
            @click="confirmDelete"
          >
            <Spinner v-if="isDeleting" class="mr-2 h-4 w-4" />
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- Error Alert -->
    <Alert v-if="error" variant="destructive" class="mt-4">
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
import ProductListTable from '@/components/product/ProductListTable.vue'
import { ProductRepository } from '@/infrastructure/repositories'
import type { ProductWithRelations } from '@/domain/models'

const router = useRouter()
const productRepository = new ProductRepository()

// State
const products = ref<ProductWithRelations[]>([])
const isLoading = ref(false)
const error = ref<string | null>(null)
const showDeleteDialog = ref(false)
const productToDelete = ref<string | null>(null)
const isDeleting = ref(false)

// TODO: Get storeId from authenticated user context
// For now, using a placeholder - will be replaced when auth is implemented
const storeId = 'store_001'

// Computed
const productsWithRelations = computed(() => products.value)

// Lifecycle
onMounted(() => {
  loadProducts()
})

// Methods
async function loadProducts() {
  isLoading.value = true
  error.value = null

  try {
    // Load all products for the store
    const allProducts = productRepository.findByStoreId(storeId, false)

    // Load with relations
    products.value = allProducts
      .map((p) => productRepository.findByIdWithRelations(p.id))
      .filter((p): p is ProductWithRelations => p !== null)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to load products'
    console.error('Load products error:', err)
  } finally {
    isLoading.value = false
  }
}

function handleCreate() {
  router.push('/products/new')
}

function handleEdit(productId: string) {
  router.push(`/products/${productId}`)
}

function handleDelete(productId: string) {
  productToDelete.value = productId
  showDeleteDialog.value = true
}

async function confirmDelete() {
  if (!productToDelete.value) return

  isDeleting.value = true
  error.value = null

  try {
    await productRepository.delete(productToDelete.value)

    // Reload products
    await loadProducts()

    showDeleteDialog.value = false
    productToDelete.value = null
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to delete product'
    console.error('Delete product error:', err)
  } finally {
    isDeleting.value = false
  }
}

async function handleToggleActive(productId: string) {
  error.value = null

  try {
    const product = products.value.find((p) => p.id === productId)
    if (!product) return

    if (product.isActive) {
      await productRepository.deactivate(productId)
    } else {
      await productRepository.reactivate(productId)
    }

    // Reload products
    await loadProducts()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to toggle product status'
    console.error('Toggle active error:', err)
  }
}
</script>
