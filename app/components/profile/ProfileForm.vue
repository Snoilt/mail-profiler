<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'

const props = defineProps<{
  initial: ProfileInput
  submitLabel: string
  saving?: boolean
}>()

const emit = defineEmits<{
  submit: [data: ProfileOutput]
}>()

// A copy, so the caller's object is left alone while editing.
const state = reactive<ProfileInput>({ ...props.initial })

function onSubmit(event: FormSubmitEvent<ProfileOutput>) {
  emit('submit', event.data)
}
</script>

<template>
  <UForm :schema="profileInputSchema" :state="state" @submit="onSubmit">
    <UCard>
      <template #header>
        <p class="font-medium">
          Profile
        </p>
      </template>
      <div class="grid gap-4 sm:grid-cols-2">
        <UFormField label="Profile name" name="name" description="Shown on the device" required>
          <UInput v-model="state.name" placeholder="My mail" class="w-full" />
        </UFormField>
        <UFormField label="Organization" name="organization" description="Optional">
          <UInput v-model="state.organization as string" class="w-full" />
        </UFormField>
      </div>
      <template #footer>
        <div class="flex justify-between">
          <!-- Left side, e.g. a delete button -->
          <slot name="actions">
            <span />
          </slot>
          <UButton type="submit" :loading="saving" icon="i-lucide-save">
            {{ submitLabel }}
          </UButton>
        </div>
      </template>
    </UCard>
  </UForm>
</template>
