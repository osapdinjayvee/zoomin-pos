<template>
  <OnboardingLayout
    title="Store Information"
    description="Configure your business details for BIR compliance"
    step="store"
  >
    <form class="flex flex-col gap-6" @submit="onSubmit">
      <!-- Store Name -->
      <Field name="storeName" v-slot="{ componentField, errorMessage }">
        <FieldGroup class="!gap-2">
          <FieldLabel for="store-name">Store Name *</FieldLabel>
          <Input
            id="store-name"
            v-bind="componentField"
            type="text"
            placeholder="e.g., ZoomIn Store Manila"
            :aria-invalid="!!errorMessage"
          />
          <FieldError v-if="errorMessage">{{ errorMessage }}</FieldError>
        </FieldGroup>
      </Field>

      <!-- Business Name -->
      <Field name="businessName" v-slot="{ componentField, errorMessage }">
        <FieldGroup class="!gap-2">
          <FieldLabel for="business-name">Legal Business Name *</FieldLabel>
          <Input
            id="business-name"
            v-bind="componentField"
            type="text"
            placeholder="As registered with BIR"
            :aria-invalid="!!errorMessage"
          />
          <FieldError v-if="errorMessage">{{ errorMessage }}</FieldError>
        </FieldGroup>
      </Field>

      <!-- Two Column Grid -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <!-- TIN -->
        <Field name="tin" v-slot="{ componentField, errorMessage }">
          <FieldGroup class="!gap-2">
            <FieldLabel for="tin">TIN *</FieldLabel>
            <Input
              id="tin"
              v-bind="componentField"
              type="text"
              placeholder="000-000-000-000"
              :aria-invalid="!!errorMessage"
            />
            <FieldDescription v-if="!errorMessage">
              Format: 000-000-000-000
            </FieldDescription>
            <FieldError v-else>{{ errorMessage }}</FieldError>
          </FieldGroup>
        </Field>

        <!-- Branch Code -->
        <Field name="branchCode" v-slot="{ componentField, errorMessage }">
          <FieldGroup class="!gap-2">
            <FieldLabel for="branch-code">BIR Branch Code</FieldLabel>
            <Input
              id="branch-code"
              v-bind="componentField"
              type="text"
              placeholder="e.g., 000 for head office"
              :aria-invalid="!!errorMessage"
            />
            <FieldError v-if="errorMessage">{{ errorMessage }}</FieldError>
          </FieldGroup>
        </Field>
      </div>

      <!-- Address (Full Width) -->
      <Field name="address" v-slot="{ componentField, errorMessage }">
        <FieldGroup class="!gap-2">
          <FieldLabel for="address">Address *</FieldLabel>
          <Input
            id="address"
            v-bind="componentField"
            type="text"
            placeholder="Street address"
            :aria-invalid="!!errorMessage"
          />
          <FieldError v-if="errorMessage">{{ errorMessage }}</FieldError>
        </FieldGroup>
      </Field>

      <!-- Two Column Grid -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <!-- City -->
        <Field name="city" v-slot="{ componentField, errorMessage }">
          <FieldGroup class="!gap-2">
            <FieldLabel for="city">City *</FieldLabel>
            <Input
              id="city"
              v-bind="componentField"
              type="text"
              placeholder="e.g., Manila"
              :aria-invalid="!!errorMessage"
            />
            <FieldError v-if="errorMessage">{{ errorMessage }}</FieldError>
          </FieldGroup>
        </Field>

        <!-- Postal Code -->
        <Field name="postalCode" v-slot="{ componentField, errorMessage }">
          <FieldGroup class="!gap-2">
            <FieldLabel for="postal-code">Postal Code</FieldLabel>
            <Input
              id="postal-code"
              v-bind="componentField"
              type="text"
              placeholder="e.g., 1000"
              :aria-invalid="!!errorMessage"
            />
            <FieldError v-if="errorMessage">{{ errorMessage }}</FieldError>
          </FieldGroup>
        </Field>
      </div>

      <!-- Two Column Grid -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <!-- Phone -->
        <Field name="phone" v-slot="{ componentField, errorMessage }">
          <FieldGroup class="!gap-2">
            <FieldLabel for="phone">Phone</FieldLabel>
            <Input
              id="phone"
              v-bind="componentField"
              type="tel"
              placeholder="+63 XXX XXX XXXX"
              :aria-invalid="!!errorMessage"
            />
            <FieldError v-if="errorMessage">{{ errorMessage }}</FieldError>
          </FieldGroup>
        </Field>

        <!-- Email -->
        <Field name="email" v-slot="{ componentField, errorMessage }">
          <FieldGroup class="!gap-2">
            <FieldLabel for="email">Email</FieldLabel>
            <Input
              id="email"
              v-bind="componentField"
              type="email"
              placeholder="store@example.com"
              :aria-invalid="!!errorMessage"
            />
            <FieldError v-if="errorMessage">{{ errorMessage }}</FieldError>
          </FieldGroup>
        </Field>
      </div>

      <!-- VAT Registration -->
      <Field name="vatRegistered" v-slot="{ value, handleChange }">
        <FieldGroup class="!gap-2">
          <div class="flex items-center space-x-3 p-4 rounded-lg border bg-muted/30">
            <Checkbox
              id="vat-registered"
              :checked="value"
              @update:checked="handleChange"
            />
            <div class="flex-1">
              <FieldLabel for="vat-registered" class="cursor-pointer font-medium">
                VAT Registered
              </FieldLabel>
              <FieldDescription class="mt-0.5">
                Check if your business is registered for Value Added Tax
              </FieldDescription>
            </div>
          </div>
        </FieldGroup>
      </Field>

      <!-- VAT Rate -->
      <Field name="vatRate" v-slot="{ componentField, errorMessage }">
        <FieldGroup v-if="values.vatRegistered" class="!gap-2">
          <FieldLabel for="vat-rate">VAT Rate (%)</FieldLabel>
          <Input
            id="vat-rate"
            v-bind="componentField"
            type="number"
            min="0"
            max="100"
            :aria-invalid="!!errorMessage"
          />
          <FieldError v-if="errorMessage">{{ errorMessage }}</FieldError>
        </FieldGroup>
      </Field>

      <!-- Buttons -->
      <div class="flex gap-3 pt-4">
        <Button
          type="button"
          variant="outline"
          @click="handleBack"
          class="flex-1"
        >
          Back
        </Button>
        <Button
          type="submit"
          :disabled="!meta.valid"
          class="flex-1"
        >
          Continue
        </Button>
      </div>
    </form>
  </OnboardingLayout>
