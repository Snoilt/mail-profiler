<script setup lang="ts">
import type { PayloadSummary } from '#shared/profile'

const props = defineProps<{ profileId: number }>()

interface Extra {
  id: number
  name: string
  fileName: string
  enabled: boolean
  excludedPayloadUuids: string[]
  payloads: PayloadSummary[]
}

const toast = useToast()
const { data: extras, refresh } = await useFetch<Extra[]>(() => `/api/profiles/${props.profileId}/extras`, {
  default: () => [],
})

const file = ref<File | null>(null)
const uploading = ref(false)

async function upload() {
  if (!file.value) return
  uploading.value = true
  try {
    const body = new FormData()
    body.append('file', file.value)
    await $fetch(`/api/profiles/${props.profileId}/extras`, { method: 'POST', body })
    file.value = null
    await refresh()
  }
  catch (err: any) {
    toast.add({ title: 'Upload failed', description: err?.data?.statusMessage ?? err?.message, color: 'error' })
  }
  finally {
    uploading.value = false
  }
}

async function update(extra: Extra, patch: Partial<Pick<Extra, 'enabled' | 'excludedPayloadUuids'>>) {
  try {
    Object.assign(extra, await $fetch<Extra>(`/api/extras/${extra.id}`, { method: 'PATCH', body: patch }))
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
  if (!confirm(`Remove "${extra.name}" from this profile?`)) return
  await $fetch(`/api/extras/${extra.id}`, { method: 'DELETE' })
  await refresh()
}
</script>

<template>
  <UCard>
    <template #header>
      <p class="font-medium">
        Merge other profiles
      </p>
      <p class="text-sm text-muted">
        Upload existing <code>.mobileconfig</code> files, such as Wi-Fi, VPN or certificates. Their contents are added
        to this profile, so the device installs one file. Signed files work too.
      </p>
    </template>

    <div class="space-y-4">
      <form class="space-y-3" @submit.prevent="upload">
        <UFileUpload
          v-model="file"
          accept=".mobileconfig,application/x-apple-aspen-config"
          label="Drop a .mobileconfig here"
          description="Or click to choose a file (max 5 MB)"
          icon="i-lucide-file-up"
          class="min-h-28 w-full"
        />
        <div class="flex justify-end">
          <UButton type="submit" :disabled="!file" :loading="uploading" icon="i-lucide-upload">
            Upload
          </UButton>
        </div>
      </form>

      <div
        v-for="extra in extras"
        :key="extra.id"
        class="rounded-lg border border-default p-4"
        :class="{ 'opacity-60': !extra.enabled }"
      >
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <p class="truncate font-medium">
              {{ extra.name }}
            </p>
            <p class="truncate text-sm text-muted">
              {{ extra.fileName }}
            </p>
          </div>
          <div class="flex items-center gap-2">
            <USwitch :model-value="extra.enabled" aria-label="Include" @update:model-value="v => update(extra, { enabled: v })" />
            <UButton color="error" variant="ghost" icon="i-lucide-trash-2" aria-label="Remove" @click="remove(extra)" />
          </div>
        </div>
        <ul class="mt-3 space-y-2">
          <li v-for="p in extra.payloads" :key="p.uuid" class="flex items-center gap-3 text-sm">
            <UCheckbox
              :model-value="!extra.excludedPayloadUuids.includes(p.uuid)"
              @update:model-value="v => togglePayload(extra, p.uuid, v)"
            />
            <span class="flex-1">{{ p.displayName }}</span>
            <UBadge variant="subtle" color="neutral" size="sm">
              {{ p.type.replace(/^com\.apple\./, '') }}
            </UBadge>
          </li>
        </ul>
      </div>
    </div>
  </UCard>
</template>
