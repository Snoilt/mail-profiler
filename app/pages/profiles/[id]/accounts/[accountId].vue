<script setup lang="ts">
definePageMeta({
  validate: route => /^\d+$/.test(String(route.params.id)) && /^\d+$/.test(String(route.params.accountId)),
})

const route = useRoute()
const toast = useToast()
const showError = useErrorToast()

const profileId = Number(route.params.id)
const accountId = Number(route.params.accountId)
const { data: account } = await useFetch(`/api/accounts/${accountId}`)
if (!account.value || account.value.profileId !== profileId) {
  throw createError({ statusCode: 404, statusMessage: 'Email address not found', fatal: true })
}

useHead({
  title: () => account.value?.email,
})

const initial = toAccountInput(account.value)
const saving = ref(false)
const back = `/profiles/${profileId}`

async function save(data: AccountOutput) {
  saving.value = true
  try {
    await $fetch(`/api/accounts/${accountId}`, { method: 'PUT', body: data })
    toast.add({ title: 'Saved', color: 'success' })
    await navigateTo(back)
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
  if (!confirm(`Remove ${account.value?.email} from this profile? Devices that already installed it keep it until they install the profile again.`)) return
  try {
    await $fetch(`/api/accounts/${accountId}`, { method: 'DELETE' })
    await navigateTo(back)
  }
  catch (err) {
    showError('Could not remove', err)
  }
}
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-6">
    <PageHeader :title="account?.email ?? ''" :back="back">
      <template #actions>
        <UButton :href="accountDownloadUrl(accountId)" external icon="i-lucide-download">
          Download
        </UButton>
      </template>
    </PageHeader>
    <ProfileAccountForm :initial="initial" submit-label="Save" :saving="saving" @submit="save">
      <template #actions>
        <UButton color="error" variant="ghost" icon="i-lucide-trash-2" @click="remove">
          Remove address
        </UButton>
      </template>
    </ProfileAccountForm>
  </div>
</template>
