import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { seedFrom } from '@/lib/seed'

// The river layer behind the resume. It is measured from the live layout: the
// start dot under the name, the centre and size of every stone, and the box
// of every block of text. From that it draws
//   - water: ripple arcs and short current lines around each stone, masked
//     out wherever text sits so no line ever crosses a word;
//   - the path: one smooth curve from stone to stone, revealed up to the
//     reading line as the visitor scrolls, with a small leaf drifting along
//     its leading edge;
//   - an arrival ripple that spreads from a stone when the path reaches it.
// Under reduced motion the path is fully drawn, the leaf is hidden and no
// ripple plays.

type Point = { id: string; x: number; y: number; w: number; h: number }
type Box = { x: number; y: number; w: number; h: number }
type Sample = { l: number; y: number }
type Vec = { x: number; y: number }
type Cubic = { p0: Vec; p1: Vec; p2: Vec; p3: Vec }

const READING_LINE = 0.58 // fraction of the viewport height
const EASE = 0.12

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const tenth = (n: number) => Math.round(n * 10) / 10

type Shore = { minX: number; maxX: number; side: -1 | 1; room: number }

/** The open ground beside a stone: the screen edge on one side, text on the other. */
function shore(p: Point, text: Box[], width: number): Shore {
  const pad = 10
  const y0 = p.y - Math.max(12, p.h * 0.35)
  const y1 = p.y + Math.max(18, p.h * 1.05)
  let minX = pad
  let maxX = Math.max(pad + 16, width - pad)
  for (const b of text) {
    if (b.y + b.h < y0 - 14 || b.y > y1 + 14) continue
    if (b.x >= p.x - 4) maxX = Math.min(maxX, b.x - 20)
    else minX = Math.max(minX, b.x + b.w + 20)
  }
  if (maxX - minX < 16) {
    const c = Math.min(width - pad, Math.max(pad, p.x))
    minX = c - 8
    maxX = c + 8
  }
  const left = p.x - minX
  const right = maxX - p.x
  const side: -1 | 1 = left >= right ? -1 : 1
  return { minX, maxX, side, room: side < 0 ? left : right }
}

function buildPath(points: Point[], text: Box[], width: number) {
  if (points.length < 2) return { d: '', cubics: [] as Cubic[] }
  const cubics: Cubic[] = []
  const v = (x: number, y: number): Vec => ({ x: tenth(x), y: tenth(y) })
  let d = `M${tenth(points[0].x).toFixed(1)} ${tenth(points[0].y).toFixed(1)}`
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    const dy = (b.y - a.y) * 0.55
    let p1: Vec
    let p2: Vec
    if (i === 1) {
      // From the dot under the name: run out sideways at the dot's height, above
      // the summary, then drop to the first stone, so the line never meets text.
      p1 = v(a.x + (b.x - a.x) * 0.55, a.y)
      p2 = v(b.x, a.y)
    } else if (Math.abs(b.x - a.x) < 80) {
      // Stones stacked in one margin (phones). Drift the line into the open
      // ground between them. A straight ruler, or a bow into the type, both read
      // as broken. Stones on opposite sides keep vertical tangents so the line
      // snakes across the page without leaving their x range.
      const mid = { id: '', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: 0, h: 24 }
      const sh = shore(mid, text, width)
      const bow = Math.min(16, Math.max(0, sh.room - 10))
      const cx = sh.side < 0 ? Math.max(sh.minX, mid.x - bow) : Math.min(sh.maxX, mid.x + bow)
      p1 = v(cx, a.y + dy)
      p2 = v(cx, b.y - dy)
    } else {
      p1 = v(a.x, a.y + dy)
      p2 = v(b.x, b.y - dy)
    }
    const cubic = { p0: v(a.x, a.y), p1, p2, p3: v(b.x, b.y) }
    cubics.push(cubic)
    d += ` C${cubic.p1.x.toFixed(1)} ${cubic.p1.y.toFixed(1)} ${cubic.p2.x.toFixed(1)} ${cubic.p2.y.toFixed(1)} ${cubic.p3.x.toFixed(1)} ${cubic.p3.y.toFixed(1)}`
  }
  return { d, cubics }
}

