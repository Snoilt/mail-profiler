<script setup lang="ts">
definePageMeta({
  validate: route => /^\d+$/.test(String(route.params.id)) && /^\d+$/.test(String(route.params.extraId)),
})

const route = useRoute()

const profileId = Number(route.params.id)
const extraId = Number(route.params.extraId)
const back = `/profiles/${profileId}`

const { extras, saving, update, setIncluded, remove } = await useProfileUploads(profileId)

const extra = computed(() => extras.value.find(e => e.id === extraId))
if (!extra.value) throw createError({ statusCode: 404, statusMessage: 'Upload not found', fatal: true })

useHead({
  title: () => extra.value?.name,
})

function isIncluded(p: PayloadSummary) {
  return !extra.value!.excludedPayloadUuids.includes(p.uuid)
}

async function removeFile() {
  if (await remove(extra.value!)) await navigateTo(back)
}
</script>

<template>
  <div v-if="extra" class="mx-auto max-w-2xl space-y-6">
    <PageHeader :title="extra.name" :back="back" />

    <UCard>
      <div class="flex items-center gap-3">
        <UIcon name="i-lucide-file-cog" class="size-5 shrink-0 text-muted" />
        <div class="min-w-0 flex-1">
          <p class="truncate font-medium">
            Include this file
          </p>
          <p class="truncate text-sm text-muted">
            {{ extra.fileName }}
          </p>
        </div>
        <USwitch
          :model-value="extra.enabled"
          :disabled="saving"
          aria-label="Include this file"
          @update:model-value="v => update(extra!, { enabled: v })"
        />
      </div>
    </UCard>

    <UCard :class="{ 'opacity-60': !extra.enabled }">
      <template #header>
        <p class="font-medium">
          What this file sets up
        </p>
      </template>
      <ul class="-my-2 divide-y divide-default">
        <li
          v-for="p in extra.payloads"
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
              {{ [p.displayName, p.email, p.host].filter(Boolean).join(' · ') }}
            </p>
          </div>
          <USwitch
            :model-value="isIncluded(p)"
            :disabled="saving || !extra.enabled"
            :aria-label="`Include ${p.displayName}`"
            @update:model-value="v => setIncluded(extra!, [p.uuid], v)"
          />
        </li>
      </ul>
    </UCard>

    <div class="flex justify-start">
      <UButton color="error" variant="ghost" icon="i-lucide-trash-2" @click="removeFile">
        Remove file
      </UButton>
    </div>
  </div>
</template>
