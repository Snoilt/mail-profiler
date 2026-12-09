<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import type { Profile } from '~~/server/db/schema'
import type { ProfileInput } from '#shared/profile'
import { providerPresets } from '#shared/presets'
import { profileInput } from '#shared/profile'

const route = useRoute()
const toast = useToast()
const { data: me } = await useMe()

const id = computed(() => route.params.id as string)
const isNew = computed(() => id.value === 'new')

const state = reactive<ProfileInput>({
  name: '',
  email: '',
  senderName: me.value?.user.name ?? '',
  organization: '',
  username: '',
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
  const existing = await $fetch<Profile>(`/api/profiles/${id.value}`)
  const { id: _id, userId: _u, createdAt: _c, updatedAt: _up, ...fields } = existing
  Object.assign(state, Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v ?? ''])))
}

useHead({
  title: computed(() => isNew.value ? 'New profile' : state.name),
})

const mailTypes = [
  { label: 'IMAP / SMTP', value: 'imap' },
  { label: 'Exchange ActiveSync', value: 'exchange' },
  { label: 'No mail account', value: 'none' },
]

type Preset = (typeof providerPresets)[number]
const appliedPreset = ref<Preset | null>(null)

function applyPreset(preset: Preset) {
  Object.assign(state, preset.values)
  if (!state.name) state.name = preset.label
  appliedPreset.value = preset
}

const saving = ref(false)

async function onSubmit(event: FormSubmitEvent<any>) {
  saving.value = true
  try {
    const saved = await $fetch<Profile>(isNew.value
      ? '/api/profiles'
      : `/api/profiles/${id.value}`, {
      method: isNew.value ? 'POST' : 'PUT',
      body: event.data,
    })
    toast.add({ title: 'Saved', color: 'success' })
    // A new profile goes to its edit page so uploads can be added.
    await navigateTo(isNew.value
      ? `/profiles/${saved.id}`
      : '/')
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
  if (!confirm(`Delete "${state.name}"? Profiles already installed on devices stay there.`)) return
  await $fetch(`/api/profiles/${id.value}`, { method: 'DELETE' })
  await navigateTo('/')
}
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-6">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <UButton to="/" variant="ghost" color="neutral" icon="i-lucide-arrow-left" aria-label="Back" />
        <h1 class="text-2xl font-semibold">
          {{ isNew ? 'New profile' : state.name }}
        </h1>
      </div>
      <UButton
        v-if="!isNew"
        :href="`/api/profiles/${id}/download?view`"
        target="_blank"
        external
        variant="ghost"
        color="neutral"
        icon="i-lucide-code"
      >
        View file
      </UButton>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <span class="text-sm text-muted">Fill in from a preset:</span>
      <UButton
        v-for="preset in providerPresets"
        :key="preset.id"
        :icon="preset.icon"
        variant="outline"
        color="neutral"
        size="sm"
        @click="applyPreset(preset)"
      >
        {{ preset.label }}
      </UButton>
    </div>

    <UAlert
      v-if="appliedPreset"
      color="info"
      variant="subtle"
      icon="i-lucide-info"
      :title="`${appliedPreset.label} settings filled in`"
      :description="appliedPreset.note"
      close
      @update:open="appliedPreset = null"
    />

    <UForm :schema="profileInput" :state="state" class="space-y-6" @submit="onSubmit">
      <UCard>
        <template #header>
          <p class="font-medium">
            Account
          </p>
        </template>
        <div class="grid gap-4 sm:grid-cols-2">
          <UFormField label="Email address" name="email" required>
            <UInput v-model="state.email" type="email" placeholder="you@example.com" class="w-full" />
          </UFormField>
          <UFormField label="Profile name" name="name" description="Shown on the device" required>
            <UInput v-model="state.name" placeholder="Work mail" class="w-full" />
          </UFormField>
          <UFormField label="Your name" name="senderName" description="Shown to people you write to">
            <UInput v-model="state.senderName as string" class="w-full" />
          </UFormField>
          <UFormField label="Username" name="username" description="Leave empty to use the email address">
            <UInput v-model="state.username as string" :placeholder="state.email || 'you@example.com'" class="w-full" />
          </UFormField>
          <UFormField label="Organization" name="organization" class="sm:col-span-2">
            <UInput v-model="state.organization as string" class="w-full" />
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
          <UFormField label="Principal URL" name="caldavPrincipalUrl" description="Optional. {email} and {username} are filled in.">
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
          <UFormField label="Principal URL" name="carddavPrincipalUrl" description="Optional. {email} and {username} are filled in.">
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
          {{ isNew ? 'Create profile' : 'Save' }}
        </UButton>
      </div>
    </UForm>

    <ProfileUploads v-if="!isNew" :profile-id="Number(id)" />
  </div>
</template>
