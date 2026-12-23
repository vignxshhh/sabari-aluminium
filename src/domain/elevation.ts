import type { Specifications } from './types'

/** The kind of front view drawn beside a measurement. */
export type ElevationKind = 'sliding' | 'hinged' | 'partition' | 'mesh' | 'louvre' | 'frame' | 'fixed'

const KINDS: [RegExp, ElevationKind][] = [
  [/mesh/i, 'mesh'],
  [/ventilator|louv/i, 'louvre'],
  [/partition/i, 'partition'],
  [/sliding/i, 'sliding'],
  [/open|casement|hinge|door/i, 'hinged'],
  [/frame/i, 'frame'],
]
export const elevationKind = (name: string): ElevationKind => KINDS.find(([pattern]) => pattern.test(name))?.[1] ?? 'fixed'

const TRACKS: [RegExp, number][] = [
  [/four|4/i, 4],
  [/three|3/i, 3],
]

/** How many panels to draw side by side. It is a guide only and is never printed. */
export function paneCount(kind: ElevationKind, track: Specifications['track'], widthIn: number, heightIn: number): number {
  if (kind === 'sliding') return TRACKS.find(([pattern]) => pattern.test(track))?.[1] ?? 2
  if (kind === 'partition') return Math.min(6, Math.max(2, Math.round(widthIn / 42)))
  if (kind === 'hinged') return widthIn > 42 && widthIn > heightIn * 0.6 ? 2 : 1
  return 1
}

/** A typical size, in inches, for a product shown without measurements. */
export const typicalSize = (name: string): [number, number] =>
  /partition/i.test(name) ? [120, 96] : /door/i.test(name) ? (/sliding/i.test(name) ? [84, 84] : [36, 84]) : /ventilator/i.test(name) ? [36, 24] : [60, 48]
