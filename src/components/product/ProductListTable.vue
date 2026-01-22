<template>
  <div class="space-y-4">
    <!-- Filter Tabs -->
    <div class="border-b border-border">
      <div class="flex items-center gap-4 overflow-x-auto">
        <button
          v-for="tab in filterTabs"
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

    <!-- Toolbar with Search and Filters -->
    <div class="flex flex-col gap-4">
      <div class="flex flex-col sm:flex-row gap-2">
        <div class="flex-1">
          <Input
            :model-value="searchQuery"
            type="text"
            placeholder="Search products by SKU or name..."
            class="w-full"
            @update:model-value="onSearchChange"
          >
            <template #prefix>
              <Search class="h-4 w-4 text-muted-foreground" />
            </template>
          </Input>
        </div>
        <div class="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button variant="outline" size="sm">
                <Filter class="h-4 w-4 mr-2" />
                Filters
                <span v-if="activeFiltersCount > 0" class="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                  {{ activeFiltersCount }}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" class="w-96 max-h-[600px] overflow-y-auto p-4 space-y-4">
              <!-- Categories Filter (T069) -->
              <MultiSelectCombobox
                v-model="selectedCategories"
                :items="categoriesWithPath"
                label="Categories"
                placeholder="Select categories..."
                value-key="id"
                label-key="path"
                empty-message="No categories found."
              />

              <DropdownMenuSeparator />

              <!-- Brands Filter -->
              <MultiSelectCombobox
                v-model="selectedBrands"
                :items="brands"
                label="Brands"
                placeholder="Select brands..."
                value-key="id"
                label-key="name"
                empty-message="No brands found."
              />

              <DropdownMenuSeparator />

              <!-- Tax Classes Filter -->
              <MultiSelectCombobox
                v-model="selectedTaxClasses"
                :items="taxClasses"
                label="Tax Classes"
                placeholder="Select tax classes..."
                value-key="id"
                label-key="displayName"
                empty-message="No tax classes found."
              />

              <DropdownMenuSeparator />

              <!-- Units Filter -->
              <MultiSelectCombobox
                v-model="selectedUnits"
                :items="unitsAsObjects"
                label="Units"
                placeholder="Select units..."
                value-key="value"
                label-key="label"
                empty-message="No units found."
              />

              <DropdownMenuSeparator />

              <!-- Price Range Filter -->
              <div class="space-y-2">
                <label class="text-sm font-medium">Price Range</label>
                <div class="grid grid-cols-2 gap-2">
                  <Input
                    v-model.number="priceMin"
                    type="number"
                    placeholder="Min"
                    class="h-9"
                  />
                  <Input
                    v-model.number="priceMax"
                    type="number"
                    placeholder="Max"
                    class="h-9"
                  />
                </div>
              </div>

              <DropdownMenuSeparator />

              <!-- Margin Range Filter -->
              <div class="space-y-2">
                <label class="text-sm font-medium">Profit Margin (%)</label>
                <div class="grid grid-cols-2 gap-2">
                  <Input
                    v-model.number="marginMin"
                    type="number"
                    placeholder="Min %"
                    class="h-9"
                  />
                  <Input
                    v-model.number="marginMax"
                    type="number"
                    placeholder="Max %"
                    class="h-9"
                  />
                </div>
              </div>

              <DropdownMenuSeparator />

              <!-- Clear Filters -->
              <div>
                <Button
                  variant="outline"
                  size="sm"
                  class="w-full"
                  @click="clearFilters"
                >
                  Clear All Filters
                </Button>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button size="sm" @click="$emit('create')">
            <Plus class="h-4 w-4 mr-2" />
            New Product
          </Button>
        </div>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex justify-center py-12">
      <Spinner class="h-8 w-8" />
    </div>

    <!-- Empty State -->
    <Empty v-else-if="filteredProducts.length === 0">
      <EmptyMedia>
        <Package class="h-12 w-12 text-muted-foreground" />
      </EmptyMedia>
      <EmptyHeader>
        <EmptyTitle>No products found</EmptyTitle>
        <EmptyDescription>
          {{ searchQuery ? 'Try adjusting your search' : 'Create your first product to get started' }}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent v-if="!searchQuery">
        <Button @click="$emit('create')">
          <Plus class="h-4 w-4 mr-2" />
          Create Product
        </Button>
      </EmptyContent>
    </Empty>

    <!-- Data Table -->
    <template v-else>
      <DataTable :columns="columns" :data="filteredProducts">
        <template #pagination="{ table }">
          <DataTablePagination :table="table" :page-size-options="[10, 20, 30, 50]" />
        </template>
      </DataTable>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, h, onMounted } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { Search, Filter } from 'lucide-vue-next'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import MultiSelectCombobox from '@/components/ui/MultiSelectCombobox.vue'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Spinner } from '@/components/ui/spinner'
