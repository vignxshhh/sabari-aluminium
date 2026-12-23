import type { Margins } from '@/domain/company'
import { NumberInput } from './NumberInput'
import { Field } from './ui/form'

/** Margins while being typed. */
export type MarginText = Record<keyof Margins, string>

export const LIMITS: Record<keyof Margins, { label: string; max: number }> = {
  top: { label: 'Top', max: 150 },
  bottom: { label: 'Bottom', max: 80 },
  left: { label: 'Left', max: 40 },
  right: { label: 'Right', max: 40 },
}
const SIDES = Object.keys(LIMITS) as (keyof Margins)[]

export const marginText = (margins: Margins) =>
  Object.fromEntries(SIDES.map((side) => [side, String(margins[side])])) as MarginText

const problem = (side: keyof Margins, text: string) =>
  text.trim() === '' || !Number.isFinite(Number(text)) || Number(text) > LIMITS[side].max ? `0 to ${LIMITS[side].max}` : undefined

/** The margins as numbers, or null if any of them is not usable. */
export function parseMargins(text: MarginText): Margins | null {
  if (SIDES.some((side) => problem(side, text[side]))) return null
  return Object.fromEntries(SIDES.map((side) => [side, Number(text[side])])) as unknown as Margins
}

export function MarginFields({ legend, value, onChange }: { legend: string; value: MarginText; onChange: (value: MarginText) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-medium">{legend}</legend>
      <div className="grid items-end grid-cols-2 gap-3 sm:grid-cols-4">
        {SIDES.map((side) => (
          <Field key={side} label={`${LIMITS[side].label} (mm)`} error={problem(side, value[side])}>
            {(props) => <NumberInput {...props} value={value[side]} onValue={(text) => onChange({ ...value, [side]: text })} />}
          </Field>
        ))}
      </div>
    </fieldset>
  )
}
