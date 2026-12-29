const TEXT_STORAGE_KEY = 'text'

export function saveText(text: string): void {
  localStorage.setItem(TEXT_STORAGE_KEY, JSON.stringify(text))
}

export function loadText(): string {
  const savedText = localStorage.getItem(TEXT_STORAGE_KEY)
  if (savedText === null) return ''

  try {
    const parsed: unknown = JSON.parse(savedText)
    return typeof parsed === 'string' ? parsed : ''
  } catch {
    // Keep text written by older versions of the app readable.
    return savedText
  }
}

export function clearText(): void {
  localStorage.removeItem(TEXT_STORAGE_KEY)
}