import { DataTable, DataTablePagination } from '@/components/ui/data-table'
import {
  Plus,
  Package,
  MoreVertical,
  Pencil,
  Trash2,
  ArchiveX,
  ArchiveRestore,
} from 'lucide-vue-next'
import type { ProductWithRelations, Category, Brand, TaxClass } from '@/domain/models'
import { CategoryRepository, BrandRepository, TaxClassRepository, ProductRepository } from '@/infrastructure/repositories'

interface ProductListTableProps {
  products: ProductWithRelations[]
  storeId: string
  isLoading?: boolean
}

const props = withDefaults(defineProps<ProductListTableProps>(), {
  isLoading: false,
})

const emit = defineEmits<{
  create: []
  edit: [productId: string]
  delete: [productId: string]
  toggleActive: [productId: string]
}>()

// Search and basic filters
const searchQuery = ref('')
const activeTab = ref<'all' | 'active' | 'inactive' | 'low-margin'>('all')

// Advanced filters - multi-select arrays
const selectedCategories = ref<string[]>([])
const selectedBrands = ref<string[]>([])
const selectedTaxClasses = ref<string[]>([])
const selectedUnits = ref<string[]>([])
const priceMin = ref<number | null>(null)
const priceMax = ref<number | null>(null)
const marginMin = ref<number | null>(null)
const marginMax = ref<number | null>(null)

// Repositories and data
const categoryRepository = new CategoryRepository()
const brandRepository = new BrandRepository()
const taxClassRepository = new TaxClassRepository()
const productRepository = new ProductRepository()

const categories = ref<Category[]>([])
const categoriesWithPath = ref<Array<{ id: string; name: string; path: string }>>([])
const brands = ref<Brand[]>([])
const taxClasses = ref<TaxClass[]>([])

// Computed: Extract unique units from products
const units = computed(() => {
  const uniqueUnits = new Set<string>()
  props.products.forEach(p => {
    if (p.unit) {
      uniqueUnits.add(p.unit)
    }
  })
  return Array.from(uniqueUnits).sort()
})

// Convert units to objects for MultiSelectCombobox
const unitsAsObjects = computed(() => {
  return units.value.map(unit => ({
    value: unit,
    label: unit,
  }))
})

onMounted(() => {
  loadFilterData()
})

function loadFilterData() {
  try {
    categories.value = categoryRepository.findByStoreId(props.storeId)
    brands.value = brandRepository.findByStoreId(props.storeId)
    taxClasses.value = taxClassRepository.findByStoreId(props.storeId)

    // Build category paths for better display (T065)
    categoriesWithPath.value = categories.value.map((category) => {
      const path = buildCategoryPath(category.id, categories.value)
      return {
        id: category.id,
        name: category.name,
        path: path.join(' > '),
      }
    })
  } catch (error) {
    console.error('Failed to load filter data:', error)
    categories.value = []
    categoriesWithPath.value = []
    brands.value = []
    taxClasses.value = []
  }
}

function buildCategoryPath(categoryId: string, allCategories: Category[]): string[] {
  const path: string[] = []
  let currentId: string | undefined = categoryId

  while (currentId) {
    const category = allCategories.find((c) => c.id === currentId)
    if (!category) break

    path.unshift(category.name)
    currentId = category.parentId
  }

  return path
}

