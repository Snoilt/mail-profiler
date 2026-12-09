<template>
  <div class="grid gap-4 sm:grid-cols-2">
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
</template>
