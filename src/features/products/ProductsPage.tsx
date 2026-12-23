import { useQuery } from '@tanstack/react-query'
import { Eye, EyeOff, PackagePlus, Pencil } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { PageHeader } from '@/app/AppLayout'
import { ProductDrawing } from '@/components/Elevation'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/form'
import { ActiveBadge, EmptyState, QueryView, SearchInput, Table, Td, Th } from '@/components/ui/layout'
import { ActionMenu } from '@/components/ui/menu'
import { formatINR } from '@/domain/currency'
import { PRICING } from '@/domain/options'
import { useIsAdmin } from '@/features/auth/AuthProvider'
import { assetQuery } from '@/features/settings/assets'
import { formatDate } from '@/lib/dates'
import { type Product, useProducts, useSaveProduct } from './api'
import { ProductDialog } from './ProductDialog'

export function ProductsPage() {
  const isAdmin = useIsAdmin()
  const products = useProducts()
  const save = useSaveProduct()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [show, setShow] = useState<'active' | 'inactive' | 'all'>('active')
  const [editing, setEditing] = useState<Product | null>(null)
  const adding = isAdmin && params.has('add')
  const setActive = (product: Product, active: boolean) =>
    save.mutate(
      { id: product.id, is_active: active },
      { onSuccess: () => toast.success(`${product.product_name} is now ${active ? 'active' : 'inactive'}`) },
    )

  return (
    <>
      <PageHeader title="Products & Materials">
        {isAdmin && (
          <Button onClick={() => setParams({ add: '1' }, { replace: true })}>
            <PackagePlus /> <span className="max-sm:sr-only">Add product</span>
          </Button>
        )}
      </PageHeader>
      <section className="surface">
        <div className="flex flex-wrap gap-3 p-4 sm:px-6">
          <SearchInput aria-label="Search products" placeholder="Search products" className="min-w-56 flex-1" value={search} onChange={(event) => setSearch(event.target.value)} />
          <Select aria-label="Category" className="w-56" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {[...new Set((products.data ?? []).map((product) => product.category))].sort().map((name) => (
              <option key={name}>{name}</option>
            ))}
          </Select>
          <Select aria-label="Show" className="w-36" value={show} onChange={(event) => setShow(event.target.value as typeof show)}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="all">All</option>
          </Select>
        </div>
        <QueryView query={products}>
          {(all) => {
            const text = search.trim().toLowerCase()
            const rows = all.filter(
              (product) =>
                (show === 'all' || product.is_active === (show === 'active')) &&
                (!category || product.category === category) &&
                `${product.product_name} ${product.category} ${product.description}`.toLowerCase().includes(text),
            )
            if (!rows.length) return <EmptyState title="No products match" />
            return (
              <Table label="Products">
                <thead>
                  <tr>
                    <Th>Product</Th>
                    <Th className="max-lg:hidden">Description</Th>
                    <Th className="text-right">Default rate</Th>
                    <Th className="max-sm:hidden">Status</Th>
                    <Th className="max-md:hidden">Updated</Th>
                    {isAdmin && (
                      <Th className="w-12">
                        <span className="sr-only">Actions</span>
                      </Th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((product) => (
                    <tr key={product.id} className="transition-colors hover:bg-muted">
                      <Td>
                        <div className="flex items-center gap-3">
                          {product.image_path ? (
                            <Thumbnail path={product.image_path} />
                          ) : (
                            <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-muted">
                              <ProductDrawing name={`${product.product_name} ${product.category}`} />
                            </span>
                          )}
                          <div>
                            <p className="font-semibold">{product.product_name}</p>
                            {product.category !== product.product_name && <p className="text-[13px] text-muted-foreground">{product.category}</p>}
                          </div>
                        </div>
                      </Td>
                      <Td className="max-w-96 truncate text-muted-foreground max-lg:hidden">{product.description}</Td>
                      <Td className="text-right whitespace-nowrap tabular-nums">
                        {product.default_rate === null ? <span className="text-muted-foreground">Not set</span> : formatINR(product.default_rate)}
                        <span className="block text-[13px] text-muted-foreground">{PRICING[product.pricing_method].label}</span>
                      </Td>
                      <Td className="max-sm:hidden">
                        <ActiveBadge active={product.is_active} />
                      </Td>
                      <Td className="whitespace-nowrap text-muted-foreground max-md:hidden" title={`Added ${formatDate(product.created_at)}`}>
                        {formatDate(product.updated_at)}
                      </Td>
                      {isAdmin && (
                        <Td className="py-1">
                          <ActionMenu
                            label={`Actions for ${product.product_name}`}
                            items={[
                              { label: 'Edit', icon: <Pencil />, onSelect: () => setEditing(product) },
                              product.is_active
                                ? { label: 'Deactivate', icon: <EyeOff />, onSelect: () => setActive(product, false) }
                                : { label: 'Activate', icon: <Eye />, onSelect: () => setActive(product, true) },
                            ]}
                          />
                        </Td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </Table>
            )
          }}
        </QueryView>
      </section>
      {adding && <ProductDialog onClose={() => setParams({}, { replace: true })} />}
      {editing && <ProductDialog product={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function Thumbnail({ path }: { path: string }) {
  const image = useQuery(assetQuery(path))
  return image.data ? <img src={image.data} alt="" className="size-11 shrink-0 rounded-lg border object-cover" /> : <span className="size-11 shrink-0 rounded-lg border bg-muted" />
}