// Calculate counts for tabs
const allCount = computed(() => props.products.length)
const activeCount = computed(() => props.products.filter(p => p.isActive).length)
const inactiveCount = computed(() => props.products.filter(p => !p.isActive).length)
const lowMarginCount = computed(() =>
  props.products.filter(p => {
    const margin = calculateProfitMargin(p.price, p.cost)
    return margin > 0 && margin < 15
  }).length
)

// Filter tabs
const filterTabs = computed(() => [
  { label: 'All Products', value: 'all' as const, count: allCount.value },
  { label: 'Active', value: 'active' as const, count: activeCount.value },
  { label: 'Inactive', value: 'inactive' as const, count: inactiveCount.value },
  { label: 'Low Margin', value: 'low-margin' as const, count: lowMarginCount.value },
])

// Count active filters
const activeFiltersCount = computed(() => {
  let count = 0
  if (selectedCategories.value.length > 0) count++
  if (selectedBrands.value.length > 0) count++
  if (selectedTaxClasses.value.length > 0) count++
  if (selectedUnits.value.length > 0) count++
  if (priceMin.value !== null || priceMax.value !== null) count++
  if (marginMin.value !== null || marginMax.value !== null) count++
  return count
})

// Filtered products
const filteredProducts = computed(() => {
  let filtered = props.products

  // Filter by active tab
  if (activeTab.value === 'active') {
    filtered = filtered.filter((p) => p.isActive)
  } else if (activeTab.value === 'inactive') {
    filtered = filtered.filter((p) => !p.isActive)
  } else if (activeTab.value === 'low-margin') {
    filtered = filtered.filter((p) => {
      const margin = calculateProfitMargin(p.price, p.cost)
      return margin > 0 && margin < 15
    })
  }

  // Filter by search query
  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(
      (p) =>
        p.sku.toLowerCase().includes(query) ||
        p.name.toLowerCase().includes(query)
    )
  }

  // Filter by selected categories
  if (selectedCategories.value.length > 0) {
    filtered = filtered.filter((p) =>
      p.categoryId && selectedCategories.value.includes(p.categoryId)
    )
  }

  // Filter by selected brands
  if (selectedBrands.value.length > 0) {
    filtered = filtered.filter((p) =>
      p.brandId && selectedBrands.value.includes(p.brandId)
    )
  }

  // Filter by selected tax classes
  if (selectedTaxClasses.value.length > 0) {
    filtered = filtered.filter((p) =>
      p.taxClassId && selectedTaxClasses.value.includes(p.taxClassId)
    )
  }

  // Filter by selected units
  if (selectedUnits.value.length > 0) {
    filtered = filtered.filter((p) =>
      p.unit && selectedUnits.value.includes(p.unit)
    )
  }

  // Filter by price range
  if (priceMin.value !== null) {
    const minCentavos = priceMin.value * 100
    filtered = filtered.filter((p) => p.price >= minCentavos)
  }
  if (priceMax.value !== null) {
    const maxCentavos = priceMax.value * 100
    filtered = filtered.filter((p) => p.price <= maxCentavos)
  }

  // Filter by margin range
  if (marginMin.value !== null || marginMax.value !== null) {
    filtered = filtered.filter((p) => {
      const margin = calculateProfitMargin(p.price, p.cost)
      if (marginMin.value !== null && margin < marginMin.value) return false
      if (marginMax.value !== null && margin > marginMax.value) return false
      return true
    })
  }

  return filtered
})

function onSearchChange(value: string) {
  searchQuery.value = value
}

function clearFilters() {
  selectedCategories.value = []
  selectedBrands.value = []
  selectedTaxClasses.value = []
  selectedUnits.value = []
  priceMin.value = null
  priceMax.value = null
  marginMin.value = null
  marginMax.value = null
}

function formatPrice(centavos: number): string {
  return `₱${(centavos / 100).toFixed(2)}`
}

// Calculate profit margin for a product
function calculateProfitMargin(price: number, cost: number): number {
  if (price > 0 && cost > 0) {
    return ((price - cost) / price) * 100
  }
  return 0
}

