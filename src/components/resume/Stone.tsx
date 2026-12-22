import { useId, useMemo, type CSSProperties } from 'react'

// A water-worn river stone: a closed Catmull-Rom curve through jittered points
// on a flattened ellipse, with matte grain, soft mottling, a wet darker
// underside and, on some stones, a patch of moss. Deterministic per seed, so a
// stone keeps its shape and colour across renders and visits.

type Tone = { light: string; dark: string; grain: string }

const TONES: Tone[] = [
  { light: '#dde2db', dark: '#9aa49c', grain: '#5f6b61' }, // moss-tinged grey
  { light: '#e6dccd', dark: '#b29f86', grain: '#7a6a55' }, // warm sandstone
  { light: '#c9cfd2', dark: '#7b878d', grain: '#4c575d' }, // wet slate
  { light: '#e4e3de', dark: '#a8a69f', grain: '#6e6c66' }, // speckled granite
  { light: '#d6dcd8', dark: '#8f9c97', grain: '#56625d' }, // blue-green river grey
]

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function closedCurve(pts: (readonly [number, number])[]) {
  const n = pts.length
  const at = (i: number) => pts[(i + n) % n]
  let d = `M${at(0)[0].toFixed(1)} ${at(0)[1].toFixed(1)}`
  for (let i = 0; i < n; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return `${d}Z`
}

function blob(
  r: () => number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  n: number,
  jitter: number,
  flat: number,
) {
  const phase = r() * Math.PI * 2
  return closedCurve(
    Array.from({ length: n }, (_, i) => {
      const ang = phase + (i / n) * Math.PI * 2
      const k = 1 - jitter / 2 + r() * jitter
      const sin = Math.sin(ang)
      return [cx + Math.cos(ang) * rx * k, cy + sin * ry * k * (sin > 0 ? flat : 1)] as const
    }),
  )
}

export default function Stone({
  seed,
  width = 160,
  height = 112,
  className,
  style,
}: {
  seed: number
  width?: number
  height?: number
  className?: string
  style?: CSSProperties
}) {
  const uid = `stone${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const tone = TONES[seed % TONES.length]
  const { body, moss } = useMemo(() => {
    const r = rng(seed)
    const flat = 0.78 + r() * 0.16
    const bodyPath = blob(r, width / 2, height / 2, (width / 2) * 0.9, (height / 2) * 0.84, 9, 0.2, flat)
    // About a third of the stones carry moss on their upper shoulder.
    const mossPath =
      r() < 0.38
        ? blob(
            r,
            width * (0.32 + r() * 0.3),
            height * (0.28 + r() * 0.1),
            width * (0.12 + r() * 0.08),
            height * 0.1,
            8,
            0.6,
            1,
          )
        : null
    return { body: bodyPath, moss: mossPath }
  }, [seed, width, height])

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className={className}
      style={style}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={`${uid}g`} cx="40%" cy="30%" r="80%">
          <stop offset="0" stopColor={tone.light} />
          <stop offset="1" stopColor={tone.dark} />
        </radialGradient>
        <linearGradient id={`${uid}w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.5" stopColor="#2f3d35" stopOpacity="0" />
          <stop offset="1" stopColor="#2f3d35" stopOpacity="0.3" />
        </linearGradient>
        <clipPath id={`${uid}c`}>
          <path d={body} />
        </clipPath>
        <filter id={`${uid}n`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed % 97} />
          <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 1.3" />
        </filter>
        <filter id={`${uid}m`} x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.035"
            numOctaves="2"
            seed={(seed >> 4) % 97}
          />
          <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 -0.3" />
        </filter>
        <filter id={`${uid}r`} x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.18" numOctaves="2" seed={(seed >> 8) % 97} result="t" />
          <feDisplacementMap in="SourceGraphic" in2="t" scale="9" xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation="0.8" />
        </filter>
      </defs>
      <path d={body} fill={`url(#${uid}g)`} />
      <g clipPath={`url(#${uid}c)`}>
        <rect width={width} height={height} fill={tone.grain} filter={`url(#${uid}m)`} opacity="0.28" />
        <rect width={width} height={height} fill={tone.grain} filter={`url(#${uid}n)`} opacity="0.22" />
        <rect width={width} height={height} fill={`url(#${uid}w)`} />
        {moss && <path d={moss} fill="#6f8a5e" opacity="0.6" filter={`url(#${uid}r)`} />}
      </g>
    </svg>
  )
}
