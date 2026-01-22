<template>
  <Dialog :open="open" @update:open="$emit('update:open', $event)">
    <DialogContent class="max-w-3xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{{ isEditMode ? 'Edit' : 'Create' }} Fiscal Profile</DialogTitle>
        <DialogDescription>
          Configure BIR registration and compliance information for this store
        </DialogDescription>
      </DialogHeader>

      <form @submit.prevent="handleSubmit" class="space-y-6">
        <!-- Business Information -->
        <div class="space-y-4">
          <h3 class="text-sm font-semibold">Business Information</h3>

          <div class="grid grid-cols-2 gap-4">
            <div class="col-span-2 space-y-2">
              <Label for="businessName">Registered Business Name *</Label>
              <Input
                id="businessName"
                v-model="formData.registeredBusinessName"
                placeholder="Enter registered business name"
                required
              />
            </div>

            <div class="space-y-2">
              <Label for="tin">TIN *</Label>
              <Input
                id="tin"
                v-model="formData.tin"
                placeholder="XXX-XXX-XXX-XXX"
                required
                maxlength="15"
              />
              <p class="text-xs text-muted-foreground">Format: XXX-XXX-XXX-XXX</p>
            </div>

            <div class="flex items-center space-x-2 pt-8">
              <Checkbox id="vatRegistered" v-model:checked="formData.vatRegistered" />
              <Label for="vatRegistered" class="font-normal">VAT Registered</Label>
            </div>

            <div v-if="formData.vatRegistered" class="space-y-2">
              <Label for="vatRate">VAT Rate (%)</Label>
              <Input
                id="vatRate"
                v-model.number="formData.vatRate"
                type="number"
                step="0.01"
                min="0"
                max="100"
                placeholder="e.g., 12"
              />
              <p class="text-xs text-muted-foreground">Current: {{ (formData.vatRate * 100).toFixed(0) }}%</p>
            </div>

            <div class="col-span-2 space-y-2">
              <Label for="address">Registered Address *</Label>
              <Textarea
                id="address"
                v-model="formData.registeredAddress"
                placeholder="Enter complete registered address"
                rows="3"
                required
              />
            </div>
          </div>
        </div>

        <Separator />

        <!-- Authorization Information -->
        <div class="space-y-4">
          <h3 class="text-sm font-semibold">Authorization Information</h3>

          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="authType">Authorization Type *</Label>
              <Select v-model="formData.authorizationType">
                <SelectTrigger id="authType">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PTU">PTU (Permit to Use)</SelectItem>
                  <SelectItem value="ATP">ATP (Authority to Print)</SelectItem>
                  <SelectItem value="ATG">ATG (Authority to Generate)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div class="space-y-2">
              <Label for="min">MIN (Machine Identification Number)</Label>
              <Input id="min" v-model="formData.min" placeholder="Enter MIN" />
            </div>
          </div>

          <!-- PTU Fields -->
          <div v-if="formData.authorizationType === 'PTU'" class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="ptuNumber">PTU Number *</Label>
              <Input id="ptuNumber" v-model="formData.ptuNumber" placeholder="Enter PTU number" required />
            </div>

            <div class="space-y-2">
              <Label for="ptuDate">PTU Date Issued</Label>
              <Input id="ptuDate" v-model="formData.ptuDateIssued" type="date" />
            </div>
          </div>

          <!-- ATP Fields -->
          <div v-if="formData.authorizationType === 'ATP'" class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="atpNumber">ATP Number *</Label>
              <Input id="atpNumber" v-model="formData.atpNumber" placeholder="Enter ATP number" required />
            </div>

            <div class="space-y-2">
              <Label for="atpDate">ATP Date Issued</Label>
              <Input id="atpDate" v-model="formData.atpDateIssued" type="date" />
            </div>
          </div>

          <!-- ATG Fields -->
          <div v-if="formData.authorizationType === 'ATG'" class="space-y-2">
            <Label for="atgNumber">ATG Control Number *</Label>
            <Input id="atgNumber" v-model="formData.atgControlNumber" placeholder="Enter ATG control number" required />
          </div>
        </div>

        <Separator />

        <!-- Supplier Information -->
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-semibold">Supplier Information</h3>
            <p class="text-xs text-muted-foreground">Optional but recommended</p>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div class="col-span-2 space-y-2">
              <Label for="supplierName">Supplier Name</Label>
              <Input id="supplierName" v-model="formData.supplierName" placeholder="Enter supplier name" />
            </div>

            <div class="space-y-2">
              <Label for="supplierTin">Supplier TIN</Label>
              <Input id="supplierTin" v-model="formData.supplierTin" placeholder="XXX-XXX-XXX-XXX" maxlength="15" />
            </div>

            <div class="space-y-2">
              <Label for="accreditationNumber">Accreditation Number</Label>
              <Input id="accreditationNumber" v-model="formData.accreditationNumber" placeholder="Enter accreditation number" />
            </div>

            <div class="col-span-2 space-y-2">
              <Label for="supplierAddress">Supplier Address</Label>
              <Textarea id="supplierAddress" v-model="formData.supplierAddress" placeholder="Enter supplier address" rows="2" />
            </div>

            <div class="space-y-2">
              <Label for="accreditationDateIssued">Accreditation Date Issued</Label>
              <Input id="accreditationDateIssued" v-model="formData.accreditationDateIssued" type="date" />
            </div>

            <div class="space-y-2">
              <Label for="accreditationValidUntil">Valid Until</Label>
              <Input id="accreditationValidUntil" v-model="formData.accreditationValidUntil" type="date" />
            </div>
          </div>
        </div>

        <Separator />

        <!-- Active Status -->
        <div class="flex items-center space-x-2">
          <Checkbox id="isActive" v-model:checked="formData.isActive" />
          <Label for="isActive" class="font-normal">
            Profile is active (use this profile for invoice generation)
          </Label>
        </div>

        <!-- Validation Errors -->
        <Alert v-if="validationErrors.length > 0" variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertTitle>Validation Errors</AlertTitle>
          <AlertDescription>
            <ul class="list-disc pl-4 space-y-1">
              <li v-for="(error, index) in validationErrors" :key="index">{{ error }}</li>
            </ul>
          </AlertDescription>
        </Alert>

        <!-- Validation Warnings -->
        <Alert v-if="validationWarnings.length > 0">
          <AlertCircle class="h-4 w-4" />
          <AlertTitle>Warnings</AlertTitle>
          <AlertDescription>
            <ul class="list-disc pl-4 space-y-1">
              <li v-for="(warning, index) in validationWarnings" :key="index">{{ warning }}</li>
            </ul>
          </AlertDescription>
        </Alert>

        <!-- Actions -->
        <DialogFooter>
          <Button type="button" variant="outline" @click="$emit('update:open', false)" :disabled="isSaving">
            Cancel
          </Button>
          <Button type="submit" :disabled="isSaving">
            <Loader2 v-if="isSaving" class="mr-2 h-4 w-4 animate-spin" />
            {{ isEditMode ? 'Update' : 'Create' }} Profile
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'
import { AlertCircle, Loader2 } from 'lucide-vue-next'
import type { FiscalMachineProfile, AuthorizationType } from '@/domain/models/invoice/FiscalMachineProfile'

