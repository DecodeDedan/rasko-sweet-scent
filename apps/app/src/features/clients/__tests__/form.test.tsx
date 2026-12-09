import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { ClientForm } from '../ClientForm.js'

/**
 * Field validation. The email case is a regression: a walkthrough typed a phone
 * number into the email box and it was accepted and synced to the server.
 */
describe('ClientForm validation', () => {
  function setup() {
    const onSubmit = vi.fn(async () => ({}))
    render(<ClientForm isOpen onClose={() => {}} onSubmit={onSubmit} />)
    return { onSubmit, user: userEvent.setup() }
  }

  it('requires a name', async () => {
    const { onSubmit, user } = setup()
    await user.click(screen.getByRole('button', { name: 'Add client' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/enter the client name/i)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('rejects a number that is not valid for the country chosen', async () => {
    const { onSubmit, user } = setup()
    await user.type(screen.getByLabelText(/^Name/), 'Test Client')
    await user.type(screen.getByLabelText('Phone'), '12345')
    await user.click(screen.getByRole('button', { name: 'Add client' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/not a valid phone number/i)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('finds a country by search and reads the number in its format', async () => {
    const { onSubmit, user } = setup()
    await user.type(screen.getByLabelText(/^Name/), 'Kampala Florist')
    await user.click(screen.getByRole('button', { name: /^Country: Kenya, \+254/ }))
    await user.type(screen.getByRole('searchbox', { name: 'Search countries' }), 'ugan')
    await user.click(screen.getByRole('option', { name: /Uganda/ }))

    expect(screen.getByRole('button', { name: /^Country: Uganda, \+256/ })).toHaveFocus()
    await user.type(screen.getByLabelText('Phone'), '0772 123456')
    await user.click(screen.getByRole('button', { name: 'Add client' }))

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Kampala Florist', phone: '+256772123456' }),
    )
  })

  it('picks a country with the keyboard, and finds it by dial code', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: /^Country: Kenya/ }))
    await user.type(screen.getByRole('searchbox', { name: 'Search countries' }), '+31{Enter}')
    expect(screen.getByRole('button', { name: /^Country: Netherlands, \+31/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^Country: Netherlands/ }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('opens an existing number on its own country', () => {
    render(
      <ClientForm
        isOpen
        onClose={() => {}}
        onSubmit={vi.fn(async () => ({}))}
        client={
          {
            id: 'c1',
            name: 'Aalsmeer Importer',
            client_type: 'corporate',
            phone: '+31201234567',
            email: null,
            kra_pin: null,
            address: null,
            credit_terms_days: 30,
            notes: null,
          } as never
        }
      />,
    )
    expect(screen.getByRole('button', { name: /^Country: Netherlands, \+31/ })).toBeInTheDocument()
    expect(screen.getByLabelText('Phone')).toHaveValue('020 123 4567')
  })

  it('rejects a phone number typed into the email box', async () => {
    const { onSubmit, user } = setup()
    await user.type(screen.getByLabelText(/^Name/), 'Test Client')
    await user.type(screen.getByLabelText('Email'), '0722 118 245')
    await user.click(screen.getByRole('button', { name: 'Add client' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/valid email address/i)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('accepts a local phone format and normalises it to +254', async () => {
    const { onSubmit, user } = setup()
    await user.type(screen.getByLabelText(/^Name/), 'Nakuru Blooms Boutique')
    await user.type(screen.getByLabelText('Phone'), '0722 118 245')
    await user.click(screen.getByRole('button', { name: 'Add client' }))

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Nakuru Blooms Boutique', phone: '+254722118245' }),
    )
  })

  it('keeps an international number for a buyer abroad', async () => {
    const { onSubmit, user } = setup()
    await user.type(screen.getByLabelText(/^Name/), 'Aalsmeer Importer')
    await user.type(screen.getByLabelText('Phone'), '+31 20 123 4567')
    await user.click(screen.getByRole('button', { name: 'Add client' }))

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Aalsmeer Importer', phone: '+31201234567' }),
    )
  })

  it('rejects credit terms that are not a whole number of days', async () => {
    const { onSubmit, user } = setup()
    await user.type(screen.getByLabelText(/^Name/), 'Test Client')
    await user.clear(screen.getByLabelText('Credit terms'))
    await user.type(screen.getByLabelText('Credit terms'), '-5')
    await user.click(screen.getByRole('button', { name: 'Add client' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/whole number of days/i)
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
