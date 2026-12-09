/** Shows a failed request as an error toast. */
export function useErrorToast() {
  const toast = useToast()
  return (title: string, err: unknown) => {
    toast.add({
      title,
      description: errorMessage(err),
      color: 'error',
    })
  }
}
