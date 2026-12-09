<script setup lang="ts">
const props = defineProps<{ profile: ProfileSummary }>()

const downloadHref = computed(() => `/api/profiles/${props.profile.id}/download`)
const showGuide = ref(false)
</script>

<template>
  <UCard>
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="min-w-0">
        <p class="truncate font-medium">
          {{ profile.name }}
        </p>
        <p class="truncate text-sm text-muted">
          {{ profile.email }}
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
        <UButton
          v-if="profile.provider === 'gmail'"
          :icon="showGuide ? 'i-lucide-chevron-up' : 'i-lucide-download'"
          @click="showGuide = !showGuide"
        >
          Set up
        </UButton>
        <UButton v-else :href="downloadHref" external icon="i-lucide-download">
          Download
        </UButton>
      </div>
    </div>

    <div v-if="showGuide" class="mt-6 border-t border-default pt-6">
      <GmailSetup :email="profile.email" :download-href="downloadHref" />
    </div>
  </UCard>
</template>
