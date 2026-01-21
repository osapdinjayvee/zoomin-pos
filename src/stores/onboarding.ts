/**
 * Onboarding Store
 *
 * Manages the first-time setup flow:
 * 1. License activation
 * 2. Store setup
 * 3. Admin user creation (placeholder for feature 006)
 * 4. Device registration
 *
 * @module stores
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { CreateStoreInput, CreateDeviceInput } from '@/domain/models'

export type OnboardingStep =
  | 'license' // License activation (placeholder - will integrate with license server)
  | 'store' // Store information setup
  | 'admin' // Admin user creation (placeholder for feature 006)
  | 'device' // Device registration
  | 'complete' // Onboarding completed

export const useOnboardingStore = defineStore('onboarding', () => {
  // State
  const currentStep = ref<OnboardingStep>('license')
  const licenseKey = ref('')
  const isLicenseValid = ref(false)
  const storeData = ref<Partial<CreateStoreInput>>({
    vatRegistered: true,
    vatRate: 12,
  })
  const deviceData = ref<Partial<CreateDeviceInput>>({
    deviceType: 'REGISTER',
    isActive: true,
  })

  // localStorage keys
  const STORAGE_KEY_PREFIX = 'zoomin_onboarding_'

  // Load data from localStorage on initialization
  function loadFromStorage() {
    try {
      const savedLicenseKey = localStorage.getItem(`${STORAGE_KEY_PREFIX}licenseKey`)
      const savedStoreData = localStorage.getItem(`${STORAGE_KEY_PREFIX}storeData`)
      const savedDeviceData = localStorage.getItem(`${STORAGE_KEY_PREFIX}deviceData`)

      if (savedLicenseKey) {
        licenseKey.value = savedLicenseKey
        isLicenseValid.value = true
      }

      if (savedStoreData) {
        storeData.value = { ...storeData.value, ...JSON.parse(savedStoreData) }
      }

      if (savedDeviceData) {
        deviceData.value = { ...deviceData.value, ...JSON.parse(savedDeviceData) }
      }
    } catch (error) {
      console.error('Failed to load onboarding data from localStorage:', error)
    }
  }

  // Save data to localStorage
  function saveToStorage() {
    try {
      if (licenseKey.value) {
        localStorage.setItem(`${STORAGE_KEY_PREFIX}licenseKey`, licenseKey.value)
      }
      localStorage.setItem(`${STORAGE_KEY_PREFIX}storeData`, JSON.stringify(storeData.value))
      localStorage.setItem(`${STORAGE_KEY_PREFIX}deviceData`, JSON.stringify(deviceData.value))
    } catch (error) {
      console.error('Failed to save onboarding data to localStorage:', error)
    }
  }

  // Clear localStorage after onboarding completion
  function clearStorage() {
    try {
      localStorage.removeItem(`${STORAGE_KEY_PREFIX}licenseKey`)
      localStorage.removeItem(`${STORAGE_KEY_PREFIX}storeData`)
      localStorage.removeItem(`${STORAGE_KEY_PREFIX}deviceData`)
    } catch (error) {
      console.error('Failed to clear onboarding data from localStorage:', error)
    }
  }

  // Load saved data on store initialization
  loadFromStorage()

  // Computed
  const isOnboarding = computed(() => currentStep.value !== 'complete')

  const canProceedFromLicense = computed(() => {
    return licenseKey.value.length > 0 && isLicenseValid.value
  })

  const canProceedFromStore = computed(() => {
    return !!(
      storeData.value.storeName &&
      storeData.value.businessName &&
      storeData.value.tin &&
      storeData.value.address &&
      storeData.value.city
    )
  })

  const canProceedFromDevice = computed(() => {
    return !!(deviceData.value.deviceName && deviceData.value.deviceType)
  })

  // Actions
  function setStep(step: OnboardingStep) {
    currentStep.value = step
  }

  function nextStep() {
    const steps: OnboardingStep[] = ['license', 'store', 'admin', 'device', 'complete']
    const currentIndex = steps.indexOf(currentStep.value)
    if (currentIndex < steps.length - 1) {
      currentStep.value = steps[currentIndex + 1]
    }
  }

  function previousStep() {
    const steps: OnboardingStep[] = ['license', 'store', 'admin', 'device', 'complete']
    const currentIndex = steps.indexOf(currentStep.value)
    if (currentIndex > 0) {
      currentStep.value = steps[currentIndex - 1]
    }
  }

  /**
   * Validate license key (placeholder - will integrate with actual license server)
   */
  async function validateLicense(key: string): Promise<boolean> {
    licenseKey.value = key

    // TODO: Implement actual license server validation
    // For now, accept any non-empty key for demo purposes
    await new Promise((resolve) => setTimeout(resolve, 500))

    // Demo: Accept keys that start with "ZOOMIN-"
    isLicenseValid.value = key.startsWith('ZOOMIN-')

    if (isLicenseValid.value) {
      saveToStorage()
    }

    return isLicenseValid.value
  }

  function updateStoreData(data: Partial<CreateStoreInput>) {
    storeData.value = { ...storeData.value, ...data }
    saveToStorage()
  }

  function updateDeviceData(data: Partial<CreateDeviceInput>) {
    deviceData.value = { ...deviceData.value, ...data }
    saveToStorage()
  }

  function reset() {
    currentStep.value = 'license'
    licenseKey.value = ''
    isLicenseValid.value = false
    storeData.value = {
      vatRegistered: true,
      vatRate: 12,
    }
    deviceData.value = {
      deviceType: 'REGISTER',
      isActive: true,
    }
  }

  return {
    // State
    currentStep,
    licenseKey,
    isLicenseValid,
    storeData,
    deviceData,

    // Computed
    isOnboarding,
    canProceedFromLicense,
    canProceedFromStore,
    canProceedFromDevice,

    // Actions
    setStep,
    nextStep,
    previousStep,
    validateLicense,
    updateStoreData,
    updateDeviceData,
    reset,
    clearStorage,
  }
})
