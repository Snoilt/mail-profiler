<script setup lang="ts">
const props = defineProps<{ extra: ExtraProfileSummary }>()

const emit = defineEmits<{
  update: [patch: ExtraProfileUpdate]
  remove: []
}>()

function isIncluded(uuid: string) {
  return !props.extra.excludedPayloadUuids.includes(uuid)
}

function setIncluded(uuid: string, included: boolean | 'indeterminate') {
  const excluded = new Set(props.extra.excludedPayloadUuids)
  if (included === true) excluded.delete(uuid)
  else excluded.add(uuid)
  emit('update', {
    excludedPayloadUuids: [...excluded],
  })
}
</script>

<template>
  <div class="rounded-lg border border-default p-4" :class="{ 'opacity-60': !extra.enabled }">
    <div class="flex items-center justify-between gap-3">
      <div class="min-w-0">
        <p class="truncate font-medium">
          {{ extra.name }}
        </p>
        <p class="truncate text-sm text-muted">
          {{ extra.fileName }}
        </p>
      </div>
      <div class="flex items-center gap-2">
        <USwitch :model-value="extra.enabled" aria-label="Include" @update:model-value="v => emit('update', { enabled: v })" />
        <UButton color="error" variant="ghost" icon="i-lucide-trash-2" aria-label="Remove" @click="emit('remove')" />
      </div>
    </div>
    <ul class="mt-3 space-y-2">
      <li v-for="p in extra.payloads" :key="p.uuid" class="flex items-center gap-3 text-sm">
        <UCheckbox :model-value="isIncluded(p.uuid)" @update:model-value="v => setIncluded(p.uuid, v)" />
        <span class="flex-1">{{ p.displayName }}</span>
        <UBadge variant="subtle" color="neutral" size="sm">
          {{ p.type.replace(/^com\.apple\./, '') }}
        </UBadge>
      </li>
    </ul>
  </div>
</template>
