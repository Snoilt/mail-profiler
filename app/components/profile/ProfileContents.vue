<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

interface AccountRow {
  id: number
  email: string
  description: string | null
  mailType: MailType
  caldavEnabled: boolean
  carddavEnabled: boolean
}

const props = defineProps<{
  profileId: number
  accounts: AccountRow[]
}>()

const showError = useErrorToast()
const toast = useToast()

const mailLabels: Record<MailType, string | null> = {
  imap: 'IMAP/SMTP',
  exchange: 'Exchange',
  google: 'Google account',
  none: null,
}

function services(a: AccountRow): string[] {
  return [
    mailLabels[a.mailType],
    a.caldavEnabled ? 'Calendar' : null,
    a.carddavEnabled ? 'Contacts' : null,
  ].filter((s): s is string => !!s)
}

// Uploaded .mobileconfig files merged into this profile.
const { extras, refresh } = await useProfileUploads(props.profileId)

const uploaded = computed(() => uploadedAddresses(extras.value))
const files = computed(() => uploadsToList(extras.value))

/** What a listed file sets up besides addresses, e.g. "Wi-Fi", "Certificate". */
function fileServices(extra: ExtraProfileSummary): string[] {
  const labels = extra.payloads
    .filter(p => !p.email && !extra.excludedPayloadUuids.includes(p.uuid))
    .map(p => payloadLabel(p).label)
  return [
    ...new Set(labels),
  ]
}

const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const uploading = ref(false)

const addItems: DropdownMenuItem[] = [
  {
    label: 'Email address',
    description: 'Mail, calendar and contacts',
    icon: 'i-lucide-mail-plus',
    to: `/profiles/${props.profileId}/accounts/new`,
  },
  {
    label: 'Upload .mobileconfig',
    description: 'Wi-Fi, VPN, certificates… (max 5 MB)',
    icon: 'i-lucide-file-up',
    onSelect: () => fileInput.value?.click(),
  },
]

async function upload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  uploading.value = true
  try {
    const body = new FormData()
    body.append('file', file)
    const saved = await $fetch<ExtraProfileSummary>(`/api/profiles/${props.profileId}/extras`, { method: 'POST', body })
    toast.add({ title: `${saved.name} added`, color: 'success' })
    await refresh()
  }
  catch (err) {
    showError('Upload failed', err)
  }
  finally {
    uploading.value = false
  }
}
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex items-center justify-between gap-2">
        <div>
          <p class="font-medium">
            In this profile
          </p>
          <p class="text-sm text-muted">
            Everything this profile sets up: your email addresses and what uploaded <code>.mobileconfig</code> files add.
          </p>
        </div>
        <UDropdownMenu :items="addItems" :content="{ align: 'end' }">
          <UButton icon="i-lucide-plus" trailing-icon="i-lucide-chevron-down" size="sm" :loading="uploading">
            Add
          </UButton>
        </UDropdownMenu>
        <input
          ref="fileInput"
          type="file"
          accept=".mobileconfig,application/x-apple-aspen-config"
          class="hidden"
          @change="upload"
        >
      </div>
    </template>

    <p v-if="!accounts.length && !extras.length" class="text-sm text-muted">
      Nothing here yet. Add an email address, or upload a <code>.mobileconfig</code> to merge in.
    </p>

    <div v-else class="space-y-6">
      <ul class="-my-2 divide-y divide-default">
        <li v-for="a in accounts" :key="a.id" class="flex items-center gap-1">
          <NuxtLink
            :to="`/profiles/${profileId}/accounts/${a.id}`"
            class="-ml-2 flex min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-3 hover:bg-elevated"
          >
            <UIcon name="i-lucide-mail" class="size-5 shrink-0 text-muted" />
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">
                {{ a.email }}
              </p>
              <div class="mt-1 flex flex-wrap gap-1">
                <UBadge v-if="a.description && a.description !== a.email" variant="outline" color="neutral" size="sm">
                  {{ a.description }}
                </UBadge>
                <UBadge v-for="s in services(a)" :key="s" variant="subtle" color="neutral" size="sm">
                  {{ s }}
                </UBadge>
              </div>
            </div>
            <UIcon name="i-lucide-chevron-right" class="size-5 shrink-0 text-muted" />
          </NuxtLink>
          <UTooltip text="Download just this address">
            <UButton
              :href="accountDownloadUrl(a.id)"
              external
              variant="ghost"
              color="neutral"
              icon="i-lucide-download"
              :aria-label="`Download a profile with just ${a.email}`"
            />
          </UTooltip>
        </li>
        <li v-for="row in uploaded" :key="`${row.extra.id}:${row.email}`">
          <NuxtLink
            :to="uploadedAddressUrl(profileId, row)"
            class="-mx-2 flex items-center gap-3 rounded-md px-2 py-3 hover:bg-elevated"
            :class="{ 'opacity-60': !row.services.length }"
          >
            <UIcon name="i-lucide-mail" class="size-5 shrink-0 text-muted" />
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">
                {{ row.email }}
              </p>
              <div class="mt-1 flex flex-wrap gap-1">
                <UBadge variant="subtle" color="primary" size="sm" icon="i-lucide-file-cog">
                  .mobileconfig
                </UBadge>
                <UBadge v-for="s in row.services" :key="s" variant="subtle" color="neutral" size="sm">
                  {{ s }}
                </UBadge>
                <UBadge v-if="!row.services.length" variant="subtle" color="neutral" size="sm">
                  Switched off
                </UBadge>
              </div>
            </div>
            <UIcon name="i-lucide-chevron-right" class="size-5 shrink-0 text-muted" />
          </NuxtLink>
        </li>
        <li v-for="extra in files" :key="extra.id">
          <NuxtLink
            :to="uploadUrl(profileId, extra)"
            class="-mx-2 flex items-center gap-3 rounded-md px-2 py-3 hover:bg-elevated"
            :class="{ 'opacity-60': !extra.enabled }"
          >
            <UIcon name="i-lucide-file-cog" class="size-5 shrink-0 text-muted" />
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">
                {{ extra.name }}
              </p>
              <div class="mt-1 flex flex-wrap gap-1">
                <UBadge variant="subtle" color="primary" size="sm" icon="i-lucide-file-cog">
                  .mobileconfig
                </UBadge>
                <template v-if="extra.enabled">
                  <UBadge v-for="s in fileServices(extra)" :key="s" variant="subtle" color="neutral" size="sm">
                    {{ s }}
                  </UBadge>
                </template>
                <UBadge v-else variant="subtle" color="neutral" size="sm">
                  Switched off
                </UBadge>
              </div>
            </div>
            <UIcon name="i-lucide-chevron-right" class="size-5 shrink-0 text-muted" />
          </NuxtLink>
        </li>
      </ul>
    </div>
  </UCard>
</template>
