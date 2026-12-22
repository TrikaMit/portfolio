import { useId, useMemo } from 'react'

// Inlined SVG keeps its own ids (clipPaths, gradients). When the same SVG is
// rendered more than once on a page, those ids clash: the HTML is invalid and
// url(#id) can resolve to the other copy. This suffixes every id, and every
// reference to it, with an id unique to this component instance.
export function useUniqueSvgIds(markup: string) {
  const suffix = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return useMemo(() => {
    const ids = [...markup.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])
    return ids.reduce(
      (out, id) =>
        out
          .replaceAll(`id="${id}"`, `id="${id}-${suffix}"`)
          .replaceAll(`url(#${id})`, `url(#${id}-${suffix})`)
          .replaceAll(`href="#${id}"`, `href="#${id}-${suffix}"`),
      markup,
    )
  }, [markup, suffix])
}
