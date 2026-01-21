<template>
  <OnboardingLayout
    title="Register Device"
    description="Configure this terminal for your store"
    step="device"
  >
    <form class="flex flex-col gap-6" @submit="handleSubmit">
      <!-- Device Name -->
      <Field name="deviceName" v-slot="{ componentField, errorMessage }">
        <FieldGroup class="!gap-2">
          <FieldLabel for="device-name">Device Name *</FieldLabel>
          <Input
            id="device-name"
            v-bind="componentField"
            type="text"
            placeholder="e.g., Register 1, Main Counter"
            :aria-invalid="!!errorMessage"
          />
          <FieldDescription v-if="!errorMessage">
            A friendly name to identify this device
          </FieldDescription>
          <FieldError v-else>{{ errorMessage }}</FieldError>
        </FieldGroup>
      </Field>

      <!-- Device Type -->
      <Field name="deviceType" v-slot="{ value, handleChange, errorMessage }">
        <FieldGroup class="!gap-2">
          <FieldLabel for="device-type">Device Type *</FieldLabel>
          <Select :model-value="value" @update:model-value="handleChange">
            <SelectTrigger id="device-type" :aria-invalid="!!errorMessage">
              <SelectValue placeholder="Select device type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="REGISTER">
                <div class="flex items-center gap-2">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  <span>POS Register</span>
                </div>
              </SelectItem>
              <SelectItem value="HANDHELD">
                <div class="flex items-center gap-2">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  <span>Handheld Device</span>
                </div>
              </SelectItem>
              <SelectItem value="BACKOFFICE">
                <div class="flex items-center gap-2">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <span>Back Office</span>
                </div>
              </SelectItem>
              <SelectItem value="KIOSK">
                <div class="flex items-center gap-2">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <span>Self-Service Kiosk</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
          <FieldError v-if="errorMessage">{{ errorMessage }}</FieldError>
        </FieldGroup>
      </Field>

      <!-- Terminal Number -->
      <Field name="terminalNumber" v-slot="{ componentField, errorMessage }">
        <FieldGroup class="!gap-2">
          <FieldLabel for="terminal-number">Terminal Number (Optional)</FieldLabel>
          <Input
            id="terminal-number"
            v-bind="componentField"
            type="text"
            placeholder="e.g., T001"
            :aria-invalid="!!errorMessage"
          />
          <FieldDescription v-if="!errorMessage">
            Physical terminal identifier for reporting
          </FieldDescription>
          <FieldError v-else>{{ errorMessage }}</FieldError>
        </FieldGroup>
      </Field>

      <Alert v-if="error" variant="destructive">
        <AlertDescription>{{ error }}</AlertDescription>
      </Alert>

      <!-- Buttons -->
      <div class="flex gap-3 pt-4">
        <Button
          type="button"
          variant="outline"
          @click="handleBack"
          :disabled="isSubmitting"
          class="flex-1"
        >
          Back
        </Button>
        <Button
          type="submit"
          :disabled="isSubmitting || !meta.valid"
          class="flex-1"
        >
          <Spinner v-if="isSubmitting" class="mr-2 h-5 w-5" />
          <span v-if="isSubmitting">Setting Up...</span>
          <span v-else>Complete Setup</span>
        </Button>
      </div>
    </form>
  </OnboardingLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useForm, Field } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { useOnboardingStore } from '@/stores/onboarding'
import { useRouter } from 'vue-router'
import { deviceSchema, type DeviceFormData } from '@/lib/validations/onboarding'
import { StoreRepository } from '@/infrastructure/repositories'
import { DeviceRepository } from '@/infrastructure/repositories'
import { markOnboardingCompleted } from '@/infrastructure/database'
import OnboardingLayout from './components/OnboardingLayout.vue'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  FieldGroup,
  FieldLabel,
  FieldDescription,
  FieldError,
} from '@/components/ui/field'

const onboardingStore = useOnboardingStore()
const router = useRouter()

const storeRepo = new StoreRepository()
const deviceRepo = new DeviceRepository()

const isSubmitting = ref(false)
const error = ref('')

const { handleSubmit: handleFormSubmit, meta } = useForm<DeviceFormData>({
  validationSchema: toTypedSchema(deviceSchema),
  initialValues: {
    deviceName: onboardingStore.deviceData.deviceName || '',
    deviceType: onboardingStore.deviceData.deviceType || 'REGISTER',
    terminalNumber: onboardingStore.deviceData.terminalNumber || '',
  },
})

const handleSubmit = handleFormSubmit(async (values) => {
  error.value = ''
  isSubmitting.value = true

  try {
    // Update device data in store
    onboardingStore.updateDeviceData(values)

    // Create store in database
    const store = await storeRepo.create({
      storeName: onboardingStore.storeData.storeName!,
      businessName: onboardingStore.storeData.businessName!,
      tin: onboardingStore.storeData.tin!,
      branchCode: onboardingStore.storeData.branchCode,
      address: onboardingStore.storeData.address!,
      city: onboardingStore.storeData.city!,
      postalCode: onboardingStore.storeData.postalCode,
      phone: onboardingStore.storeData.phone,
      email: onboardingStore.storeData.email,
      vatRegistered: onboardingStore.storeData.vatRegistered ?? true,
      vatRate: onboardingStore.storeData.vatRate ?? 12,
    })

    console.log('Store created:', store)

    // Create device in database
    const device = await deviceRepo.create({
      storeId: store.id,
      deviceName: values.deviceName,
      deviceType: values.deviceType,
      terminalNumber: values.terminalNumber || undefined,
      isActive: true,
    })

    console.log('Device created:', device)

    // Mark onboarding as completed
    await markOnboardingCompleted()

    // Navigate to success/completion screen
    router.push('/onboarding/complete')
  } catch (err) {
    error.value = 'Failed to complete setup. Please try again.'
    console.error('Setup error:', err)
  } finally {
    isSubmitting.value = false
  }
})

function handleBack() {
  router.push('/onboarding/store')
}
</script>
