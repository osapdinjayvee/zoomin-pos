<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  title: string
  description: string
  imageSrc?: string
  imageAlt?: string
  step?: string
}>()

const defaultImages = {
  license: 'https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?q=80&w=2072&auto=format&fit=crop',
  store: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=2070&auto=format&fit=crop',
  device: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=2015&auto=format&fit=crop',
  complete: 'https://images.unsplash.com/photo-1553531384-cc64ac80f931?q=80&w=2070&auto=format&fit=crop'
}

const imageUrl = computed(() => {
  if (props.imageSrc) return props.imageSrc
  if (props.step && props.step in defaultImages) {
    return defaultImages[props.step as keyof typeof defaultImages]
  }
  return defaultImages.license
})
</script>

<template>
  <div class="grid min-h-screen lg:grid-cols-2">
    <!-- Left side - Image -->
    <div class="relative hidden lg:block">
      <img
        :src="imageUrl"
        :alt="imageAlt || title"
        class="absolute inset-0 h-full w-full object-cover dark:brightness-[0.7]"
      />
      <div class="absolute inset-0 bg-gradient-to-t from-background/80 via-background/40 to-background/20" />
      <div class="absolute bottom-0 left-0 right-0 p-8">
        <div class="max-w-lg">
          <h2 class="text-3xl font-bold text-white drop-shadow-lg">
            ZoomIn POS
          </h2>
          <p class="mt-2 text-lg text-white/90 drop-shadow-md">
            BIR-compliant Point of Sale System for the Philippines
          </p>
        </div>
      </div>
    </div>

    <!-- Right side - Form -->
    <div class="flex items-center justify-center p-6 lg:p-8">
      <div class="w-full max-w-md">
        <div class="mb-8 flex flex-col gap-1">
          <h1 class="text-2xl font-bold">
            {{ title }}
          </h1>
          <p class="text-sm text-muted-foreground text-balance">
            {{ description }}
          </p>
        </div>
        <slot />
      </div>
    </div>
  </div>
</template>