function cubicAt(c: Cubic, t: number): Vec {
  const u = 1 - t
  const uu = u * u
  const tt = t * t
  return {
    x: uu * u * c.p0.x + 3 * uu * t * c.p1.x + 3 * u * tt * c.p2.x + tt * t * c.p3.x,
    y: uu * u * c.p0.y + 3 * uu * t * c.p1.y + 3 * u * tt * c.p2.y + tt * t * c.p3.y,
  }
}

// One walk down the cubics. getPointAtLength starts from the beginning of the
// path on every call, so sampling every 12px was hundreds of full traversals
// and blocked the main thread for the whole window resize.
function sampleCubics(cubics: Cubic[]) {
  const samples: Sample[] = []
  if (!cubics.length) return samples
  let length = 0
  let maxY = -Infinity
  const add = (l: number, y: number) => {
    maxY = Math.max(maxY, y)
    samples.push({ l, y: maxY })
  }
  let prev = cubics[0].p0
  add(0, prev.y)
  for (const c of cubics) {
    const span =
      Math.hypot(c.p1.x - c.p0.x, c.p1.y - c.p0.y) +
      Math.hypot(c.p2.x - c.p1.x, c.p2.y - c.p1.y) +
      Math.hypot(c.p3.x - c.p2.x, c.p3.y - c.p2.y)
    const steps = Math.max(8, Math.round(span / 12))
    for (let i = 1; i <= steps; i++) {
      const p = cubicAt(c, i / steps)
      length += Math.hypot(p.x - prev.x, p.y - prev.y)
      prev = p
      add(length, p.y)
    }
  }
  return samples
}

