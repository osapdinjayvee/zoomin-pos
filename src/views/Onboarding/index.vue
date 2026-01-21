<template>
  <div class="onboarding-container">
    <LicenseActivation v-if="currentStep === 'license'" />
    <StoreSetup v-else-if="currentStep === 'store'" />

    <!-- Admin Setup Placeholder -->
    <OnboardingLayout
      v-else-if="currentStep === 'admin'"
      title="Admin Setup"
      description="User management coming in Feature 006"
      image-src="https://images.unsplash.com/photo-1507537362848-9c7e70b7b5c1?q=80&w=2070&auto=format&fit=crop"
    >
      <div class="flex flex-col gap-6">
        <Alert>
          <AlertDescription class="text-center">
            Admin user creation will be available in the next update. You can skip this step for now and proceed with device registration.
          </AlertDescription>
        </Alert>

        <div class="flex gap-3">
          <Button
            variant="outline"
            @click="onboardingStore.previousStep()"
            class="flex-1"
          >
            Back
          </Button>
          <Button
            @click="onboardingStore.nextStep()"
            class="flex-1"
          >
            Skip for Now
          </Button>
        </div>
      </div>
    </OnboardingLayout>

    <DeviceSetup v-else-if="currentStep === 'device'" />
    <Complete v-else-if="currentStep === 'complete'" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useOnboardingStore } from '@/stores/onboarding'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import OnboardingLayout from './components/OnboardingLayout.vue'
import LicenseActivation from './LicenseActivation.vue'
import StoreSetup from './StoreSetup.vue'
import DeviceSetup from './DeviceSetup.vue'
import Complete from './Complete.vue'

const onboardingStore = useOnboardingStore()

const currentStep = computed(() => onboardingStore.currentStep)
</script>
