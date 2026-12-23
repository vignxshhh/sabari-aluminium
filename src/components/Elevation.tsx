import type { ReactNode } from 'react'
import { type ElevationKind, elevationKind, paneCount, typicalSize } from '@/domain/elevation'
import { cn } from '@/lib/cn'

interface ElevationProps {
  kind: ElevationKind
  track?: string
  widthIn: number
  heightIn: number
  /** The space to fill, in pixels. */
  box: number
  /** The longest side, in inches, that fills the space. Drawings that share it can be compared by eye. */
  largest?: number
  className?: string
}

/** A front view of a window or door drawn to scale, so a wrongly typed size is easy to notice. */
export function Elevation({ kind, track = '', widthIn, heightIn, box, largest = 0, className }: ElevationProps) {
  if (!(widthIn > 0 && heightIn > 0)) {
    return (
      <svg width={box} height={box * 0.75} className={cn('text-input', className)} aria-hidden>
        <rect x={1} y={1} width={box - 2} height={box * 0.75 - 2} rx={2} fill="none" stroke="currentColor" strokeDasharray="4 3" />
      </svg>
    )
  }
  const scale = box / Math.max(largest, widthIn, heightIn)
  const w = Math.max(5, widthIn * scale)
  const h = Math.max(5, heightIn * scale)
  // The frame gets thinner when there is little room.
  const f = Math.min(3, w / 6, h / 6)
  const panes = paneCount(kind, track, widthIn, heightIn)
  const each = (w - 2 * f) / panes
  const inside = Array.from({ length: panes }, (_, index) => f + index * each)
  const middle = h / 2
  const roomy = each > 9 && h > 14

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className={cn('overflow-visible text-brand', className)} fill="none" stroke="currentColor" strokeWidth={1} aria-hidden>
      <rect x={0.5} y={0.5} width={w - 1} height={h - 1} rx={1} className="fill-card" />
      {kind !== 'frame' && <rect x={f} y={f} width={w - 2 * f} height={h - 2 * f} fill="currentColor" fillOpacity={0.09} strokeWidth={0.8} />}
      {inside.slice(1).map((x) => (
        <path key={x} d={kind === 'sliding' ? `M${x - 1.2} ${f}V${h - f}M${x + 1.2} ${f}V${h - f}` : `M${x} ${f}V${h - f}`} />
      ))}
      <g strokeWidth={0.8} strokeOpacity={0.75}>{roomy && inside.map((x, index) => <Pane key={x} kind={kind} index={index} x={x} width={each} f={f} h={h} middle={middle} />)}</g>
    </svg>
  )
}

interface PaneProps {
  kind: ElevationKind
  index: number
  x: number
  width: number
  f: number
  h: number
  middle: number
}

function Pane({ kind, index, x, width, f, h, middle }: PaneProps): ReactNode {
  const centre = x + width / 2
  const even = index % 2 === 0
  if (kind === 'sliding') {
    // An arrow in the direction the panel slides.
    const reach = Math.min(width * 0.28, 9)
    const tip = even ? centre + reach : centre - reach
    const back = even ? -3 : 3
    return <path d={`M${centre - reach} ${middle}H${centre + reach}M${tip + back} ${middle - 2.5}L${tip} ${middle}L${tip + back} ${middle + 2.5}`} />
  }
  if (kind === 'hinged') {
    // The usual drawing sign for opening: lines meet at the hinge side.
    const [hinge, open] = even ? [x, x + width] : [x + width, x]
    return <path d={`M${open} ${f}L${hinge} ${middle}L${open} ${h - f}`} strokeDasharray="3 2" />
  }
  if (kind === 'partition') return <path d={`M${x} ${h * 0.62}H${x + width}`} />
  if (kind === 'louvre' || kind === 'mesh') {
    const gap = kind === 'mesh' ? 4 : 5
    const across = Array.from({ length: Math.floor((h - 2 * f) / gap) }, (_, at) => `M${x} ${f + (at + 1) * gap}H${x + width}`).join('')
    const down = kind === 'mesh' ? Array.from({ length: Math.floor(width / gap) }, (_, at) => `M${x + (at + 1) * gap} ${f}V${h - f}`).join('') : ''
    return <path d={across + down} strokeWidth={0.5} />
  }
  if (kind === 'fixed') return <path d={`M${centre - 4} ${middle + 4}L${centre + 4} ${middle - 4}M${centre + 1} ${middle + 5}L${centre + 6} ${middle}`} />
  return null
}

/** The drawing for a product in a list, at a typical size. */
export function ProductDrawing({ name, box = 28 }: { name: string; box?: number }) {
  const [widthIn, heightIn] = typicalSize(name)
  return <Elevation kind={elevationKind(name)} widthIn={widthIn} heightIn={heightIn} box={box} />
}