interface Props {
  open: boolean
  profile?: FiscalMachineProfile
  isSaving?: boolean
  validationErrors?: string[]
  validationWarnings?: string[]
}

const props = withDefaults(defineProps<Props>(), {
  isSaving: false,
  validationErrors: () => [],
  validationWarnings: () => [],
})

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [data: any]
}>()

// Form data
const formData = ref({
  tin: '',
  registeredBusinessName: '',
  registeredAddress: '',
  vatRegistered: false,
  vatRate: 0.12,
  authorizationType: 'PTU' as AuthorizationType,
  ptuNumber: '',
  ptuDateIssued: '',
  atpNumber: '',
  atpDateIssued: '',
  atgControlNumber: '',
  min: '',
  supplierName: '',
  supplierTin: '',
  supplierAddress: '',
  accreditationNumber: '',
  accreditationDateIssued: '',
  accreditationValidUntil: '',
  isActive: true,
})

// Computed
const isEditMode = computed(() => !!props.profile)

// Watch for profile prop changes (edit mode)
watch(
  () => props.profile,
  (profile) => {
    if (profile) {
      formData.value = {
        tin: profile.tin,
        registeredBusinessName: profile.registeredBusinessName,
        registeredAddress: profile.registeredAddress,
        vatRegistered: profile.vatRegistered,
        vatRate: profile.vatRate,
        authorizationType: profile.authorizationType,
        ptuNumber: profile.ptuNumber || '',
        ptuDateIssued: profile.ptuDateIssued || '',
        atpNumber: profile.atpNumber || '',
        atpDateIssued: profile.atpDateIssued || '',
        atgControlNumber: profile.atgControlNumber || '',
        min: profile.min || '',
        supplierName: profile.supplierName || '',
        supplierTin: profile.supplierTin || '',
        supplierAddress: profile.supplierAddress || '',
        accreditationNumber: profile.accreditationNumber || '',
        accreditationDateIssued: profile.accreditationDateIssued || '',
        accreditationValidUntil: profile.accreditationValidUntil || '',
        isActive: profile.isActive,
      }
    } else {
      // Reset form for create mode
      formData.value = {
        tin: '',
        registeredBusinessName: '',
        registeredAddress: '',
        vatRegistered: false,
        vatRate: 0.12,
        authorizationType: 'PTU',
        ptuNumber: '',
        ptuDateIssued: '',
        atpNumber: '',
        atpDateIssued: '',
        atgControlNumber: '',
        min: '',
        supplierName: '',
        supplierTin: '',
        supplierAddress: '',
        accreditationNumber: '',
        accreditationDateIssued: '',
        accreditationValidUntil: '',
        isActive: true,
      }
    }
  },
  { immediate: true }
)

// Methods
function handleSubmit() {
  emit('submit', formData.value)
}
</script>
