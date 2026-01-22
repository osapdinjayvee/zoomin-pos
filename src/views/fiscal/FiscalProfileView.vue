<template>
  <div class="container mx-auto py-6 space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">Fiscal Profile</h1>
        <p class="text-muted-foreground">
          BIR registration and compliance configuration
        </p>
      </div>
      <Button v-if="!currentProfile" @click="openCreateDialog">
        <Plus class="mr-2 h-4 w-4" />
        Create Profile
      </Button>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex items-center justify-center py-12">
      <Loader2 class="h-8 w-8 animate-spin text-muted-foreground" />
    </div>

    <!-- Error State -->
    <Alert v-else-if="hasError && !currentProfile" variant="destructive">
      <AlertCircle class="h-4 w-4" />
      <AlertTitle>Error</AlertTitle>
      <AlertDescription>
        {{ error }}
        <div v-if="validationErrors.length > 0" class="mt-2">
          <ul class="list-disc pl-4 space-y-1">
            <li v-for="(err, index) in validationErrors" :key="index">{{ err }}</li>
          </ul>
        </div>
      </AlertDescription>
    </Alert>

    <!-- Validation Warnings -->
    <Alert v-if="hasWarnings">
      <AlertCircle class="h-4 w-4" />
      <AlertTitle>Configuration Warnings</AlertTitle>
      <AlertDescription>
        <ul class="list-disc pl-4 space-y-1">
          <li v-for="(warning, index) in validationWarnings" :key="index">{{ warning }}</li>
        </ul>
      </AlertDescription>
    </Alert>

    <!-- Completeness Status -->
    <Alert v-if="currentProfile && !isProfileComplete" variant="destructive">
      <AlertCircle class="h-4 w-4" />
      <AlertTitle>Incomplete Profile</AlertTitle>
      <AlertDescription>
        Some required information is missing. Please update the profile to ensure full BIR compliance.
      </AlertDescription>
    </Alert>

    <!-- Content -->
    <div v-else-if="currentProfile">
      <FiscalProfileCard
        :profile="currentProfile"
        @edit="openEditDialog"
        @generate-ptu-card="handleGeneratePTUCard"
      />
    </div>

    <!-- Create/Edit Dialog -->
    <FiscalProfileForm
      v-model:open="isFormDialogOpen"
      :profile="isEditMode ? currentProfile : undefined"
      :is-saving="isSaving"
      :validation-errors="validationErrors"
      :validation-warnings="validationWarnings"
      @submit="handleSubmitForm"
    />

    <!-- PTU Card Preview Dialog -->
    <PTUCardPreview
      v-model:open="isPTUCardDialogOpen"
      :card-data="ptuCardData"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { AlertCircle, Loader2, Plus } from 'lucide-vue-next'
import FiscalProfileCard from '@/components/fiscal/FiscalProfileCard.vue'
import FiscalProfileForm from '@/components/fiscal/FiscalProfileForm.vue'
import PTUCardPreview from '@/components/fiscal/PTUCardPreview.vue'
import { useFiscalProfile } from '@/composables/useFiscalProfile'

// TODO: Get storeId from application context (user store, device settings, etc.)
const storeId = ref('STORE_ID')

// Composable
const {
  isLoading,
  isSaving,
  error,
  validationErrors,
  validationWarnings,
  currentProfile,
  ptuCardData,
  hasError,
  hasWarnings,
  isProfileComplete,
  loadProfile,
  createProfile,
  updateProfile,
  validateProfile,
  generatePTUCard,
} = useFiscalProfile({ storeId: storeId.value })

// State
const isFormDialogOpen = ref(false)
const isPTUCardDialogOpen = ref(false)
const isEditMode = ref(false)

// Methods
function openCreateDialog() {
  isEditMode.value = false
  isFormDialogOpen.value = true
}

function openEditDialog() {
  isEditMode.value = true
  isFormDialogOpen.value = true
}

async function handleSubmitForm(data: any) {
  // TODO: Get actual user ID from auth context
  const userId = 'USER_ID'

  if (isEditMode.value) {
    // Update existing profile
    const success = await updateProfile(data, userId)
    if (success) {
      isFormDialogOpen.value = false
      await validateProfile()
    }
  } else {
    // Create new profile
    const profile = await createProfile(
      {
        storeId: storeId.value,
        ...data,
      },
      userId
    )

    if (profile) {
      isFormDialogOpen.value = false
    }
  }
}

async function handleGeneratePTUCard() {
  const cardData = await generatePTUCard()
  if (cardData) {
    isPTUCardDialogOpen.value = true
  }
}

// Lifecycle
onMounted(async () => {
  await loadProfile()
  if (currentProfile.value) {
    await validateProfile()
  }
})
</script>
