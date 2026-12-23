import type { Specifications } from './types'

const FINISH_WORDS: Record<string, string> = {
  'Powder coating': 'powder-coated',
  'Anodised finish': 'anodised',
  'Mill finish': 'mill-finish',
  'Wood finish': 'wood-finish',
}

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

export function joinList(items: string[]): string {
  if (items.length < 2) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}

/** Splits specifications into an opening phrase and a list, as in the handwritten quotations. */
export function describeSpecifications(specs: Specifications): { lead: string; items: string[] } {
  const finish = FINISH_WORDS[specs.finish] ?? lower(specs.finish)
  const colour = specs.colour ? `${lower(specs.colour)} colour finish` : ''
  const words = [finish, colour].filter(Boolean)
  const lead = words.length ? `Aluminium ${words.join(' ')}` : ''

  const items: string[] = []
  if (specs.track) items.push(`${lower(specs.track).replace(' track', '-track')} section`)
  // A chosen box size replaces the plain "box section" entry.
  items.push(
    ...specs.sections.filter((name) => !(name === 'Box section' && specs.boxSize)).map(lower),
  )
  if (specs.boxSize) items.push(`${specs.boxSize} box section`)
  if (specs.glassType === 'No glass') items.push('without glass')
  else if (specs.glassType || specs.glassThickness) {
    items.push([specs.glassThickness, lower(specs.glassType || 'glass')].filter(Boolean).join(' '))
  }
  items.push(...specs.accessories.map(lower))
  return { lead, items }
}

export function buildDescription(specs: Specifications): string {
  const { lead, items } = describeSpecifications(specs)
  if (!lead && !items.length) return ''
  if (!items.length) return `${lead}.`
  const list = joinList(items)
  return lead ? `${lead} using ${list}.` : `${list.charAt(0).toUpperCase()}${list.slice(1)}.`
}
