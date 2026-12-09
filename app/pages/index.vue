<script setup lang="ts">
const { data: profiles } = await useFetch('/api/profiles', {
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
          Each profile sets up one or more email addresses on iPhone, iPad or Mac. Only you can see them.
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
          Create one with your email addresses and their server settings, then download it on your device.
        </p>
        <UButton to="/profiles/new" icon="i-lucide-plus">
          Create your first profile
        </UButton>
      </div>
    </UCard>

    <template v-else>
      <ProfileCard v-for="p in profiles" :key="p.id" :profile="p" />
      <InstallInstructions />
      <p class="text-center text-xs text-muted">
        Passwords are never stored in a profile. The device asks for yours, or for a Google sign-in, when you install it.
      </p>
    </template>
  </div>
</template>
