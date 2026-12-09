<script setup lang="ts">
defineProps<{
  title: string
  /** Field name prefix in the form, e.g. `accounts.0.caldav`. */
  prefix: string
}>()

const enabled = defineModel<boolean>('enabled', { required: true })
const host = defineModel<string | null | undefined>('host')
const port = defineModel<number | string | null | undefined>('port')
const ssl = defineModel<boolean>('ssl', { required: true })
const principalUrl = defineModel<string | null | undefined>('principalUrl')
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex items-center justify-between">
        <p class="font-medium">
          {{ title }}
        </p>
        <USwitch v-model="enabled" />
      </div>
    </template>
    <div v-if="enabled" class="space-y-4">
      <ProfileServerFields
        v-model:host="host"
        v-model:port="port"
        v-model:ssl="ssl"
        label="Server"
        :prefix="prefix"
        placeholder="dav.example.com"
      />
      <UFormField label="Principal URL" :name="`${prefix}PrincipalUrl`" description="Optional. {email} and {username} are filled in.">
        <UInput v-model="principalUrl as string" placeholder="/dav/principals/{email}/" class="w-full" />
      </UFormField>
    </div>
  </UCard>
</template>
