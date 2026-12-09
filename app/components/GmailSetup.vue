<script setup lang="ts">
const props = defineProps<{
  email: string
  downloadHref: string
}>()

// authuser picks the right Google account when several are signed in.
const account = computed(() => `authuser=${encodeURIComponent(props.email)}`)
const twoStepUrl = computed(() => `https://myaccount.google.com/signinoptions/twosv?${account.value}`)
const appPasswordUrl = computed(() => `https://myaccount.google.com/apppasswords?${account.value}`)

const step = ref(0)

const steps = [
  { title: 'Turn on 2-Step Verification', icon: 'i-lucide-shield-check' },
  { title: 'Create an app password', icon: 'i-lucide-key-round' },
  { title: 'Install the profile', icon: 'i-lucide-download' },
]

function stateOf(i: number) {
  if (i < step.value) return 'done'
  return i === step.value
    ? 'active'
    : 'todo'
}
</script>

<template>
  <div>
    <p class="mb-4 text-sm text-muted">
      Google doesn't let mail apps use your normal password. You'll create a separate app password just for this
      device; it takes about a minute.
    </p>

    <ol class="space-y-1">
      <li v-for="(s, i) in steps" :key="s.title" class="flex gap-4">
        <!-- Step marker and connecting line -->
        <div class="flex flex-col items-center">
          <button
            type="button"
            class="flex size-8 shrink-0 items-center justify-center rounded-full border text-sm font-medium transition"
            :class="{
              'border-primary bg-primary text-inverted': stateOf(i) === 'active',
              'border-primary text-primary': stateOf(i) === 'done',
              'border-default text-muted': stateOf(i) === 'todo',
            }"
            :aria-label="`Go to step ${i + 1}: ${s.title}`"
            @click="step = i"
          >
            <UIcon v-if="stateOf(i) === 'done'" name="i-lucide-check" class="size-4" />
            <span v-else>{{ i + 1 }}</span>
          </button>
          <div v-if="i < steps.length - 1" class="my-1 w-px flex-1 bg-(--ui-border)" />
        </div>

        <div class="flex-1 pb-6">
          <button
            type="button"
            class="mt-1 text-left font-medium"
            :class="stateOf(i) === 'todo' ? 'text-muted' : ''"
            @click="step = i"
          >
            {{ s.title }}
          </button>

          <!-- Step 1 -->
          <div v-if="i === 0 && step === 0" class="mt-3 space-y-3 text-sm">
            <p class="text-muted">
              App passwords only exist once 2-Step Verification is on. If it's already on, skip this step.
            </p>
            <div class="flex flex-wrap gap-2">
              <UButton :href="twoStepUrl" target="_blank" external icon="i-lucide-external-link">
                Open Google settings
              </UButton>
              <UButton variant="outline" color="neutral" @click="step = 1">
                It's on, continue
              </UButton>
            </div>
          </div>

          <!-- Step 2 -->
          <div v-if="i === 1 && step === 1" class="mt-3 space-y-3 text-sm">
            <ol class="list-decimal space-y-1 pl-4 text-muted">
              <li>Open the app passwords page and sign in if asked.</li>
              <li>Enter a name you'll recognize later, like <b>iPhone Mail</b>, and click <b>Create</b>.</li>
              <li>Copy the 16-letter password Google shows. Spaces don't matter.</li>
            </ol>
            <UAlert
              color="warning"
              variant="subtle"
              icon="i-lucide-eye-off"
              description="Google shows it only once. Keep that tab open until the profile is installed."
            />
            <div class="flex flex-wrap gap-2">
              <UButton :href="appPasswordUrl" target="_blank" external icon="i-lucide-external-link">
                Create app password
              </UButton>
              <UButton variant="outline" color="neutral" @click="step = 2">
                I've copied it
              </UButton>
            </div>
            <details class="text-muted">
              <summary class="cursor-pointer">
                The page says app passwords aren't available
              </summary>
              <p class="mt-2">
                Either 2-Step Verification is still off (go back to step 1), your account only uses security keys, or
                it is a work account whose administrator has turned app passwords off. In the last case, ask them.
              </p>
            </details>
          </div>

          <!-- Step 3 -->
          <div v-if="i === 2 && step === 2" class="mt-3 space-y-3 text-sm">
            <p class="text-muted">
              Download the profile and install it. When the device asks for a password,
              <b class="text-default">paste the app password</b>, not your Google password.
            </p>
            <UButton :href="downloadHref" external icon="i-lucide-download" size="lg">
              Download profile
            </UButton>
          </div>
        </div>
      </li>
    </ol>

    <p class="text-xs text-muted">
      You can delete the app password any time on the same Google page. Mail on this device then stops working;
      nothing else is affected.
    </p>
  </div>
</template>
