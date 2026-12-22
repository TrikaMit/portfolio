import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { hashTarget } from '@/lib/hash'

// BrowserRouter keeps the window's scroll offset across route changes, so a
// link clicked halfway down one page opened the next page halfway down. This
// owns scrolling for the whole site:
//
// - A new page (pathname changed by a link) opens at the top, or at its #hash when that element exists.
// - Back and forward put each history entry back where it was left.
// - Clicks on in-page #anchors are left to the browser, so they keep the
//   page's smooth scrolling and each section's scroll-margin-top.
//
// Offsets are kept per history entry in sessionStorage, so they survive a
// reload and a trip to another site and back. The map is updated every frame;
// storage is written on a short delay so a long scroll does not block on it.

const STORE = 'scroll-positions'
const PERSIST_DELAY_MS = 150

function readPositions(): Record<string, number> {
  try {
    return JSON.parse(sessionStorage.getItem(STORE) ?? '{}') as Record<string, number>
  } catch {
    return {}
  }
}

function writePositions(positions: Record<string, number>) {
  try {
    sessionStorage.setItem(STORE, JSON.stringify(positions))
  } catch {
    // Storage full or blocked: back/forward then opens at the top or the hash.
  }
}

function scrollToY(y: number) {
  window.scrollTo({ top: y, left: 0, behavior: 'instant' })
}

// The element a #hash names, scrolled into view. The resume opens a shared
// link with its stone centred; everything else lines up under the sticky bar
// through its CSS scroll-margin-top.
function scrollToHash(id: string) {
  const el = document.getElementById(id)
  if (!el) return false
  const block = el.closest('[data-scroll-center]') ? 'center' : 'start'
  el.scrollIntoView({ block, behavior: 'instant' })
  return true
}

export default function ScrollManager() {
  const location = useLocation()
  const navigationType = useNavigationType()
  // Entry keys repeat across fresh loads ("default"), so pair them with the URL.
  const entry = `${location.key} ${location.pathname}${location.search}${location.hash}`
  const keyRef = useRef(entry)
  const pathRef = useRef<string | null>(null)
  const positions = useRef<Record<string, number>>(readPositions())

  useLayoutEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  }, [])

  // Remember where each history entry was scrolled to, as it scrolls.
  useEffect(() => {
    let frame = 0
    let timer = 0
    const persistSoon = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        timer = 0
        writePositions(positions.current)
      }, PERSIST_DELAY_MS)
    }
    const remember = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        positions.current[keyRef.current] = window.scrollY
        persistSoon()
      })
    }
    // pagehide can discard the page before the delayed write, and before the
    // frame that would have recorded this last offset.
    const flush = () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
      timer = 0
      positions.current[keyRef.current] = window.scrollY
      writePositions(positions.current)
    }
    window.addEventListener('scroll', remember, { passive: true })
    window.addEventListener('pagehide', flush)
    return () => {
      flush()
      window.removeEventListener('scroll', remember)
      window.removeEventListener('pagehide', flush)
    }
  }, [])

  useLayoutEffect(() => {
    keyRef.current = entry
    const previousPath = pathRef.current
    pathRef.current = location.pathname
    const samePage = previousPath === location.pathname
    const saved = positions.current[entry]
    const hash = hashTarget()

    // Back/forward (or a reload) to an entry we have seen: put it back.
    if (navigationType === 'POP' && saved !== undefined) {
      scrollToY(saved)
      // Web fonts can change the page height after the first layout.
      void document.fonts?.ready.then(() => {
        if (keyRef.current === entry) scrollToY(saved)
      })
      return
    }

    // An in-page #anchor click: the browser has already scrolled.
    if (samePage) return

    if (hash && scrollToHash(hash)) {
      // Web fonts can move the target after the first layout.
      void document.fonts?.ready.then(() => {
        if (keyRef.current !== entry) return
        if (!scrollToHash(hash)) scrollToY(0)
      })
    } else {
      // An unknown hash has no element to land on. The router would otherwise
      // keep the previous page's offset, so the new page opens already scrolled.
      scrollToY(0)
    }
  }, [entry, location.pathname, navigationType])

  return null
}
