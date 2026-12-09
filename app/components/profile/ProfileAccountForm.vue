<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'

const props = defineProps<{
  initial: AccountInput
  submitLabel: string
  saving?: boolean
}>()

const emit = defineEmits<{
  submit: [data: AccountOutput]
}>()

// A copy, so the caller's object is left alone while editing.
const state = reactive<AccountInput>({ ...props.initial })

const mailTypeItems: { label: string, value: MailType }[] = [
  { label: 'IMAP / SMTP', value: 'imap' },
  { label: 'Exchange ActiveSync', value: 'exchange' },
  { label: 'Google account (sign in with Google)', value: 'google' },
  { label: 'No mail account', value: 'none' },
]

const appliedPreset = ref<ProviderPreset | null>(null)

function applyPreset(preset: ProviderPreset) {
  Object.assign(state, preset.values)
  appliedPreset.value = preset
}

function onSubmit(event: FormSubmitEvent<AccountOutput>) {
  emit('submit', event.data)
}
</script>

<template>
  <div class="space-y-6">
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

    <UForm :schema="accountInputSchema" :state="state" class="space-y-6" @submit="onSubmit">
      <UCard>
        <template #header>
          <p class="font-medium">
            Email address
          </p>
        </template>
        <div class="grid gap-4 sm:grid-cols-2">
          <UFormField label="Email address" name="email" required>
            <UInput v-model="state.email" type="email" placeholder="you@example.com" class="w-full" />
          </UFormField>
          <UFormField label="Account name" name="description" description="Shown on the device">
            <UInput v-model="state.description as string" :placeholder="state.email || 'Work'" class="w-full" />
          </UFormField>
          <UFormField label="Your name" name="senderName" description="Shown to people you write to">
            <UInput v-model="state.senderName as string" class="w-full" />
          </UFormField>
          <UFormField label="Username" name="username" description="Leave empty to use the email address">
            <UInput v-model="state.username as string" :placeholder="state.email || 'you@example.com'" class="w-full" />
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
            <USelect v-model="state.mailType" :items="mailTypeItems" class="w-full" />
          </UFormField>

          <template v-if="state.mailType === 'imap'">
            <ProfileServerFields
              v-model:host="state.imapHost"
              v-model:port="state.imapPort"
              v-model:ssl="state.imapSsl"
              label="Incoming (IMAP)"
              prefix="imap"
              placeholder="imap.example.com"
            />
            <ProfileServerFields
              v-model:host="state.smtpHost"
              v-model:port="state.smtpPort"
              v-model:ssl="state.smtpSsl"
              label="Outgoing (SMTP)"
              prefix="smtp"
              placeholder="smtp.example.com"
            />
          </template>

          <p v-if="state.mailType === 'google'" class="text-sm text-muted">
            Adds the device's built-in Google account for this address. After installing the profile, the device
            asks you to sign in with Google, including 2-Step Verification. No server settings or app password needed.
          </p>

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

      <ProfileDavFields
        v-model:enabled="state.caldavEnabled"
        v-model:host="state.caldavHost"
        v-model:port="state.caldavPort"
        v-model:ssl="state.caldavSsl"
        v-model:principal-url="state.caldavPrincipalUrl"
        title="Calendar (CalDAV)"
        prefix="caldav"
      />

      <ProfileDavFields
        v-model:enabled="state.carddavEnabled"
        v-model:host="state.carddavHost"
        v-model:port="state.carddavPort"
        v-model:ssl="state.carddavSsl"
        v-model:principal-url="state.carddavPrincipalUrl"
        title="Contacts (CardDAV)"
        prefix="carddav"
      />

      <div class="flex justify-between">
        <!-- Left side, e.g. a remove button -->
        <slot name="actions">
          <span />
        </slot>
        <UButton type="submit" :loading="saving" icon="i-lucide-save">
          {{ submitLabel }}
        </UButton>
      </div>
    </UForm>
  </div>
</template>
