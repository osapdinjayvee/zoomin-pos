<!--
  CategoriesView

  Main page for managing product categories.
  Displays hierarchical category tree with full CRUD operations.
-->
<template>
  <div class="container mx-auto p-6 max-w-6xl">
    <!-- Page Header -->
    <div class="mb-6">
      <h1 class="text-3xl font-bold tracking-tight">Product Categories</h1>
      <p class="text-muted-foreground mt-1">
        Organize your products into hierarchical categories for better organization and navigation
      </p>
    </div>

    <!-- Category Tree -->
    <CategoryTreeView :store-id="storeId" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useOnboardingStore } from '@/stores/onboarding'
import CategoryTreeView from '@/components/catalog/CategoryTreeView.vue'

const onboardingStore = useOnboardingStore()
const storeId = computed(() => onboardingStore.currentStoreId || '')
</script>
