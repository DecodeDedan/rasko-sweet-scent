import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ToastProvider } from '@rasko/ui'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { AuthProvider, useAuth } from '../../../auth/AuthProvider.js'
import { SyncProvider } from '../../../data/sync/SyncProvider.js'
import type { SqlDatabase } from '../../../data/sqlite/types.js'
import { createFakeGateway, makeProfile } from '../../../test/fakeGateway.js'
import { ProductsScreen } from '../ProductsScreen.js'
import { OWNER, seededDatabase } from './fixture.js'

function WhenSignedIn() {
  const { status } = useAuth()
  return status === 'signed-in' ? <ProductsScreen role="owner" scope="All" /> : null
}

describe('ProductsScreen', () => {
  let db: SqlDatabase

  beforeEach(async () => {
    db = await seededDatabase()
    const gateway = createFakeGateway({
      sessionUserId: OWNER,
      profiles: [makeProfile({ id: OWNER, role: 'owner', fullName: 'Test owner' })],
    })
    render(
      <ToastProvider>
        <AuthProvider gateway={gateway}>
          <SyncProvider db={db} remote={null}>
            <WhenSignedIn />
          </SyncProvider>
        </AuthProvider>
      </ToastProvider>,
    )
    await waitFor(() => expect(table()).toHaveTextContent('Red Naomi Rose'))
  })

  afterEach(async () => {
    await db.close()
  })

  // Table and mobile cards are both in the document (CLAUDE.md), so scope to one.
  const table = () => document.querySelector('.rsk-desktop-only') as HTMLElement

  it('opens Edit on the product as it stands', async () => {
    const user = userEvent.setup()
    const row = within(table()).getByText('Red Naomi Rose').closest('tr') as HTMLElement
    await user.click(within(row).getByRole('button', { name: 'Edit' }))
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Red Naomi Rose')
    expect(screen.getByLabelText(/Selling price/)).toHaveValue('60.00')
  })

  it('names a new product after the variety already chosen', async () => {
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Add product' }))
    await user.selectOptions(screen.getByLabelText(/Stem length/), '80')
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Fresh flowers standard 80 cm')
  })

  it('prices the products shown and puts the new price in the table', async () => {
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Set prices' }))
    const price = screen.getByLabelText('Price of Gypsophila')
    await user.clear(price)
    await user.type(price, '410{Enter}')
    await waitFor(() => expect(table()).toHaveTextContent('KES 410.00'))
  })
})
