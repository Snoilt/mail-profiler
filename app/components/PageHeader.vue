<script setup lang="ts">
defineProps<{
  title: string
  /** Where the back button leads; no back button when unset. */
  back?: string
}>()
</script>

<template>
  <div class="flex items-center justify-between gap-2">
    <div class="flex items-center gap-2">
      <UButton v-if="back" :to="back" variant="ghost" color="neutral" icon="i-lucide-arrow-left" aria-label="Back" />
      <h1 class="text-2xl font-semibold">
        {{ title }}
      </h1>
    </div>
    <slot name="actions" />
  </div>
</template>
