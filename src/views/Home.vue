<template>
  <div class="p-6 space-y-6">
    <!-- Welcome Section -->
    <div class="mb-6">
      <h2 class="text-3xl font-bold tracking-tight mb-2">
        Welcome to ZoomIn POS
      </h2>
      <p class="text-muted-foreground">
        Your store has been successfully configured! Start managing your products and sales.
      </p>
    </div>

    <!-- Quick Stats -->
    <div class="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardDescription>Store Name</CardDescription>
          <svg class="w-4 h-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">{{ storeName }}</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardDescription>TIN</CardDescription>
          <svg class="w-4 h-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
          </svg>
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold font-mono">{{ tin }}</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardDescription>VAT Status</CardDescription>
          <svg class="w-4 h-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">{{ vatStatus }}</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardDescription>Status</CardDescription>
          <CircleCheck class="w-4 h-4 text-green-600" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold text-green-600">Active</div>
        </CardContent>
      </Card>
    </div>

    <!-- Main Content Grid -->
    <div class="grid gap-4 grid-cols-1 lg:grid-cols-2">
      <!-- Setup Checklist -->
      <Card>
        <CardHeader>
          <CardTitle class="flex items-center gap-2">
            <CircleCheck class="w-5 h-5 text-green-600" />
            Setup Complete
          </CardTitle>
          <CardDescription>Your store is ready for operations</CardDescription>
        </CardHeader>
        <CardContent>
          <ul class="space-y-3">
            <li class="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
              <div class="shrink-0 mt-1">
                <CircleCheck class="w-5 h-5 text-green-600" />
              </div>
              <div class="flex-1 min-w-0">
                <p class="font-medium">Core database initialized</p>
                <p class="text-sm text-muted-foreground">SQLite database with BIR compliance</p>
              </div>
            </li>
            <li class="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
              <div class="shrink-0 mt-1">
                <CircleCheck class="w-5 h-5 text-green-600" />
              </div>
              <div class="flex-1 min-w-0">
                <p class="font-medium">Store information saved</p>
                <p class="text-sm text-muted-foreground">Business details with tax compliance</p>
              </div>
            </li>
            <li class="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
              <div class="shrink-0 mt-1">
                <CircleCheck class="w-5 h-5 text-green-600" />
              </div>
              <div class="flex-1 min-w-0">
                <p class="font-medium">Device registered</p>
                <p class="text-sm text-muted-foreground">Terminal ready for operations</p>
              </div>
            </li>
          </ul>
        </CardContent>
      </Card>

      <!-- Quick Actions -->
      <Card>
        <CardHeader>
          <CardTitle class="flex items-center gap-2">
            <Info class="w-5 h-5" />
            Quick Actions
          </CardTitle>
          <CardDescription>Get started with these actions</CardDescription>
        </CardHeader>
        <CardContent class="space-y-3">
          <Button variant="default" class="w-full justify-start" asChild>
            <a href="/products">
              <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
              Manage Products
            </a>
          </Button>
          <Button variant="outline" class="w-full justify-start" disabled>
            <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            Start New Sale (Coming Soon)
          </Button>
          <Button variant="outline" class="w-full justify-start" disabled>
            <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            Manage Customers (Coming Soon)
          </Button>
          <Button variant="outline" class="w-full justify-start" disabled>
            <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            View Reports (Coming Soon)
          </Button>
        </CardContent>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { StoreRepository } from '@/infrastructure/repositories'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CircleCheck, Info } from 'lucide-vue-next'

const storeRepo = new StoreRepository()

const storeName = ref('Loading...')
const tin = ref('---')
const vatStatus = ref('---')

onMounted(() => {
  const store = storeRepo.getFirst()
  if (store) {
    storeName.value = store.storeName
    tin.value = store.tin
    vatStatus.value = store.vatRegistered ? `VAT (${store.vatRate}%)` : 'Non-VAT'
  }
})
</script>