// Define columns for TanStack Table
const columns: ColumnDef<ProductWithRelations>[] = [
  {
    accessorKey: 'sku',
    header: 'SKU',
    cell: ({ row }) => h('div', { class: 'font-mono text-sm' }, row.getValue('sku')),
  },
  {
    accessorKey: 'name',
    header: 'Name',
    cell: ({ row }) => h('div', { class: 'font-medium' }, row.getValue('name')),
  },
  {
    accessorKey: 'categoryName',
    header: 'Category',
    cell: ({ row }) =>
      h('div', { class: 'text-sm text-muted-foreground' }, row.getValue('categoryName') || '-'),
  },
  {
    accessorKey: 'cost',
    header: () => h('div', { class: 'text-right' }, 'Cost'),
    cell: ({ row }) =>
      h(
        'div',
        { class: 'text-right text-sm text-muted-foreground' },
        formatPrice(row.getValue('cost'))
      ),
  },
  {
    accessorKey: 'price',
    header: () => h('div', { class: 'text-right' }, 'Price'),
    cell: ({ row }) =>
      h('div', { class: 'text-right font-medium' }, formatPrice(row.getValue('price'))),
  },
  {
    id: 'profitMargin',
    header: () => h('div', { class: 'text-right' }, 'Margin'),
    cell: ({ row }) => {
      const margin = calculateProfitMargin(row.getValue('price'), row.getValue('cost'))
      const marginClass = margin < 10 ? 'text-red-600' : margin < 20 ? 'text-amber-600' : 'text-green-600'
      return h(
        'div',
        { class: `text-right text-sm font-medium ${marginClass}` },
        `${margin.toFixed(1)}%`
      )
    },
  },
  {
    id: 'stock',
    header: () => h('div', { class: 'text-center' }, 'Stock'),
    cell: () =>
      h(
        'div',
        { class: 'text-center text-sm text-muted-foreground' },
        '-'
      ),
  },
  {
    accessorKey: 'isActive',
    header: () => h('div', { class: 'text-center' }, 'Status'),
    cell: ({ row }) =>
      h(
        'div',
        { class: 'text-center' },
        h(
          Badge,
          { variant: row.getValue('isActive') ? 'default' : 'secondary' },
          () => (row.getValue('isActive') ? 'Active' : 'Inactive')
        )
      ),
  },
  {
    id: 'actions',
    enableHiding: false,
    cell: ({ row }) => {
      const product = row.original

      return h(
        'div',
        { class: 'text-right' },
        h(DropdownMenu, null, {
          default: () => [
            h(
              DropdownMenuTrigger,
              { asChild: true },
              {
                default: () =>
                  h(
                    Button,
                    {
                      variant: 'ghost',
                      size: 'sm',
                      onClick: (e: Event) => e.stopPropagation(),
                    },
                    () => h(MoreVertical, { class: 'h-4 w-4' })
                  ),
              }
            ),
            h(
              DropdownMenuContent,
              { align: 'end' },
              {
                default: () => [
                  h(
                    DropdownMenuItem,
                    {
                      onClick: (e: Event) => {
                        e.stopPropagation()
                        emit('edit', product.id)
                      },
                    },
                    () => [h(Pencil, { class: 'h-4 w-4 mr-2' }), 'Edit']
                  ),
                  h(
                    DropdownMenuItem,
                    {
                      class: product.isActive ? 'text-amber-600' : 'text-green-600',
                      onClick: (e: Event) => {
                        e.stopPropagation()
                        emit('toggleActive', product.id)
                      },
                    },
                    () => [
                      h(product.isActive ? ArchiveX : ArchiveRestore, {
                        class: 'h-4 w-4 mr-2',
                      }),
                      product.isActive ? 'Deactivate' : 'Activate',
                    ]
                  ),
                  h(DropdownMenuSeparator),
                  h(
                    DropdownMenuItem,
                    {
                      class: 'text-destructive',
                      onClick: (e: Event) => {
                        e.stopPropagation()
                        emit('delete', product.id)
                      },
                    },
                    () => [h(Trash2, { class: 'h-4 w-4 mr-2' }), 'Delete']
                  ),
                ],
              }
            ),
          ],
        })
      )
    },
  },
]
</script>
