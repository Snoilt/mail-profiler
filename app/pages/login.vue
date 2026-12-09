<script setup lang="ts">
import type { AuthFormField, FormSubmitEvent } from '@nuxt/ui'

const route = useRoute()
const showError = useErrorToast()

const { data: options } = await useFetch('/api/login-options', {
  default: () => ({ firstAccount: false, signUp: false }),
})

const mode = ref<'sign-in' | 'sign-up'>(options.value.firstAccount ? 'sign-up' : 'sign-in')
const loading = ref(false)

useHead({
  title: () => mode.value === 'sign-in'
    ? 'Sign in'
    : 'Create account',
})

const title = computed(() => {
  if (mode.value === 'sign-in') return 'Sign in'
  return options.value.firstAccount ? 'Create the first account' : 'Create an account'
})
const description = computed(() => options.value.firstAccount
  ? 'Nobody has signed up yet. The account you create now is the first one.'
  : undefined)

const fields = computed<AuthFormField[]>(() => [
  ...(mode.value === 'sign-up'
    ? [
        {
          name: 'name',
          type: 'text' as const,
          label: 'Name',
          required: true,
          autocomplete: 'name',
        },
      ]
    : []),
  {
    name: 'email',
    type: 'email',
    label: 'Email',
    required: true,
    autocomplete: 'username',
  },
  {
    name: 'password',
    type: 'password',
    label: 'Password',
    required: true,
    autocomplete: mode.value === 'sign-in'
      ? 'current-password'
      : 'new-password',
    ...(mode.value === 'sign-up'
      ? { help: 'At least 10 characters.' }
      : {}),
  },
])

interface Credentials { name?: string, email: string, password: string }

async function submit(event: FormSubmitEvent<Credentials>) {
  loading.value = true
  try {
    const { name, email, password } = event.data
    if (mode.value === 'sign-in') {
      await $fetch('/api/auth/sign-in/email', {
        method: 'POST',
        body: { email, password },
      })
    }
    else {
      await $fetch('/api/auth/sign-up/email', {
        method: 'POST',
        body: { name, email, password },
      })
    }
    await loadMe()
    await navigateTo(safeRedirect(route.query.redirect))
  }
  catch (err) {
    showError(mode.value === 'sign-in'
      ? 'Could not sign in'
      : 'Could not create the account', err)
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-sm">
    <UPageCard>
      <UAuthForm
        :key="mode"
        icon="i-lucide-lock"
        :title="title"
        :description="description"
        :fields="fields"
        :loading="loading"
        :submit="{ label: mode === 'sign-in' ? 'Sign in' : 'Create account', block: true }"
        @submit="submit"
      />
      <p v-if="options.signUp && !options.firstAccount" class="text-center text-sm text-muted">
        <template v-if="mode === 'sign-in'">
          No account yet?
          <ULink as="button" class="text-primary" @click="mode = 'sign-up'">
            Create one
          </ULink>
        </template>
        <template v-else>
          Already have one?
          <ULink as="button" class="text-primary" @click="mode = 'sign-in'">
            Sign in
          </ULink>
        </template>
      </p>
    </UPageCard>
  </div>
</template>
