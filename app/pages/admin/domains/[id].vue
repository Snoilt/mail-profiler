<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import type { Domain } from '~~/server/db/schema'
import type { DomainInput } from '#shared/domain'
import { domainInput } from '#shared/domain'

definePageMeta({ middleware: 'admin' })

const route = useRoute()
const toast = useToast()
const id = computed(() => route.params.id as string)
const isNew = computed(() => id.value === 'new')

const state = reactive<DomainInput>({
  domain: '',
  accountDescription: '',
  organization: '',
  usernameFormat: 'email',
  mailType: 'imap',
  imapHost: '',
  imapPort: 993,
  imapSsl: true,
  smtpHost: '',
  smtpPort: 587,
  smtpSsl: true,
  exchangeHost: '',
  exchangeSsl: true,
  caldavEnabled: false,
  caldavHost: '',
  caldavPort: 443,
  caldavSsl: true,
  caldavPrincipalUrl: '',
  carddavEnabled: false,
  carddavHost: '',
  carddavPort: 443,
  carddavSsl: true,
  carddavPrincipalUrl: '',
})

if (!isNew.value) {
  const existing = await $fetch<Domain>(`/api/admin/domains/${id.value}`)
  const { id: _id, createdAt: _c, updatedAt: _u, ...fields } = existing
  Object.assign(state, Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v ?? ''])))
}

const mailTypes = [
  { label: 'IMAP / SMTP', value: 'imap' },
  { label: 'Exchange ActiveSync', value: 'exchange' },
  { label: 'No mail account', value: 'none' },
]
const usernameFormats = [
  { label: 'Full address (name@domain)', value: 'email' },
  { label: 'Only the part before the @', value: 'localpart' },
]

const saving = ref(false)

async function onSubmit(event: FormSubmitEvent<any>) {
  saving.value = true
  try {
    await $fetch(isNew.value
      ? '/api/admin/domains'
      : `/api/admin/domains/${id.value}`, {
      method: isNew.value ? 'POST' : 'PUT',
      body: event.data,
    })
    toast.add({ title: 'Saved', color: 'success' })
    await navigateTo('/admin')
  }
  catch (err: any) {
    toast.add({ title: 'Could not save', description: err?.data?.statusMessage ?? err?.message, color: 'error' })
  }
  finally {
    saving.value = false
  }
}

async function remove() {
  // eslint-disable-next-line no-alert
  if (!confirm(`Delete ${state.domain}? Users of this domain can no longer download a profile.`)) return
  await $fetch(`/api/admin/domains/${id.value}`, { method: 'DELETE' })
  await navigateTo('/admin')
}
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-6">
    <div class="flex items-center gap-2">
      <UButton to="/admin" variant="ghost" color="neutral" icon="i-lucide-arrow-left" aria-label="Back" />
      <h1 class="text-2xl font-semibold">
        {{ isNew ? 'Add domain' : state.domain }}
      </h1>
    </div>

    <UForm :schema="domainInput" :state="state" class="space-y-6" @submit="onSubmit">
      <UCard>
        <template #header>
          <p class="font-medium">
            General
          </p>
        </template>
        <div class="grid gap-4 sm:grid-cols-2">
          <UFormField label="Domain" name="domain" description="The part after the @" required>
            <UInput v-model="state.domain" placeholder="example.com" class="w-full" />
          </UFormField>
          <UFormField label="Account name" name="accountDescription" description="Shown on the device" required>
            <UInput v-model="state.accountDescription" placeholder="Example Mail" class="w-full" />
          </UFormField>
          <UFormField label="Organization" name="organization">
            <UInput v-model="state.organization as string" class="w-full" />
          </UFormField>
          <UFormField label="Username" name="usernameFormat">
            <USelect v-model="state.usernameFormat" :items="usernameFormats" class="w-full" />
          </UFormField>
        </div>
      </UCard>

      <UCard>
        <template #header>
          <p class="font-medium">
            Mail
          </p>
        </template>
        <div class="space-y-4">
          <UFormField name="mailType">
            <USelect v-model="state.mailType" :items="mailTypes" class="w-full" />
          </UFormField>

          <template v-if="state.mailType === 'imap'">
            <ServerFields
              v-model:host="state.imapHost"
              v-model:port="state.imapPort"
              v-model:ssl="state.imapSsl"
              label="Incoming (IMAP)"
              prefix="imap"
              placeholder="imap.example.com"
            />
            <ServerFields
              v-model:host="state.smtpHost"
              v-model:port="state.smtpPort"
              v-model:ssl="state.smtpSsl"
              label="Outgoing (SMTP)"
              prefix="smtp"
              placeholder="smtp.example.com"
            />
          </template>

          <div v-if="state.mailType === 'exchange'" class="grid gap-4 sm:grid-cols-[1fr_auto]">
            <UFormField label="Exchange server" name="exchangeHost" required>
              <UInput v-model="state.exchangeHost as string" placeholder="mail.example.com" class="w-full" />
            </UFormField>
            <UFormField label="SSL" name="exchangeSsl">
              <USwitch v-model="state.exchangeSsl" class="mt-2" />
            </UFormField>
          </div>
        </div>
      </UCard>

      <UCard>
        <template #header>
          <div class="flex items-center justify-between">
            <p class="font-medium">
              Calendar (CalDAV)
            </p>
            <USwitch v-model="state.caldavEnabled" />
          </div>
        </template>
        <div v-if="state.caldavEnabled" class="space-y-4">
          <ServerFields
            v-model:host="state.caldavHost"
            v-model:port="state.caldavPort"
            v-model:ssl="state.caldavSsl"
            label="Server"
            prefix="caldav"
            placeholder="dav.example.com"
          />
          <UFormField label="Principal URL" name="caldavPrincipalUrl" description="Optional. {email} and {username} are replaced per user.">
            <UInput v-model="state.caldavPrincipalUrl as string" placeholder="/dav/principals/{email}/" class="w-full" />
          </UFormField>
        </div>
      </UCard>

      <UCard>
        <template #header>
          <div class="flex items-center justify-between">
            <p class="font-medium">
              Contacts (CardDAV)
            </p>
            <USwitch v-model="state.carddavEnabled" />
          </div>
        </template>
        <div v-if="state.carddavEnabled" class="space-y-4">
          <ServerFields
            v-model:host="state.carddavHost"
            v-model:port="state.carddavPort"
            v-model:ssl="state.carddavSsl"
            label="Server"
            prefix="carddav"
            placeholder="dav.example.com"
          />
          <UFormField label="Principal URL" name="carddavPrincipalUrl" description="Optional. {email} and {username} are replaced per user.">
            <UInput v-model="state.carddavPrincipalUrl as string" placeholder="/dav/principals/{email}/" class="w-full" />
          </UFormField>
        </div>
      </UCard>

      <div class="flex justify-between">
        <UButton v-if="!isNew" color="error" variant="ghost" icon="i-lucide-trash-2" @click="remove">
          Delete
        </UButton>
        <span v-else />
        <UButton type="submit" :loading="saving" icon="i-lucide-save">
          Save
        </UButton>
      </div>
    </UForm>
  </div>
</template>
