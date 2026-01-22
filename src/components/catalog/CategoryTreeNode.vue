<!--
  CategoryTreeNode

  Recursive component for rendering hierarchical category tree.
  Displays category with expand/collapse, edit, delete actions.
-->
<template>
  <div class="select-none">
    <!-- Category Item -->
    <div
      class="flex items-center gap-2 py-2 px-3 rounded-lg hover:bg-accent transition-colors group"
      :class="{ 'bg-accent': isExpanded }"
    >
      <!-- Expand/Collapse Button -->
      <button
        v-if="hasChildren"
        @click="toggleExpand"
        class="p-1 hover:bg-background rounded transition-colors"
        :aria-label="isExpanded ? 'Collapse' : 'Expand'"
      >
        <ChevronRight
          class="h-4 w-4 text-muted-foreground transition-transform"
          :class="{ 'rotate-90': isExpanded }"
        />
      </button>
      <div v-else class="w-6"></div>

      <!-- Folder Icon -->
      <Folder
        class="h-4 w-4"
        :class="isExpanded ? 'text-primary' : 'text-muted-foreground'"
      />

      <!-- Category Name -->
      <div class="flex-1">
        <div class="flex items-center gap-2">
          <span class="text-sm font-medium">{{ category.name }}</span>
          <Badge v-if="showProductCount && category.productCount !== undefined" variant="secondary" class="text-xs">
            {{ category.productCount }} {{ category.productCount === 1 ? 'product' : 'products' }}
          </Badge>
        </div>
        <p v-if="showPath" class="text-xs text-muted-foreground">
          {{ category.path.join(' > ') }}
        </p>
      </div>

      <!-- Actions -->
      <div class="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          @click="handleEdit"
          title="Edit category"
        >
          <Pencil class="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          @click="handleDelete"
          title="Delete category"
        >
          <Trash2 class="h-4 w-4 text-destructive" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          @click="handleAddSubcategory"
          title="Add subcategory"
        >
          <Plus class="h-4 w-4" />
        </Button>
      </div>
    </div>

    <!-- Children (Recursive) -->
    <div
      v-if="hasChildren && isExpanded"
      class="ml-6 border-l border-border"
    >
      <CategoryTreeNode
        v-for="child in category.children"
        :key="child.id"
        :category="child"
        :show-product-count="showProductCount"
        :show-path="showPath"
        @edit="handleEdit"
        @delete="handleDelete"
        @add-subcategory="handleAddSubcategory"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { ChevronRight, Folder, Pencil, Trash2, Plus } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import type { CategoryWithMetadata } from '@/domain/models'

interface CategoryTreeNodeProps {
  category: CategoryWithMetadata
  showProductCount?: boolean
  showPath?: boolean
}

interface CategoryTreeNodeEmits {
  (e: 'edit', category: CategoryWithMetadata): void
  (e: 'delete', category: CategoryWithMetadata): void
  (e: 'add-subcategory', parentCategory: CategoryWithMetadata): void
}

const props = withDefaults(defineProps<CategoryTreeNodeProps>(), {
  showProductCount: true,
  showPath: false,
})

const emit = defineEmits<CategoryTreeNodeEmits>()

const isExpanded = ref(false)

const hasChildren = computed(() => {
  return props.category.children && props.category.children.length > 0
})

function toggleExpand() {
  isExpanded.value = !isExpanded.value
}

function handleEdit() {
  emit('edit', props.category)
}

function handleDelete() {
  emit('delete', props.category)
}

function handleAddSubcategory() {
  emit('add-subcategory', props.category)
}
</script>
