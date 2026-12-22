import trikaSvgRaw from '@/assets/trika.svg?raw'
import { useUniqueSvgIds } from '@/lib/useUniqueSvgIds'

// The finished signature, already written, for small places like the
// scrolled header. The animated one lives in SelfDrawingSignature.
const svgMarkup = trikaSvgRaw
  .replace(
    'width="2000" zoomAndPan="magnify" viewBox="0 0 1500 1499.999933" height="2000" preserveAspectRatio="xMidYMid meet"',
    'zoomAndPan="magnify" viewBox="152 560 1236 400" preserveAspectRatio="xMidYMid meet" style="display:block;width:100%;height:auto;overflow:visible"',
  )
  .replace(/<path /g, '<path fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" ')

export default function StillSignature({ className }: { className?: string }) {
  const markup = useUniqueSvgIds(svgMarkup)
  return <span className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: markup }} />
}