</template>

<script setup lang="ts">
import { useForm, Field } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { useRouter } from 'vue-router'
import { useOnboardingStore } from '@/stores/onboarding'
import { storeSchema, type StoreFormData } from '@/lib/validations/onboarding'
import OnboardingLayout from './components/OnboardingLayout.vue'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  FieldGroup,
  FieldLabel,
  FieldDescription,
  FieldError,
} from '@/components/ui/field'

const router = useRouter()
const onboardingStore = useOnboardingStore()

const { handleSubmit, values, meta } = useForm<StoreFormData>({
  validationSchema: toTypedSchema(storeSchema),
  initialValues: {
    storeName: onboardingStore.storeData.storeName || '',
    businessName: onboardingStore.storeData.businessName || '',
    tin: onboardingStore.storeData.tin || '',
    branchCode: onboardingStore.storeData.branchCode || '',
    address: onboardingStore.storeData.address || '',
    city: onboardingStore.storeData.city || '',
    postalCode: onboardingStore.storeData.postalCode || '',
    phone: onboardingStore.storeData.phone || '',
    email: onboardingStore.storeData.email || '',
    vatRegistered: onboardingStore.storeData.vatRegistered ?? true,
    vatRate: onboardingStore.storeData.vatRate ?? 12,
  },
})

const onSubmit = handleSubmit((values) => {
  onboardingStore.updateStoreData(values)
  router.push('/onboarding/device')
})

function handleBack() {
  router.push('/onboarding/license')
}
</script>
