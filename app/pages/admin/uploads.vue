<script setup lang="ts">
import type { Domain } from '~~/server/db/schema'
import type { PayloadSummary } from '#shared/domain'

definePageMeta({ middleware: 'admin' })

interface Extra {
  id: number
  name: string
  fileName: string
  domainId: number | null
  enabled: boolean
  excludedPayloadUuids: string[]
  payloads: PayloadSummary[]
}

const toast = useToast()
const { data: extras, refresh } = await useFetch<Extra[]>('/api/admin/extras', {
  default: () => [],
})
const { data: domains } = await useFetch<Domain[]>('/api/admin/domains', {
  default: () => [],
})

const ALL = 'all'
const scopeItems = computed(() => [
  { label: 'All domains', value: ALL },
  ...domains.value.map(d => ({
    label: d.domain,
    value: String(d.id),
  })),
])

const file = ref<File | null>(null)
const uploadScope = ref(ALL)
const uploading = ref(false)

async function upload() {
  if (!file.value) return
  uploading.value = true
  try {
    const body = new FormData()
    body.append('file', file.value)
    if (uploadScope.value !== ALL) body.append('domainId', uploadScope.value)
    await $fetch('/api/admin/extras', { method: 'POST', body })
    file.value = null
    await refresh()
    toast.add({ title: 'Profile uploaded', color: 'success' })
  }
  catch (err: any) {
    toast.add({ title: 'Upload failed', description: err?.data?.statusMessage ?? err?.message, color: 'error' })
  }
  finally {
    uploading.value = false
  }
}

async function update(extra: Extra, patch: Partial<Pick<Extra, 'domainId' | 'enabled' | 'excludedPayloadUuids'>>) {
  try {
    const updated = await $fetch<Extra>(`/api/admin/extras/${extra.id}`, { method: 'PATCH', body: patch })
    Object.assign(extra, updated)
  }
  catch (err: any) {
    toast.add({ title: 'Could not save', description: err?.data?.statusMessage ?? err?.message, color: 'error' })
  }
}

function togglePayload(extra: Extra, uuid: string, included: boolean | 'indeterminate') {
  const excluded = new Set(extra.excludedPayloadUuids)
  if (included === true) excluded.delete(uuid)
  else
    excluded.add(uuid)
  update(extra, {
    excludedPayloadUuids: [...excluded],
  })
}

async function remove(extra: Extra) {
  // eslint-disable-next-line no-alert
  if (!confirm(`Delete "${extra.name}"? Its payloads are no longer added to generated profiles.`)) return
  await $fetch(`/api/admin/extras/${extra.id}`, { method: 'DELETE' })
  await refresh()
}

function shortType(type: string) {
  return type.replace(/^com\.apple\./, '')
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-6">
    <div class="flex items-center gap-2">
      <UButton to="/admin" variant="ghost" color="neutral" icon="i-lucide-arrow-left" aria-label="Back" />
      <h1 class="text-2xl font-semibold">
        Uploaded profiles
      </h1>
    </div>
    <p class="text-muted">
      Upload existing <code>.mobileconfig</code> files, such as Wi-Fi, VPN or certificates. Their payloads are merged into the
      profile users download, so each device installs one profile. Signed files are accepted; the signature is removed.
    </p>

    <UCard>
      <form class="space-y-4" @submit.prevent="upload">
        <UFileUpload
          v-model="file"
          accept=".mobileconfig,application/x-apple-aspen-config"
          label="Drop a .mobileconfig here"
          description="Or click to choose a file (max 5 MB)"
          icon="i-lucide-file-up"
          class="min-h-32 w-full"
        />
        <div class="flex flex-wrap items-end justify-between gap-4">
          <UFormField label="Add to">
            <USelect v-model="uploadScope" :items="scopeItems" class="w-56" />
          </UFormField>
          <UButton type="submit" :disabled="!file" :loading="uploading" icon="i-lucide-upload">
            Upload
          </UButton>
        </div>
      </form>
    </UCard>

    <UCard v-for="extra in extras" :key="extra.id" :class="{ 'opacity-60': !extra.enabled }">
      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="font-medium">
              {{ extra.name }}
            </p>
            <p class="text-sm text-muted">
              {{ extra.fileName }}
            </p>
          </div>
          <div class="flex items-center gap-3">
            <USelect
              :model-value="extra.domainId === null ? ALL : String(extra.domainId)"
              :items="scopeItems"
              class="w-44"
              @update:model-value="v => update(extra, { domainId: v === ALL ? null : Number(v) })"
            />
            <USwitch
              :model-value="extra.enabled"
              label="Enabled"
              @update:model-value="v => update(extra, { enabled: v })"
            />
            <UButton color="error" variant="ghost" icon="i-lucide-trash-2" aria-label="Delete" @click="remove(extra)" />
          </div>
        </div>
      </template>

      <ul class="space-y-2">
        <li v-for="p in extra.payloads" :key="p.uuid" class="flex items-center gap-3">
          <UCheckbox
            :model-value="!extra.excludedPayloadUuids.includes(p.uuid)"
            @update:model-value="v => togglePayload(extra, p.uuid, v)"
          />
          <span class="flex-1">{{ p.displayName }}</span>
          <UBadge variant="subtle" color="neutral">
            {{ shortType(p.type) }}
          </UBadge>
        </li>
      </ul>
    </UCard>
  </div>
</template>
