<script setup lang="ts">
import type { Domain } from '~~/server/db/schema'

definePageMeta({ middleware: 'admin' })

const { data: domains } = await useFetch<Domain[]>('/api/admin/domains', {
  default: () => [],
})

const previewEmail = ref('')
const preview = ref<string | null>(null)
const previewError = ref<string | null>(null)

async function loadPreview() {
  previewError.value = null
  preview.value = null
  try {
    preview.value = await $fetch<string>('/api/admin/preview', {
      query: { email: previewEmail.value },
      responseType: 'text',
    })
  }
  catch (err: any) {
    previewError.value = err?.data?.statusMessage ?? err?.statusMessage ?? 'Preview failed'
  }
}

function services(d: Domain) {
  const s: string[] = []
  if (d.mailType === 'imap') s.push('IMAP/SMTP')
  if (d.mailType === 'exchange') s.push('Exchange')
  if (d.caldavEnabled) s.push('CalDAV')
  if (d.carddavEnabled) s.push('CardDAV')
  return s
}
</script>

<template>
  <div class="space-y-8">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <h1 class="text-2xl font-semibold">
        Domains
      </h1>
      <div class="flex gap-2">
        <UButton to="/admin/uploads" variant="outline" color="neutral" icon="i-lucide-files">
          Uploaded profiles
        </UButton>
        <UButton to="/admin/domains/new" icon="i-lucide-plus">
          Add domain
        </UButton>
      </div>
    </div>

    <UCard v-if="!domains.length">
      <p class="text-muted">
        No domains yet. Add one with its server settings, and users with an address at that domain can download their profile.
      </p>
    </UCard>

    <div v-else class="divide-y divide-default rounded-lg border border-default">
      <NuxtLink
        v-for="d in domains"
        :key="d.id"
        :to="`/admin/domains/${d.id}`"
        class="flex items-center justify-between gap-4 p-4 hover:bg-elevated/50"
      >
        <div>
          <p class="font-medium">
            {{ d.domain }}
          </p>
          <p class="text-sm text-muted">
            {{ d.accountDescription }}
          </p>
        </div>
        <div class="flex flex-wrap justify-end gap-1">
          <UBadge v-for="s in services(d)" :key="s" variant="subtle" color="neutral">
            {{ s }}
          </UBadge>
        </div>
      </NuxtLink>
    </div>

    <UCard>
      <template #header>
        <p class="font-medium">
          Preview a profile
        </p>
        <p class="text-sm text-muted">
          See exactly what a given address would download.
        </p>
      </template>
      <form class="flex gap-2" @submit.prevent="loadPreview">
        <UInput v-model="previewEmail" type="email" placeholder="someone@example.com" class="flex-1" required />
        <UButton type="submit" variant="outline">
          Preview
        </UButton>
      </form>
      <UAlert v-if="previewError" class="mt-4" color="error" variant="subtle" :title="previewError" />
      <pre v-if="preview" class="mt-4 max-h-96 overflow-auto rounded bg-elevated p-3 text-xs">{{ preview }}</pre>
    </UCard>
  </div>
</template>
