<template>
  <Card>
    <CardHeader>
      <div class="flex items-center justify-between">
        <div>
          <CardTitle>Fiscal Machine Profile</CardTitle>
          <CardDescription>BIR registration and compliance information</CardDescription>
        </div>
        <Badge v-if="profile" :variant="profile.isActive ? 'default' : 'secondary'">
          {{ profile.isActive ? 'Active' : 'Inactive' }}
        </Badge>
      </div>
    </CardHeader>

    <CardContent>
      <div v-if="!profile" class="text-center py-8 text-muted-foreground">
        No fiscal profile configured
      </div>

      <div v-else class="space-y-6">
        <!-- Business Information -->
        <div>
          <h3 class="text-sm font-semibold mb-3">Business Information</h3>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <Label class="text-xs text-muted-foreground">Business Name</Label>
              <div class="text-sm">{{ profile.registeredBusinessName }}</div>
            </div>
            <div>
              <Label class="text-xs text-muted-foreground">TIN</Label>
              <div class="text-sm font-mono">{{ formatTIN(profile.tin) }}</div>
            </div>
            <div class="col-span-2">
              <Label class="text-xs text-muted-foreground">Registered Address</Label>
              <div class="text-sm">{{ profile.registeredAddress }}</div>
            </div>
            <div>
              <Label class="text-xs text-muted-foreground">VAT Status</Label>
              <div class="text-sm">
                <Badge :variant="profile.vatRegistered ? 'default' : 'secondary'">
                  {{ profile.vatRegistered ? 'VAT Registered' : 'Non-VAT' }}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        <Separator />

        <!-- Authorization Information -->
        <div>
          <h3 class="text-sm font-semibold mb-3">Authorization Information</h3>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <Label class="text-xs text-muted-foreground">Authorization Type</Label>
              <div class="text-sm">
                <Badge variant="outline">{{ profile.authorizationType }}</Badge>
              </div>
            </div>

            <div v-if="profile.ptuNumber">
              <Label class="text-xs text-muted-foreground">PTU Number</Label>
              <div class="text-sm font-mono">{{ profile.ptuNumber }}</div>
            </div>

            <div v-if="profile.ptuDateIssued">
              <Label class="text-xs text-muted-foreground">PTU Date Issued</Label>
              <div class="text-sm">{{ formatDate(profile.ptuDateIssued) }}</div>
            </div>

            <div v-if="profile.atpNumber">
              <Label class="text-xs text-muted-foreground">ATP Number</Label>
              <div class="text-sm font-mono">{{ profile.atpNumber }}</div>
            </div>

            <div v-if="profile.atpDateIssued">
              <Label class="text-xs text-muted-foreground">ATP Date Issued</Label>
              <div class="text-sm">{{ formatDate(profile.atpDateIssued) }}</div>
            </div>

            <div v-if="profile.atgControlNumber">
              <Label class="text-xs text-muted-foreground">ATG Control Number</Label>
              <div class="text-sm font-mono">{{ profile.atgControlNumber }}</div>
            </div>

            <div v-if="profile.min">
              <Label class="text-xs text-muted-foreground">MIN</Label>
              <div class="text-sm font-mono">{{ profile.min }}</div>
            </div>
          </div>
        </div>

        <!-- Supplier Information -->
        <div v-if="profile.supplierName">
          <Separator />
          <h3 class="text-sm font-semibold mb-3 mt-6">Supplier Information</h3>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <Label class="text-xs text-muted-foreground">Supplier Name</Label>
              <div class="text-sm">{{ profile.supplierName }}</div>
            </div>

            <div v-if="profile.supplierTin">
              <Label class="text-xs text-muted-foreground">Supplier TIN</Label>
              <div class="text-sm font-mono">{{ formatTIN(profile.supplierTin) }}</div>
            </div>

            <div v-if="profile.supplierAddress" class="col-span-2">
              <Label class="text-xs text-muted-foreground">Supplier Address</Label>
              <div class="text-sm">{{ profile.supplierAddress }}</div>
            </div>

            <div v-if="profile.accreditationNumber">
              <Label class="text-xs text-muted-foreground">Accreditation Number</Label>
              <div class="text-sm font-mono">{{ profile.accreditationNumber }}</div>
            </div>

            <div v-if="profile.accreditationDateIssued">
              <Label class="text-xs text-muted-foreground">Accreditation Date Issued</Label>
              <div class="text-sm">{{ formatDate(profile.accreditationDateIssued) }}</div>
            </div>

            <div v-if="profile.accreditationValidUntil">
              <Label class="text-xs text-muted-foreground">Valid Until</Label>
              <div class="text-sm">{{ formatDate(profile.accreditationValidUntil) }}</div>
            </div>
          </div>
        </div>
      </div>
    </CardContent>

    <CardFooter v-if="profile" class="flex justify-between">
      <Button variant="outline" size="sm" @click="$emit('edit')">
        <Edit class="mr-2 h-4 w-4" />
        Edit Profile
      </Button>
      <Button variant="outline" size="sm" @click="$emit('generate-ptu-card')">
        <FileText class="mr-2 h-4 w-4" />
        Generate PTU Card
      </Button>
    </CardFooter>
  </Card>
</template>

<script setup lang="ts">
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Edit, FileText } from 'lucide-vue-next'
import { formatTIN } from '@/utils/birFieldValidator'
import type { FiscalMachineProfile } from '@/domain/models/invoice/FiscalMachineProfile'

interface Props {
  profile: FiscalMachineProfile | null
}

defineProps<Props>()

defineEmits<{
  edit: []
  'generate-ptu-card': []
}>()

function formatDate(dateString: string | undefined): string {
  if (!dateString) return 'N/A'
  const date = new Date(dateString)
  return date.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}
</script>
