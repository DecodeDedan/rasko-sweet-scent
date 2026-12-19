'use client'

import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Button, Field, Input, Modal, Select } from '@rasko/ui'

import { newId } from '../../data/ids.js'
import { DEFAULT_PRODUCT } from './packhouseRepository.js'
import type { NewDelivery, PackhouseProduct } from './types.js'

interface Props {
  clients: ReadonlyArray<{ id: string; name: string }>
  products: readonly PackhouseProduct[]
  today: string
  onClose: () => void
  onSubmit: (values: Omit<NewDelivery, 'id'>) => Promise<{ error?: string }>
}

interface DraftLine {
  key: string
  productId: string
  stemLength: string
  quantity: string
}

const blankLine = (): DraftLine => ({ key: newId(), productId: '', stemLength: '', quantity: '' })

/** Stems brought into the pack house, line by line, before QC counts them. */
export function DeliveryForm({ clients, products, today, onClose, onSubmit }: Props) {
  const [clientId, setClientId] = useState('')
  const [product, setProduct] = useState(DEFAULT_PRODUCT)
  const [deliveryDate, setDeliveryDate] = useState(today)
  const [deliveryNote, setDeliveryNote] = useState('')
  const [gatepass, setGatepass] = useState('')
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState<DraftLine[]>([blankLine()])
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const patchLine = (key: string, patch: Partial<DraftLine>) =>
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)))

  /** The stem length follows the product, so a switch never keeps the last one's. */
  function chooseProduct(key: string, productId: string) {
    const length = products.find((candidate) => candidate.id === productId)?.length_cm
    patchLine(key, { productId, stemLength: length == null ? '' : String(length) })
  }

  async function handleSubmit() {
    setError(null)
    setIsSaving(true)
    const result = await onSubmit({
      clientId: clientId || null,
      product,
      deliveryDate,
      deliveryNoteNumber: deliveryNote || null,
      gatepassNumber: gatepass || null,
      notes: notes || null,
      lines: lines.map((line) => ({
        id: line.key,
        productId: line.productId,
        stemLengthCm: line.stemLength.trim() ? Number(line.stemLength) : null,
        quantitySent: Number(line.quantity),
      })),
    })
    setIsSaving(false)
    if (result.error) setError(result.error)
    else onClose()
  }

  return (
    <Modal
      isOpen
      size="lg"
      onClose={onClose}
      title="Record a pack house intake"
      description="Enter the stems brought in, as on the delivery note. The QC counts are recorded next."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => void handleSubmit()} isLoading={isSaving}>
            Record intake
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

        <div className="rsk-row" style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <Field label="Product" isRequired>
            <Input value={product} onChange={(event) => setProduct(event.target.value)} />
          </Field>
          <Field
            label="For client"
            hint="Optional. Choose one to turn the accepted stems into their order and to prepare a report for them."
          >
            <Select
              value={clientId}
              placeholder="No client"
              onChange={(event) => setClientId(event.target.value)}
              options={[
                { value: '', label: 'No client' },
                ...clients.map((client) => ({ value: client.id, label: client.name })),
              ]}
            />
          </Field>
        </div>

        <div className="rsk-row" style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <Field label="Delivery date" isRequired>
            <Input
              type="date"
              value={deliveryDate}
              onChange={(event) => setDeliveryDate(event.target.value)}
            />
          </Field>
          <Field label="Delivery note number">
            <Input value={deliveryNote} onChange={(event) => setDeliveryNote(event.target.value)} />
          </Field>
          <Field label="Gate pass number">
            <Input value={gatepass} onChange={(event) => setGatepass(event.target.value)} />
          </Field>
        </div>

        {lines.map((line, index) => (
          <fieldset
            key={line.key}
            className="rsk-row"
            style={{ flexWrap: 'wrap', alignItems: 'flex-end', border: 0, padding: 0, margin: 0 }}
          >
            <legend className="rsk-visually-hidden">Line {index + 1}</legend>
            <Field label="Variety" isRequired>
              <Select
                value={line.productId}
                placeholder="Choose a variety"
                onChange={(event) => chooseProduct(line.key, event.target.value)}
                options={products.map((product) => ({ value: product.id, label: product.name }))}
              />
            </Field>
            <Field label="Stem length (cm)">
              <Input
                value={line.stemLength}
                inputMode="numeric"
                isNumeric
                onChange={(event) => patchLine(line.key, { stemLength: event.target.value })}
              />
            </Field>
            <Field label="Stems on delivery note" isRequired>
              <Input
                value={line.quantity}
                inputMode="numeric"
                isNumeric
                onChange={(event) => patchLine(line.key, { quantity: event.target.value })}
              />
            </Field>
            {lines.length > 1 ? (
              <Button
                variant="ghost"
                aria-label={`Remove line ${index + 1}`}
                onClick={() =>
                  setLines((current) => current.filter((other) => other.key !== line.key))
                }
              >
                <X size={14} aria-hidden="true" />
              </Button>
            ) : null}
          </fieldset>
        ))}

        <Button
          variant="secondary"
          leadingIcon={<Plus size={15} aria-hidden="true" />}
          onClick={() => setLines((current) => [...current, blankLine()])}
        >
          Add variety
        </Button>

        <Field label="Other remarks">
          <Input value={notes} onChange={(event) => setNotes(event.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}
