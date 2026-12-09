<script setup lang="ts">
const { data: me, error } = await useMe()

useHead({ title: 'Mail Profiler' })
</script>

<template>
  <UApp>
    <header class="border-b border-default">
      <UContainer class="flex h-14 items-center justify-between gap-4">
        <NuxtLink to="/" class="flex items-center gap-2 font-semibold">
          <UIcon name="i-lucide-mail-check" class="size-5 text-primary" />
          Mail Profiler
        </NuxtLink>
        <div v-if="me" class="flex items-center gap-2">
          <UButton v-if="me.user.isAdmin" to="/admin" variant="ghost" color="neutral" icon="i-lucide-settings">
            Admin
          </UButton>
          <span class="hidden text-sm text-muted sm:inline">{{ me.user.email }}</span>
        </div>
      </UContainer>
    </header>

    <UContainer class="py-8">
      <UAlert
        v-if="error"
        color="error"
        variant="subtle"
        icon="i-lucide-shield-alert"
        title="Not signed in"
        description="This app only works when opened through Pangolin. Open it from your Pangolin URL and sign in there."
      />
      <NuxtPage v-else />
    </UContainer>
  </UApp>
</template>
