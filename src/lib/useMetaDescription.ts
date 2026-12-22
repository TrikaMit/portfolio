import { useEffect } from 'react'

// index.html carries the one description tag, so link previews and crawlers
// that don't run JavaScript still read it. A page swaps its text in place
// rather than adding a second tag, and puts the old text back when it leaves.
export function useMetaDescription(content: string) {
  useEffect(() => {
    const tag = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (!tag) return
    const previous = tag.content
    tag.content = content
    return () => {
      tag.content = previous
    }
  }, [content])
}
