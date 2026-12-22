import { useEffect, useRef } from 'react'
import trikaSvgRaw from '@/assets/trika.svg?raw'
import styles from './SelfDrawingSignature.module.css'
import { useUniqueSvgIds } from '@/lib/useUniqueSvgIds'

// Crop the source canvas down to the drawn glyphs and drop the fixed
// pixel size so the markup scales responsively via CSS instead.
const svgMarkup = trikaSvgRaw.replace(
  'width="2000" zoomAndPan="magnify" viewBox="0 0 1500 1499.999933" height="2000" preserveAspectRatio="xMidYMid meet"',
  'zoomAndPan="magnify" viewBox="152 560 1236 400" preserveAspectRatio="xMidYMid meet"',
)

export default function SelfDrawingSignature({ className }: { className?: string }) {
  const markup = useUniqueSvgIds(svgMarkup)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const paths = Array.from(container.querySelectorAll('path'))
    paths.forEach((path, i) => {
      path.style.setProperty('--len', `${path.getTotalLength()}`)
      path.style.setProperty('--i', `${i}`)
    })

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        container.classList.add(styles.draw)
        observer.disconnect()
      },
      { threshold: 0.3 },
    )
    observer.observe(container)

    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={containerRef}
      className={[styles.signature, className].filter(Boolean).join(' ')}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  )
}
