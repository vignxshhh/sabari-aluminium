import { ImageField } from '@/components/ImageField'
import { Field, Input } from '@/components/ui/form'
import { type BrandImage, type BrandingLayout, brandingLayout, type Company, type ImageLayout, printPreferences } from '@/domain/company'
import { BRAND_IMAGES } from './assets'
import { SamplePreview } from './SamplePreview'
import { SettingsCard, useSettingsForm } from './SettingsForm'

const IMAGES: Record<BrandImage, { label: string; hint: string; maxWidth: number }> = {
  logo: { label: 'Logo', hint: 'Top left. PNG or JPEG, up to 5 MB.', maxWidth: 80 },
  artwork: { label: 'Right-hand artwork', hint: 'Optional. Top right.', maxWidth: 80 },
  letterhead: { label: 'Full letterhead', hint: 'Optional. Replaces the logo and company details on page 1.', maxWidth: 210 },
  signature: { label: 'Signature', hint: 'Optional. Without it, space is left to sign by hand.', maxWidth: 70 },
}
const POSITION: Record<keyof ImageLayout, string> = { width: 'Width (mm)', x: 'Move right (mm)', y: 'Move down (mm)' }
type LayoutText = Record<BrandImage, Record<keyof ImageLayout, string>>

const toText = (layout: BrandingLayout) =>
  Object.fromEntries(
    BRAND_IMAGES.map((name) => [name, { width: String(layout[name].width), x: String(layout[name].x), y: String(layout[name].y) }]),
  ) as LayoutText

function problem(name: BrandImage, field: keyof ImageLayout, text: string) {
  const [min, max] = field === 'width' ? [5, IMAGES[name].maxWidth] : [-100, 100]
  const value = Number(text)
  return text.trim() && value >= min && value <= max ? undefined : `${min} to ${max}`
}

function toLayout(text: LayoutText): BrandingLayout | null {
  const fields = Object.keys(POSITION) as (keyof ImageLayout)[]
  if (BRAND_IMAGES.some((name) => fields.some((field) => problem(name, field, text[name][field])))) return null
  return Object.fromEntries(
    BRAND_IMAGES.map((name) => [name, Object.fromEntries(fields.map((field) => [field, Number(text[name][field])]))]),
  ) as unknown as BrandingLayout
}

export function BrandingTab({ company }: { company: Company }) {
  const form = useSettingsForm(() => ({
    logo_path: company.logo_path,
    artwork_path: company.artwork_path,
    letterhead_path: company.letterhead_path,
    signature_path: company.signature_path,
    layout: toText(brandingLayout(company.branding_layout)),
  }))
  const { layout: text, ...paths } = form.values
  const layout = toLayout(text)
  return (
    <div className="grid items-start gap-5 xl:grid-cols-2">
      <SettingsCard
        title="Branding"
        intro="Quotations already issued keep the images they were issued with."
        form={form}
        onSave={layout && (() => form.save({ ...paths, branding_layout: layout }))}
      >
        {BRAND_IMAGES.map((name) => (
          <div key={name} className="border-b pb-5 last:border-0 last:pb-0">
            <ImageField
              label={IMAGES[name].label}
              hint={IMAGES[name].hint}
              folder="branding"
              path={paths[`${name}_path`]}
              onChange={(path) => form.change({ [`${name}_path`]: path })}
            />
            {paths[`${name}_path`] && (
              <div className="mt-3 grid grid-cols-3 gap-3">
                {(Object.keys(POSITION) as (keyof ImageLayout)[]).map((field) => (
                  <Field key={field} label={POSITION[field]} error={problem(name, field, text[name][field])}>
                    {(control) => (
                      <Input
                        {...control}
                        type="number"
                        step="0.5"
                        value={text[name][field]}
                        onChange={(event) => form.change({ layout: { ...text, [name]: { ...text[name], [field]: event.target.value } } })}
                      />
                    )}
                  </Field>
                ))}
              </div>
            )}
          </div>
        ))}
      </SettingsCard>
      <SamplePreview
        company={{ ...company, ...paths, branding_layout: layout ?? company.branding_layout }}
        print={printPreferences(company.print_preferences)}
        mode="plain"
      />
    </div>
  )
}
