<script setup lang="ts">
defineProps<{
  label: string
  prefix: string
  placeholder: string
}>()

const host = defineModel<string | null | undefined>('host')
const port = defineModel<number | string | null | undefined>('port')
const ssl = defineModel<boolean>('ssl', { required: true })
</script>

<template>
  <div class="grid gap-4 sm:grid-cols-[1fr_7rem_auto]">
    <UFormField :label="label" :name="`${prefix}Host`" required>
      <UInput v-model="host as string" :placeholder="placeholder" class="w-full" />
    </UFormField>
    <UFormField label="Port" :name="`${prefix}Port`">
      <UInput v-model="port as number" type="number" class="w-full" />
    </UFormField>
    <UFormField label="SSL" :name="`${prefix}Ssl`">
      <USwitch v-model="ssl" class="mt-2" />
    </UFormField>
  </div>
</template>
