// The element id named by the URL hash. A malformed escape such as "#%E0"
// makes decodeURIComponent throw, which would unmount the whole app, so fall
// back to the raw text.
export function hashTarget(): string {
  const raw = window.location.hash.slice(1)
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}
