<script setup lang="ts">
definePageMeta({
  validate: route => /^\d+$/.test(String(route.params.id)) && /^\d+$/.test(String(route.params.extraId)),
})

const route = useRoute()

const profileId = Number(route.params.id)
const extraId = Number(route.params.extraId)
const email = String(route.params.email).toLowerCase()
const back = `/profiles/${profileId}`

const { extras, saving, setIncluded } = await useProfileUploads(profileId)

const address = computed(() => uploadedAddresses(extras.value).find(a => a.extra.id === extraId && a.email === email))
if (!address.value) throw createError({ statusCode: 404, statusMessage: 'Email address not found', fatal: true })

useHead({ title: email })

function isIncluded(p: PayloadSummary) {
  return !address.value!.extra.excludedPayloadUuids.includes(p.uuid)
}

const allIncluded = computed(() => address.value?.payloads.every(isIncluded) ?? false)
</script>

<template>
  <div v-if="address" class="mx-auto max-w-2xl space-y-6">
    <PageHeader :title="email" :back="back" />

    <UAlert
      color="neutral"
      variant="subtle"
      icon="i-lucide-file-cog"
      :title="`From ${address.extra.name}`"
      :description="`This address is set up by the uploaded file ${address.extra.fileName}. Its settings come from that file; here you choose which parts the profile installs.`"
      :actions="[{ label: 'Open file', to: uploadUrl(profileId, address.extra), variant: 'outline', color: 'neutral', trailingIcon: 'i-lucide-chevron-right' }]"
      orientation="horizontal"
    />

    <UCard>
      <template #header>
        <div class="flex items-center justify-between gap-2">
          <p class="font-medium">
            What this address sets up
          </p>
          <UButton
            variant="ghost"
            color="neutral"
            size="sm"
            :disabled="saving"
            @click="setIncluded(address.extra, address.payloads.map(p => p.uuid), !allIncluded)"
          >
            {{ allIncluded ? 'Switch all off' : 'Switch all on' }}
          </UButton>
        </div>
      </template>

      <ul class="-my-2 divide-y divide-default">
        <li
          v-for="p in address.payloads"
          :key="p.uuid"
          class="flex items-center gap-3 py-3"
          :class="{ 'opacity-60': !isIncluded(p) }"
        >
          <UIcon :name="payloadLabel(p).icon" class="size-5 shrink-0 text-muted" />
          <div class="min-w-0 flex-1">
            <p class="truncate font-medium">
              {{ payloadLabel(p).label }}
            </p>
            <p class="truncate text-sm text-muted">
              {{ [p.displayName, p.host].filter(Boolean).join(' · ') }}
            </p>
          </div>
          <USwitch
            :model-value="isIncluded(p)"
            :disabled="saving"
            :aria-label="`Include ${p.service ?? p.displayName}`"
            @update:model-value="v => setIncluded(address!.extra, [p.uuid], v)"
          />
        </li>
      </ul>
    </UCard>
  </div>
</template>