function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number) {
  const x0 = cx + Math.cos(a0) * rx
  const y0 = cy + Math.sin(a0) * ry
  const x1 = cx + Math.cos(a1) * rx
  const y1 = cy + Math.sin(a1) * ry
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`
}

/**
 * Ripple arcs and a short current on the stone's open side.
 * The other side is either the screen edge or a text block. A line that runs
 * into either one is clipped mid-stroke, which is what made the river look
 * broken on a phone. Arcs stay in the open half so the whole stroke is visible
 * past the pebble, and 20px clear of type.
 */
function waterAround(p: Point, text: Box[], width: number) {
  const sh = shore(p, text, width)
  const r = rng(seedFrom(`water-${p.id}`))
  const paths: { d: string; o: number }[] = []
  const cy = p.y + p.h * 0.06
  // Each shore is drawn only when the whole arc fits past the pebble.
  // Phones usually have one open shore. Wide layouts often have two, and the
  // ripples then read as water around the stone rather than a mark on one side.
  const shores: Array<[-1 | 1, number]> = [
    [-1, p.x - sh.minX],
    [1, sh.maxX - p.x],
  ]
  for (const [side, room] of shores) {
    if (room < p.w / 2 + 8) continue
    const reach = room - 3
    const rx = Math.min(p.w * (0.78 + r() * 0.14), reach)
    const ry = Math.min(p.h * (0.9 + r() * 0.15), rx * 0.68)
    for (let k = 0; k < 3; k++) {
      const grow = 1 - k * 0.16
      // Left shore faces out through π; right shore faces out through 0.
      // The sweep stays under 180° so the minor arc is the one facing open water.
      const a0 = side < 0 ? Math.PI * (0.55 + r() * 0.04) : Math.PI * (-0.05 + r() * 0.04)
      const sweep = Math.PI * (0.42 + r() * 0.05)
      paths.push({
        d: arc(p.x, cy, rx * grow, Math.max(6, ry * grow), a0, a0 + sweep),
        o: 0.72 - k * 0.18,
      })
    }
    const edge = p.x + side * (p.w / 2 + 3)
    const spare = side < 0 ? edge - sh.minX : sh.maxX - edge
    if (spare > 12) {
      const len = Math.min(spare - 2, p.w * (0.45 + r() * 0.35))
      const y0 = cy + (r() - 0.45) * p.h * 0.7
      const q = len / 3
      const amp = 1.4 + r() * 1.8
      paths.push({
        d: `M${edge.toFixed(1)} ${y0.toFixed(1)} q${(side * q).toFixed(1)} ${(-amp).toFixed(1)} ${(side * 2 * q).toFixed(1)} 0 t${(side * q).toFixed(1)} ${(amp * 0.6).toFixed(1)}`,
        o: 0.4 + r() * 0.2,
      })
    }
  }
  return paths
}

export default function RiverPath({
  containerRef,
  startRef,
  stones,
  onActive,
}: {
  containerRef: RefObject<HTMLElement | null>
  startRef: RefObject<HTMLElement | null>
  stones: RefObject<Map<string, HTMLElement>>
  onActive: (id: string) => void
}) {
  const [geo, setGeo] = useState<{ w: number; h: number; d: string; points: Point[]; text: Box[] }>({
    w: 0,
    h: 0,
    d: '',
    points: [],
    text: [],
  })
  const [ripple, setRipple] = useState<{ key: number; p: Point } | null>(null)
  const trailRef = useRef<SVGPathElement>(null)
  const walkedRef = useRef<SVGPathElement>(null)
  const walkerRef = useRef<SVGGElement>(null)
  const samples = useRef<Sample[]>([])
  const cubicsRef = useRef<Cubic[]>([])
  const total = useRef(0)
  const current = useRef(0)
  const target = useRef(0)
  const raf = useRef(0)
  const activeId = useRef('')
  const onActiveRef = useRef(onActive)
  useEffect(() => {
    onActiveRef.current = onActive
  }, [onActive])

  const measure = useCallback(() => {
    const container = containerRef.current
    const start = startRef.current
    if (!container || !start) return
    const c = container.getBoundingClientRect()
    const box = (el: Element): Box => {
      const r = el.getBoundingClientRect()
      return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height }
    }
    const centre = (el: HTMLElement, id: string): Point => {
      const b = box(el)
      return { id, x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w, h: b.h }
    }
    const points = [centre(start, 'start')]
    stones.current.forEach((el, id) => points.push(centre(el, id)))
    points.sort((a, b) => a.y - b.y)
    const text = Array.from(container.querySelectorAll('[data-text]')).map(box)
    const built = buildPath(points, text, c.width)
    cubicsRef.current = built.cubics
    setGeo({ w: c.width, h: c.height, d: built.d, points, text })
  }, [containerRef, startRef, stones])

  // Re-measure whenever the layout can have moved. A passive effect, so the
  // parent's container ref and the hero's start ref are attached by now.
  useEffect(() => {
    measure()
    const container = containerRef.current
    if (!container) return
    const ro = new ResizeObserver(() => measure())
    ro.observe(container)
    document.fonts?.ready.then(() => measure())
    return () => ro.disconnect()
  }, [measure, containerRef])

  const apply = useCallback((l: number) => {
    const walked = walkedRef.current
    const trail = trailRef.current
    if (!walked || !trail) return
    walked.style.strokeDashoffset = String(total.current - l)
    const walker = walkerRef.current
    if (walker && total.current > 0) {
      const p = trail.getPointAtLength(l)
      const q = trail.getPointAtLength(Math.min(total.current, l + 2))
      const angle = l >= total.current - 1 ? 90 : (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI
      walker.setAttribute(
        'transform',
        `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${angle.toFixed(1)})`,
      )
    }
  }, [])

  const tick = useCallback(() => {
    const diff = target.current - current.current
    current.current = Math.abs(diff) < 0.5 ? target.current : current.current + diff * EASE
    apply(current.current)
    raf.current = current.current === target.current ? 0 : requestAnimationFrame(tick)
  }, [apply])

  const update = useCallback(
    (immediate = false) => {
      const container = containerRef.current
      const list = samples.current
      if (!container || list.length === 0) return
      const top = container.getBoundingClientRect().top
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      const line = window.innerHeight * READING_LINE - top
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

      // Length of path whose y has reached the reading line.
      let l = total.current
      if (!atBottom) {
        let lo = 0
        let hi = list.length - 1
        if (line <= list[0].y) l = 0
        else if (line < list[hi].y) {
          while (hi - lo > 1) {
            const mid = (lo + hi) >> 1
            if (list[mid].y < line) lo = mid
            else hi = mid
          }
          const a = list[lo]
          const b = list[hi]
          l = a.l + ((line - a.y) / Math.max(1, b.y - a.y)) * (b.l - a.l)
        }
      }

      // The stone nearest the middle of the viewport is the one you are on.
      const stops = geo.points.slice(1)
      if (stops.length) {
        const mid = window.innerHeight * 0.5 - top
        let best = stops[0]
        for (const p of stops) if (Math.abs(p.y - mid) < Math.abs(best.y - mid)) best = p
        if (atBottom) best = stops[stops.length - 1]
        if (best.id !== activeId.current) {
          const first = activeId.current === ''
          activeId.current = best.id
          onActiveRef.current(best.id)
          if (!first && !reduced) setRipple({ key: Date.now(), p: best })
        }
      }

      target.current = reduced ? total.current : l
      if (immediate || reduced) {
        current.current = target.current
        apply(current.current)
      } else if (!raf.current) {
        raf.current = requestAnimationFrame(tick)
      }
    },
    [apply, containerRef, geo.points, tick],
  )

  // Rebuild the scroll index whenever the geometry changes. Lengths are scaled
  // onto the browser's path length so the dash and the leaf, which still ask
  // the SVG for a point, stay in the same space as the samples.
  useLayoutEffect(() => {
    const trail = trailRef.current
    if (!trail || !geo.d) return
    const len = trail.getTotalLength()
    total.current = len
    const approx = sampleCubics(cubicsRef.current)
    const approxLen = approx.length ? approx[approx.length - 1].l : 0
    const scale = approxLen > 0 ? len / approxLen : 1
    samples.current = approx.map((s, i) => ({
      l: i === approx.length - 1 ? len : s.l * scale,
      y: s.y,
    }))
    if (walkedRef.current) walkedRef.current.style.strokeDasharray = `${len} ${len}`
    update(true)
  }, [geo.d, update])

  useEffect(() => {
    const onScroll = () => update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(raf.current)
      raf.current = 0
    }
  }, [update])

  if (!geo.d) return null

  return (
    <svg
      className="river-path"
      width={geo.w}
      height={geo.h}
      viewBox={`0 0 ${geo.w} ${geo.h}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <mask id="river-text-clear" maskUnits="userSpaceOnUse" x="0" y="0" width={geo.w} height={geo.h}>
          <rect width={geo.w} height={geo.h} fill="#fff" />
          {geo.text.map((b, i) => (
            <rect key={i} x={b.x - 20} y={b.y - 14} width={b.w + 40} height={b.h + 28} rx="16" fill="#000" />
          ))}
        </mask>
      </defs>

      <g mask="url(#river-text-clear)" fill="none" stroke="var(--color-water)" strokeLinecap="round">
        {geo.points.slice(1).map((p) =>
          waterAround(p, geo.text, geo.w).map((w, i) => (
            <path key={`${p.id}-${i}`} d={w.d} strokeOpacity={w.o} strokeWidth="1.1" />
          )),
        )}
      </g>

      <g mask="url(#river-text-clear)">
      <path
        ref={trailRef}
        d={geo.d}
        fill="none"
        stroke="var(--color-moss)"
        strokeOpacity="0.45"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="1 9"
      />
      <path
        ref={walkedRef}
        d={geo.d}
        fill="none"
        stroke="var(--color-moss)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx={geo.points[0].x} cy={geo.points[0].y} r="5" fill="var(--color-moss)" />

      {ripple &&
        (() => {
          const sh = shore(ripple.p, geo.text, geo.w)
          const rx = Math.min(ripple.p.w * 0.48, Math.max(6, sh.room * 0.4))
          return (
            <g key={ripple.key} transform={`translate(${ripple.p.x} ${ripple.p.y + ripple.p.h * 0.08})`}>
              {[0, 1, 2].map((i) => (
                <ellipse
                  key={i}
                  className="river-ripple"
                  rx={rx}
                  ry={rx * 0.7}
                  fill="none"
                  stroke="var(--color-water)"
                  strokeWidth="1.5"
                  style={{ animationDelay: `${i * 220}ms` }}
                />
              ))}
            </g>
          )
        })()}

      {/* A small leaf riding the leading edge of the path. */}
      <g ref={walkerRef} className="river-walker">
        <path d="M-8 0 C-4 -5 4 -5.5 9 0 C4 5.5 -4 5 -8 0Z" fill="var(--color-moss)" />
        <path d="M-8 0 L7 0" stroke="#e8eee6" strokeWidth="0.9" strokeLinecap="round" />
      </g>
      </g>
    </svg>
  )
}
