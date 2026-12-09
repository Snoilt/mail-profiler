<script setup lang="ts">
definePageMeta({
  validate: route => /^\d+$/.test(String(route.params.id)),
})

const route = useRoute()
const toast = useToast()
const showError = useErrorToast()
const { data: me } = await useMe()

const profileId = Number(route.params.id)
const { data: profile } = await useFetch(`/api/profiles/${profileId}`)
if (!profile.value) throw createError({ statusCode: 404, statusMessage: 'Profile not found', fatal: true })

useHead({ title: 'Add email address' })

// The sender name is usually the same for every address of a profile.
const initial = defaultAccountInput(profile.value.accounts[0]?.senderName ?? me.value?.user.name ?? '')
const saving = ref(false)
const back = `/profiles/${profileId}`

async function create(data: AccountOutput) {
  saving.value = true
  try {
    await $fetch(`/api/profiles/${profileId}/accounts`, { method: 'POST', body: data })
    toast.add({ title: `${data.email} added`, color: 'success' })
    await navigateTo(back)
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
    <PageHeader title="Add email address" :back="back" />
    <p class="text-muted">
      In <span class="font-medium text-default">{{ profile?.name }}</span>
    </p>
    <ProfileAccountForm :initial="initial" submit-label="Add address" :saving="saving" @submit="create" />
  </div>
</template>
