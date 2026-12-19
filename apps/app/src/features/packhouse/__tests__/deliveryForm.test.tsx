import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { DeliveryForm } from '../DeliveryForm.js'

it('follows the chosen product for the stem length, clearing it for an ungraded one', async () => {
  const user = userEvent.setup()
  render(
    <DeliveryForm
      clients={[]}
      products={[
        { id: 'a', name: 'Baby Blue spray 80 cm', unit: 'stem', length_cm: 80 },
        { id: 'b', name: 'Gunni spray', unit: 'stem', length_cm: null },
      ]}
      today="2026-12-19"
      onClose={vi.fn()}
      onSubmit={vi.fn()}
    />,
  )
  await user.selectOptions(screen.getByLabelText(/Variety/), 'a')
  expect(screen.getByLabelText(/Stem length/)).toHaveValue('80')
  await user.selectOptions(screen.getByLabelText(/Variety/), 'b')
  expect(screen.getByLabelText(/Stem length/)).toHaveValue('')
})
