// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Link, RouterProvider } from 'react-router-dom'
import { expect, it } from 'vitest'
import { useUrlFilters } from './useUrlFilters'

function Page() {
  const [params, set] = useUrlFilters()
  return (
    <>
      <input aria-label="q" value={params.get('q') ?? ''} onChange={(event) => set({ q: event.target.value })} />
      <button onClick={() => { set({ a: '1' }); set({ b: '2' }) }}>both</button>
      <Link to="/">reset</Link>
      <output>{params.toString()}</output>
    </>
  )
}

it('keeps every quick change, matches the address, and follows links', async () => {
  const router = createMemoryRouter([{ path: '/', element: <Page /> }], { initialEntries: ['/?page=3'] })
  render(<RouterProvider router={router} />)
  const user = userEvent.setup({ delay: null })
  await user.type(screen.getByLabelText('q'), 'sliding window')
  await user.click(screen.getByText('both'))
  await expect.poll(() => router.state.location.search).toBe('?q=sliding+window&a=1&b=2')
  expect(screen.getByRole('status').textContent).toBe('q=sliding+window&a=1&b=2')
  await user.clear(screen.getByLabelText('q'))
  await user.click(screen.getByText('reset'))
  await expect.poll(() => screen.getByRole('status').textContent).toBe('')
})
