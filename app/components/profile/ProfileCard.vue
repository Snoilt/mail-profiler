<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

const props = defineProps<{ profile: ProfileSummary }>()

const downloadHref = computed(() => profileDownloadUrl(props.profile.id))

/** With several addresses, each can also be downloaded as a profile of its own. */
const downloadItems = computed<DropdownMenuItem[][]>(() => [
  [
    {
      label: 'Whole profile',
      description: 'Everything in it, uploads included',
      icon: 'i-lucide-package',
      href: downloadHref.value,
      external: true,
    },
  ],
  props.profile.accounts.map(a => ({
    label: a.email,
    description: 'Just this address',
    icon: 'i-lucide-mail',
    href: accountDownloadUrl(a.id),
    external: true,
  })),
])
</script>

<template>
  <UCard>
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="min-w-0">
        <p class="truncate font-medium">
          {{ profile.name }}
        </p>
        <p class="truncate text-sm text-muted">
          {{ profile.emails.length ? profile.emails.join(', ') : 'No email addresses yet' }}
        </p>
        <div class="mt-2 flex flex-wrap gap-1">
          <UBadge v-for="s in profile.services" :key="s" variant="subtle" color="neutral" size="sm">
            {{ s }}
          </UBadge>
        </div>
      </div>
      <div class="flex shrink-0 gap-2">
        <UButton :to="`/profiles/${profile.id}`" variant="outline" color="neutral" icon="i-lucide-pencil">
          Edit
        </UButton>
        <UDropdownMenu v-if="profile.accounts.length > 1" :items="downloadItems" :content="{ align: 'end' }">
          <UButton icon="i-lucide-download" trailing-icon="i-lucide-chevron-down">
            Download
          </UButton>
        </UDropdownMenu>
        <UButton v-else :href="downloadHref" external icon="i-lucide-download">
          Download
        </UButton>
      </div>
    </div>
  </UCard>
</template>
