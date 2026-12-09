<script setup lang="ts">
const me = useMe()
</script>

<template>
  <div>
    <header class="border-b border-default">
      <UContainer class="flex h-14 items-center justify-between gap-4">
        <NuxtLink to="/" class="flex items-center gap-2 font-semibold">
          <UIcon name="i-lucide-mail-check" class="size-5 text-primary" />
          Mail Profiler
        </NuxtLink>
        <div v-if="me" class="flex items-center gap-3">
          <span class="hidden text-sm text-muted sm:inline">{{ me.user.email }}</span>
          <UButton
            v-if="me.canSignOut"
            color="neutral"
            variant="ghost"
            size="sm"
            icon="i-lucide-log-out"
            aria-label="Sign out"
            @click="signOut"
          />
        </div>
      </UContainer>
    </header>

    <UContainer class="py-8">
      <slot />
    </UContainer>
  </div>
</template>
