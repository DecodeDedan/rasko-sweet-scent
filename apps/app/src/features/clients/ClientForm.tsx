'use client'

import { useState } from 'react'
import { Button, Field, Input, Modal, Select } from '@rasko/ui'

import { PhoneField } from './PhoneField.js'
import type { PhoneValue } from './PhoneField.js'
import { splitE164, toE164 } from './phone.js'

import { CLIENT_TYPES, CLIENT_TYPE_LABEL } from './types.js'
import type { Client, ClientType } from './types.js'

/**
 * Deliberately loose: something@something.something, no more.
 *
 * The field is optional and a client's address is whatever they actually use;
 * a stricter pattern rejects valid addresses. This only catches the obvious
 * mistake — a phone number typed into the wrong box, which is exactly what
 * happened during the first walkthrough of this form.
 */
function isValidEmail(input: string): boolean {
  if (!input.trim()) return true // optional
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.trim())
}

export interface ClientFormValues {
  name: string
  client_type: ClientType
  phone: string | null
  email: string | null
  kra_pin: string | null
  address: string | null
  credit_terms_days: number
  notes: string | null
}

export interface ClientFormProps {
  isOpen: boolean
  onClose: () => void
  /** Present when editing; absent when creating. */
  client?: Client | null
  onSubmit: (values: ClientFormValues) => Promise<{ error?: string }>
}

export function ClientForm({ isOpen, onClose, client, onSubmit }: ClientFormProps) {
  const isEdit = Boolean(client)

  const [name, setName] = useState(client?.name ?? '')
  const [type, setType] = useState<ClientType>(client?.client_type ?? 'individual')
  // FR-3.1, widened for buyers abroad: the client's country, then the number.
  const [phone, setPhone] = useState<PhoneValue>(() => splitE164(client?.phone))
  const [email, setEmail] = useState(client?.email ?? '')
  const [kraPin, setKraPin] = useState(client?.kra_pin ?? '')
  const [address, setAddress] = useState(client?.address ?? '')
  const [terms, setTerms] = useState(String(client?.credit_terms_days ?? 0))
  const [notes, setNotes] = useState(client?.notes ?? '')

  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit() {
    setError(null)

    if (!name.trim()) {
      setError('Enter the client name.')
      return
    }
    const storedPhone = phone.national.trim() ? toE164(phone.country, phone.national) : null
    if (phone.national.trim() && !storedPhone) {
      setError(
        'That is not a valid phone number for the country chosen. Check the country, then the number.',
      )
      return
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid email address, or leave it blank.')
      return
    }
    const termDays = Number(terms)
    if (!Number.isInteger(termDays) || termDays < 0) {
      setError('Credit terms must be a whole number of days.')
      return
    }

    setIsSaving(true)
    const result = await onSubmit({
      name: name.trim(),
      client_type: type,
      phone: storedPhone,
      email: email.trim() || null,
      kra_pin: kraPin.trim() || null,
      address: address.trim() || null,
      credit_terms_days: termDays,
      notes: notes.trim() || null,
    })
    setIsSaving(false)

    if (result.error) {
      setError(result.error)
      return
    }
    onClose()
  }

  if (!isOpen) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit client' : 'Add client'}
      description={
        isEdit
          ? 'Changes are saved on this device and sent to the server when you are online.'
          : 'Saved on this device straight away, and sent to the server when you are online.'
      }
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleSubmit} isLoading={isSaving}>
            {isEdit ? 'Save changes' : 'Add client'}
          </Button>
        </>
      }
    >
      <div className="rsk-stack">
        {error ? (
          <p className="auth-error" role="alert">
            {error}
          </p>
        ) : null}

        <Field label="Name" isRequired>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>

        <Field label="Type">
          <Select
            value={type}
            onChange={(e) => setType(e.target.value as ClientType)}
            options={CLIENT_TYPES.map((t) => ({ value: t, label: CLIENT_TYPE_LABEL[t] }))}
          />
        </Field>

        <Field
          label="Phone"
          hint="Choose the client's country, then type the number as it is written there."
        >
          <PhoneField value={phone} onChange={setPhone} />
        </Field>

        <Field label="Email">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>

        <Field label="KRA PIN" hint="Mainly for corporate clients. Appears on their invoices.">
          <Input value={kraPin} onChange={(e) => setKraPin(e.target.value)} />
        </Field>

        <Field label="Address">
          <Input value={address} onChange={(e) => setAddress(e.target.value)} />
        </Field>

        <Field
          label="Credit terms"
          hint="Days before an invoice falls due. Zero means on delivery."
        >
          <Input
            value={terms}
            onChange={(e) => setTerms(e.target.value)}
            inputMode="numeric"
            isNumeric
          />
        </Field>

        <Field label="Notes">
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}
