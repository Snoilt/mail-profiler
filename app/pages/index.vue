<script setup lang="ts">
const { data: profiles } = await useFetch<ProfileSummary[]>('/api/profiles', {
  default: () => [],
})
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold">
          Your profiles
        </h1>
        <p class="mt-1 text-muted">
          Each profile sets up one email address on iPhone, iPad or Mac. Only you can see them.
        </p>
      </div>
      <UButton to="/profiles/new" icon="i-lucide-plus">
        New profile
      </UButton>
    </div>

    <UCard v-if="!profiles.length">
      <div class="flex flex-col items-center gap-3 py-6 text-center">
        <UIcon name="i-lucide-mail-plus" class="size-10 text-muted" />
        <p class="font-medium">
          No profiles yet
        </p>
        <p class="max-w-sm text-sm text-muted">
          Create one with an email address and its server settings, then download it on your device.
        </p>
        <UButton to="/profiles/new" icon="i-lucide-plus">
          Create your first profile
        </UButton>
      </div>
    </UCard>

    <ProfileCard v-for="p in profiles" :key="p.id" :profile="p" />

    <div v-if="profiles.length" class="grid gap-4 sm:grid-cols-2">
      <UCard>
        <template #header>
          <div class="flex items-center gap-2 font-medium">
            <UIcon name="i-lucide-smartphone" /> iPhone and iPad
          </div>
        </template>
        <ol class="list-decimal space-y-1 pl-4 text-sm text-muted">
          <li>Open this page in Safari and tap <b>Download</b>, then <b>Allow</b>.</li>
          <li>Open <b>Settings</b> and tap <b>Profile Downloaded</b>.</li>
          <li>Tap <b>Install</b> and enter the account's password when asked.</li>
        </ol>
      </UCard>
      <UCard>
        <template #header>
          <div class="flex items-center gap-2 font-medium">
            <UIcon name="i-lucide-laptop" /> Mac
          </div>
        </template>
        <ol class="list-decimal space-y-1 pl-4 text-sm text-muted">
          <li>Click <b>Download</b> and open the downloaded file.</li>
          <li>Open <b>System Settings → General → Device Management</b>.</li>
          <li>Double-click the profile, click <b>Install</b> and enter the account's password.</li>
        </ol>
      </UCard>
    </div>
    <p v-if="profiles.length" class="text-center text-xs text-muted">
      Passwords are never stored in a profile. For Gmail, use an app password; <b>Set up</b> shows how.
    </p>
  </div>
</template>
