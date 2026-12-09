<script setup lang="ts">
const { data: me } = await useMe()
</script>

<template>
  <div v-if="me" class="mx-auto max-w-xl space-y-6">
    <div>
      <h1 class="text-2xl font-semibold">
        Set up {{ me.user.email }}
      </h1>
      <p class="mt-1 text-muted">
        Install one profile to add your mail, calendar and contacts on iPhone, iPad or Mac.
      </p>
    </div>

    <UCard v-if="me.configured">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="font-medium">
            {{ me.accountDescription }}
          </p>
          <p class="text-sm text-muted">
            Your password is not in the file; the device asks for it during install.
          </p>
        </div>
        <UButton href="/api/profile" external icon="i-lucide-download" size="lg">
          Download profile
        </UButton>
      </div>
    </UCard>

    <UAlert
      v-else
      color="warning"
      variant="subtle"
      icon="i-lucide-circle-alert"
      :title="`${me.domain} is not set up yet`"
      description="Ask your administrator to add the server settings for this domain."
    />

    <div v-if="me.configured" class="grid gap-4 sm:grid-cols-2">
      <UCard>
        <template #header>
          <div class="flex items-center gap-2 font-medium">
            <UIcon name="i-lucide-smartphone" /> iPhone and iPad
          </div>
        </template>
        <ol class="list-decimal space-y-1 pl-4 text-sm text-muted">
          <li>Open this page in Safari and tap <b>Download profile</b>, then <b>Allow</b>.</li>
          <li>Open <b>Settings</b> and tap <b>Profile Downloaded</b>.</li>
          <li>Tap <b>Install</b> and enter your mail password when asked.</li>
        </ol>
      </UCard>
      <UCard>
        <template #header>
          <div class="flex items-center gap-2 font-medium">
            <UIcon name="i-lucide-laptop" /> Mac
          </div>
        </template>
        <ol class="list-decimal space-y-1 pl-4 text-sm text-muted">
          <li>Click <b>Download profile</b> and open the downloaded file.</li>
          <li>Open <b>System Settings → General → Device Management</b>.</li>
          <li>Double-click the profile, click <b>Install</b> and enter your mail password.</li>
        </ol>
      </UCard>
    </div>
  </div>
</template>
