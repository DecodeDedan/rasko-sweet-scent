'use client'

import { useState } from 'react'
import { Button, Input, Modal } from '@rasko/ui'

import { toCents } from '../invoices/currency.js'
import { STEM_FORM_LABEL, lengthLabel } from './types.js'
import type { ProductStock } from './types.js'

export interface PriceChange {
  id: string
  selling_price_cents: number
}

const asTyped = (cents: number) => (cents === 0 ? '' : (cents / 100).toFixed(2))

function groupByVarietyAndForm(products: readonly ProductStock[]) {
  const groups = new Map<string, ProductStock[]>()
  for (const product of products) {
    const form = product.stem_form ? STEM_FORM_LABEL[product.stem_form] : 'Form not set'
    const heading = `${product.categoryName}, ${form.toLowerCase()}`
    groups.set(heading, [...(groups.get(heading) ?? []), product])
  }
  return [...groups]
}

/** Every grade's selling price on one sheet, so a price change is one save. */
export function PriceSheet({
  products,
  onClose,
  onSubmit,
}: {
  products: readonly ProductStock[]
  onClose: () => void
  onSubmit: (changes: PriceChange[]) => Promise<{ error?: string }>
}) {
  const [typed, setTyped] = useState<Readonly<Record<string, string>>>({})
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  async function save(event: React.FormEvent) {
    event.preventDefault()
    setError(null)

    const changes: PriceChange[] = []
    for (const product of products) {
      const value = typed[product.id]
      if (value === undefined) continue
      const cents = toCents(value.trim())
      if (!(cents >= 0)) {
        setError(`Enter a valid price for ${product.name}, or leave it empty.`)
        return
      }
      if (cents !== product.selling_price_cents) {
        changes.push({ id: product.id, selling_price_cents: cents })
      }
    }
    if (changes.length === 0) return onClose()

    setIsSaving(true)
    const result = await onSubmit(changes)
    setIsSaving(false)
    if (result.error) setError(result.error)
    else onClose()
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Set prices"
      description="Selling price per unit, in shillings. An empty price is left as not set."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" isLoading={isSaving} onClick={save}>
            Save prices
          </Button>
        </>
      }
    >
      <form className="rsk-stack" onSubmit={save} noValidate>
        {error ? (
          <p className="auth-error" role="alert">
            {error}
          </p>
        ) : null}
        {groupByVarietyAndForm(products).map(([heading, rows]) => (
          <fieldset key={heading} className="price-sheet__group">
            <legend className="rsk-section-title">{heading}</legend>
            {rows.map((product) => (
              <label key={product.id} className="price-sheet__row">
                <span>
                  {lengthLabel(product.length_cm)}
                  <span className="price-sheet__sku">{product.sku}</span>
                </span>
                <Input
                  isNumeric
                  inputMode="decimal"
                  placeholder="Not set"
                  aria-label={`Price of ${product.name}`}
                  value={typed[product.id] ?? asTyped(product.selling_price_cents)}
                  onChange={(e) =>
                    setTyped((current) => ({ ...current, [product.id]: e.target.value }))
                  }
                />
              </label>
            ))}
          </fieldset>
        ))}
        {/* Lets Enter save from any price. */}
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
