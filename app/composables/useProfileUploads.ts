/** A profile's uploaded .mobileconfig files, with the changes the pages make to them. */
export async function useProfileUploads(profileId: number) {
  const showError = useErrorToast()
  const { data: extras, refresh } = await useFetch<ExtraProfileSummary[]>(`/api/profiles/${profileId}/extras`, {
    default: () => [],
  })
  const saving = ref(false)

  async function update(extra: ExtraProfileSummary, patch: ExtraProfileUpdate) {
    saving.value = true
    try {
      const saved = await $fetch<ExtraProfileSummary>(`/api/extras/${extra.id}`, { method: 'PATCH', body: patch })
      // The fetched list is a shallow ref: replace the item so the page updates.
      extras.value = extras.value.map(e => e.id === saved.id
        ? saved
        : e)
    }
    catch (err) {
      showError('Could not save', err)
    }
    finally {
      saving.value = false
    }
  }

  /** Switches payloads of an upload on or off. */
  function setIncluded(extra: ExtraProfileSummary, uuids: string[], included: boolean) {
    const excluded = new Set(extra.excludedPayloadUuids)
    for (const uuid of uuids) {
      if (included) excluded.delete(uuid)
      else excluded.add(uuid)
    }
    return update(extra, {
      excludedPayloadUuids: [...excluded],
    })
  }

  /** Removes an upload from the profile after asking; true when it was removed. */
  async function remove(extra: ExtraProfileSummary): Promise<boolean> {
    // eslint-disable-next-line no-alert
    if (!confirm(`Remove "${extra.name}" from this profile? Everything it sets up is left out of the profile.`)) return false
    try {
      await $fetch(`/api/extras/${extra.id}`, { method: 'DELETE' })
      await refresh()
      return true
    }
    catch (err) {
      showError('Could not remove', err)
      return false
    }
  }

  return {
    extras,
    refresh,
    saving,
    update,
    setIncluded,
    remove,
  }
}
