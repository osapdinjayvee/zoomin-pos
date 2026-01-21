<template>
  <OnboardingLayout
    title="Setup Complete!"
    description="ZoomIn POS is ready to use"
    step="complete"
  >
    <div class="flex flex-col gap-6">
      <!-- Success Icon -->
      <div class="flex justify-center mb-4">
        <div class="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-50 dark:bg-green-950">
          <CircleCheck class="w-12 h-12 text-green-600 dark:text-green-500" />
        </div>
      </div>

      <!-- Configuration Summary -->
      <FieldGroup class="!gap-4">
        <div class="flex flex-col gap-4">
          <div class="flex items-start gap-3 p-4 rounded-lg border bg-muted/30">
            <div class="shrink-0 mt-1">
              <svg class="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div class="flex-1 min-w-0">
              <dt class="text-sm font-medium text-muted-foreground">Store Name</dt>
              <dd class="text-lg font-semibold truncate">{{ storeName }}</dd>
            </div>
          </div>

          <div class="flex items-start gap-3 p-4 rounded-lg border bg-muted/30">
            <div class="shrink-0 mt-1">
              <svg class="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div class="flex-1 min-w-0">
              <dt class="text-sm font-medium text-muted-foreground">Business Name</dt>
              <dd class="text-lg font-semibold truncate">{{ businessName }}</dd>
            </div>
          </div>

          <div class="flex items-start gap-3 p-4 rounded-lg border bg-muted/30">
            <div class="shrink-0 mt-1">
              <svg class="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
            </div>
            <div class="flex-1 min-w-0">
              <dt class="text-sm font-medium text-muted-foreground">TIN</dt>
              <dd class="text-lg font-semibold font-mono">{{ tin }}</dd>
            </div>
          </div>

          <div class="flex items-start gap-3 p-4 rounded-lg border bg-muted/30">
            <div class="shrink-0 mt-1">
              <svg class="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div class="flex-1 min-w-0">
              <dt class="text-sm font-medium text-muted-foreground">Device</dt>
              <dd class="text-lg font-semibold">{{ deviceName }}</dd>
              <dd class="text-sm text-muted-foreground">{{ deviceType }}</dd>
            </div>
          </div>
        </div>
      </FieldGroup>

      <Button
        @click="handleContinue"
        class="w-full"
        size="lg"
      >
        Launch Dashboard
      </Button>

      <FieldDescription class="text-center">
        You can update these settings anytime from the admin panel
      </FieldDescription>
    </div>
  </OnboardingLayout>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useOnboardingStore } from '@/stores/onboarding'
import OnboardingLayout from './components/OnboardingLayout.vue'
import { Button } from '@/components/ui/button'
import { CircleCheck } from 'lucide-vue-next'
import {
  FieldGroup,
  FieldDescription,
} from '@/components/ui/field'

const router = useRouter()
const onboardingStore = useOnboardingStore()

const storeName = computed(() => onboardingStore.storeData.storeName || 'N/A')
const businessName = computed(() => onboardingStore.storeData.businessName || 'N/A')
const tin = computed(() => onboardingStore.storeData.tin || 'N/A')
const deviceName = computed(() => onboardingStore.deviceData.deviceName || 'N/A')
const deviceType = computed(() => {
  const type = onboardingStore.deviceData.deviceType || 'N/A'
  const typeMap: Record<string, string> = {
    'REGISTER': 'POS Register',
    'HANDHELD': 'Handheld Device',
    'BACKOFFICE': 'Back Office',
    'KIOSK': 'Self-Service Kiosk'
  }
  return typeMap[type] || type
})

function handleContinue() {
  router.push('/')
}
</script>
