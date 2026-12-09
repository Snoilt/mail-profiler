<script setup lang="ts">
definePageMeta({
  validate: route => /^\d+$/.test(String(route.params.id)),
})

const route = useRoute()
const toast = useToast()
const showError = useErrorToast()

const id = Number(route.params.id)
const { data: profile, refresh } = await useFetch(`/api/profiles/${id}`)
if (!profile.value) throw createError({ statusCode: 404, statusMessage: 'Profile not found', fatal: true })

const initial = toProfileInput(profile.value)
const saving = ref(false)

useHead({
  title: () => profile.value?.name,
})

async function save(data: ProfileOutput) {
  saving.value = true
  try {
    await $fetch(`/api/profiles/${id}`, { method: 'PUT', body: data })
    toast.add({ title: 'Saved', color: 'success' })
    await refresh()
  }
  catch (err) {
    showError('Could not save', err)
  }
  finally {
    saving.value = false
  }
}

async function remove() {
  // eslint-disable-next-line no-alert
  if (!confirm(`Delete "${profile.value?.name}"? Profiles already installed on devices stay there.`)) return
  try {
    await $fetch(`/api/profiles/${id}`, { method: 'DELETE' })
    await navigateTo('/')
  }
  catch (err) {
    showError('Could not delete', err)
  }
}
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-6">
    <PageHeader :title="profile?.name ?? ''" back="/">
      <template #actions>
        <UButton
          :href="profileDownloadUrl(id, { view: true })"
          target="_blank"
          external
          variant="ghost"
          color="neutral"
          icon="i-lucide-code"
        >
          View file
        </UButton>
      </template>
    </PageHeader>

    <ProfileForm :initial="initial" submit-label="Save" :saving="saving" @submit="save">
      <template #actions>
        <UButton color="error" variant="ghost" icon="i-lucide-trash-2" @click="remove">
          Delete
        </UButton>
      </template>
    </ProfileForm>

    <ProfileContents :profile-id="id" :accounts="profile?.accounts ?? []" />
  </div>
</template>
