<template>
  <OnboardingLayout
    title="Welcome to ZoomIn POS"
    description="Enter your license key to get started"
    step="license"
  >
    <form class="flex flex-col gap-6" @submit="onSubmit">
      <Field name="licenseKey" v-slot="{ componentField, errorMessage }">
        <FieldGroup class="!gap-2">
          <FieldLabel for="license-key">License Key</FieldLabel>
          <Input
            id="license-key"
            v-bind="componentField"
            type="text"
            placeholder="ZOOMIN-XXXX-XXXX-XXXX-XXXX"
            :disabled="isSubmitting"
            :aria-invalid="!!errorMessage"
          />
          <FieldDescription v-if="!errorMessage">
            Enter your valid ZoomIn POS license key
          </FieldDescription>
          <FieldError v-else>{{ errorMessage }}</FieldError>
        </FieldGroup>
      </Field>

      <Alert v-if="error" variant="destructive">
        <AlertDescription>{{ error }}</AlertDescription>
      </Alert>

      <Button
        type="submit"
        :disabled="isSubmitting || !meta.valid"
        class="w-full"
      >
        <Spinner v-if="isSubmitting" class="mr-2 h-5 w-5" />
        <span v-if="isSubmitting">Validating License...</span>
        <span v-else>Continue</span>
      </Button>

      <FieldDescription class="text-center">
        Don't have a license?
        <a href="#" class="font-medium text-primary hover:underline">
          Contact Sales
        </a>
      </FieldDescription>
    </form>
  </OnboardingLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useForm, Field } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { useRouter } from 'vue-router'
import { useOnboardingStore } from '@/stores/onboarding'
import { licenseSchema, type LicenseFormData } from '@/lib/validations/onboarding'
import OnboardingLayout from './components/OnboardingLayout.vue'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import {
  FieldGroup,
  FieldLabel,
  FieldDescription,
  FieldError,
} from '@/components/ui/field'

const router = useRouter()
const onboardingStore = useOnboardingStore()

const isSubmitting = ref(false)
const error = ref('')

// Get default license key from environment
const defaultLicenseKey = import.meta.env.VITE_DEFAULT_LICENSE_KEY || ''

const { handleSubmit, meta } = useForm<LicenseFormData>({
  validationSchema: toTypedSchema(licenseSchema),
  initialValues: {
    licenseKey: defaultLicenseKey,
  },
})

const onSubmit = handleSubmit(async (values) => {
  error.value = ''
  isSubmitting.value = true

  try {
    const isValid = await onboardingStore.validateLicense(values.licenseKey)

    if (isValid) {
      router.push('/onboarding/store')
    } else {
      error.value = 'Invalid license key. Please check and try again.'
    }
  } catch (err) {
    error.value = 'Failed to validate license. Please try again.'
    console.error('License validation error:', err)
  } finally {
    isSubmitting.value = false
  }
})
</script>
