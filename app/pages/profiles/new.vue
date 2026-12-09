<script setup lang="ts">
const toast = useToast()
const showError = useErrorToast()

useHead({ title: 'New profile' })

const initial = defaultProfileInput()
const saving = ref(false)

async function create(data: ProfileOutput) {
  saving.value = true
  try {
    const saved = await $fetch('/api/profiles', { method: 'POST', body: data })
    toast.add({ title: 'Profile created', description: 'Now add its first email address.', color: 'success' })
    await navigateTo(`/profiles/${saved.id}/accounts/new`)
  }
  catch (err) {
    showError('Could not save', err)
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-6">
    <PageHeader title="New profile" back="/" />
    <p class="text-muted">
      A profile is the one file you install on a device. Name it here; you add its email addresses next.
    </p>
    <ProfileForm :initial="initial" submit-label="Continue" :saving="saving" @submit="create" />
  </div>
</template>
