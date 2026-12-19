import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { SqlDatabase } from '../../../data/sqlite/types.js'
import { DashboardRepository } from '../../dashboard/dashboardRepository.js'
import { gradeSummary } from '../CategoriesPanel.js'
import { PriceSheet } from '../PriceSheet.js'
import { ProductForm, suggestName, suggestSku } from '../ProductForm.js'
import { ProductsRepository } from '../productsRepository.js'
import type { Product } from '../types.js'
import { CATEGORY, MANAGER, PRODUCT, SALES, seededDatabase } from './fixture.js'

const grade = (
  id: string,
  stem_form: 'standard' | 'spray',
  length_cm: number | null,
): Omit<Product, 'created_at' | 'updated_at' | 'deleted_at'> => ({
  id: `ae000000-0000-4000-8000-0000000000${id}`,
  sku: suggestSku('Baby Blue', stem_form, length_cm),
  name: suggestName('Baby Blue', stem_form, length_cm),
  category_id: CATEGORY,
  stem_form,
  length_cm,
  unit: 'stem',
  cost_price_cents: 0,
  selling_price_cents: 0,
  low_stock_threshold: 0,
  is_active: true,
})

describe('stem length grades', () => {
  let db: SqlDatabase
  let repo: ProductsRepository

  beforeEach(async () => {
    db = await seededDatabase()
    repo = new ProductsRepository(db, { role: 'manager', userId: MANAGER }, { userId: MANAGER })
  })

  it('lists the grades of a form longest first, and filters by length', async () => {
    await repo.createProduct(grade('01', 'spray', 50))
    await repo.createProduct(grade('02', 'spray', 80))
    await repo.createProduct(grade('03', 'standard', 80))

    const sprays = await repo.list({ stemForm: 'spray' })
    expect(sprays.map((p) => p.sku)).toEqual(['BB-SPR-80', 'BB-SPR-50'])
    const eighties = await repo.list({ lengthCm: 80 })
    expect(eighties.map((p) => p.name)).toEqual([
      'Baby Blue spray 80 cm',
      'Baby Blue standard 80 cm',
    ])
  })

  it.each([0, 9, 201, 55.5, Number.NaN])('refuses a length of %s cm', async (length) => {
    await expect(repo.createProduct(grade('01', 'spray', length))).rejects.toThrow(/stem length/)
    await repo.createProduct(grade('02', 'spray', 80))
    await expect(
      repo.updateProduct(grade('02', 'spray', 80).id, { length_cm: length }),
    ).rejects.toThrow(/stem length/)
  })

  it('summarises what each variety is sold in', async () => {
    await repo.createProduct(grade('01', 'spray', 50))
    await repo.createProduct(grade('02', 'spray', 80))
    const grades = await repo.grades()
    expect(gradeSummary(grades, CATEGORY, 'spray')).toBe('80, 50 cm')
    expect(gradeSummary(grades, CATEGORY, 'standard')).toBe('Not sold')
    await repo.createProduct(grade('03', 'standard', null))
    expect(gradeSummary(await repo.grades(), CATEGORY, 'standard')).toBe('Not graded')
  })

  it('saves a price list, leaving every other column alone', async () => {
    const before = await repo.findStock(PRODUCT.rose)
    await repo.updatePrices([
      { id: PRODUCT.rose, selling_price_cents: 6500 },
      { id: PRODUCT.gyp, selling_price_cents: 40000 },
    ])
    const after = await repo.findStock(PRODUCT.rose)
    expect(after?.selling_price_cents).toBe(6500)
    expect(after?.low_stock_threshold).toBe(before?.low_stock_threshold)
    expect((await repo.findStock(PRODUCT.gyp))?.selling_price_cents).toBe(40000)
  })

  it('changes no price when one of the list cannot be saved', async () => {
    await expect(
      repo.updatePrices([
        { id: PRODUCT.rose, selling_price_cents: 6500 },
        { id: 'ae000000-0000-4000-8000-00000000dead', selling_price_cents: 100 },
      ]),
    ).rejects.toThrow()
    expect((await repo.findStock(PRODUCT.rose))?.selling_price_cents).toBe(6000)
  })

  it('does not call a grade that was never stocked low, until it has a threshold or history', async () => {
    const { id } = grade('01', 'spray', 80)
    await repo.createProduct(grade('01', 'spray', 80))
    const dashboard = new DashboardRepository(db, 'manager', MANAGER)
    const alerted = async () => (await dashboard.lowStockAlerts(50)).some((a) => a.id === id)

    expect((await repo.findStock(id))?.isLowStock).toBe(false)
    expect(await alerted()).toBe(false)

    await repo.updateProduct(id, { low_stock_threshold: 100 })
    expect((await repo.findStock(id))?.isLowStock).toBe(true)
    expect(await alerted()).toBe(true)

    await repo.updateProduct(id, { low_stock_threshold: 0 })
    const move = (key: string, type: 'purchase_in' | 'wastage') =>
      repo.recordMovement({ id: key, productId: id, type, quantity: 5, reason: 'test' })
    await move('a1', 'purchase_in')
    expect(await alerted()).toBe(false)
    await move('a2', 'wastage')
    expect((await repo.findStock(id))?.isLowStock).toBe(true)
    expect(await alerted()).toBe(true)
  })

  it('refuses a price change from sales', async () => {
    const sales = new ProductsRepository(db, { role: 'sales', userId: SALES }, { userId: SALES })
    await expect(
      sales.updatePrices([{ id: PRODUCT.rose, selling_price_cents: 1 }]),
    ).rejects.toThrow(/manager or the owner/)
  })

  it('sends only the prices that changed, and names a bad one', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(async () => ({}))
    render(<PriceSheet products={await repo.list()} onClose={vi.fn()} onSubmit={onSubmit} />)

    const rose = screen.getByLabelText('Price of Red Naomi Rose')
    await user.clear(rose)
    await user.type(rose, 'abc')
    await user.click(screen.getByRole('button', { name: 'Save prices' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Red Naomi Rose')
    expect(onSubmit).not.toHaveBeenCalled()

    await user.clear(rose)
    await user.type(rose, '72.50')
    await user.click(screen.getByRole('button', { name: 'Save prices' }))
    expect(onSubmit).toHaveBeenCalledWith([{ id: PRODUCT.rose, selling_price_cents: 7250 }])
  })

  it('names the product after the chosen length, standard or another', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(async () => ({}))
    render(
      <ProductForm
        isOpen
        onClose={vi.fn()}
        categories={[{ id: CATEGORY, name: 'Silver Dollar', slug: 'silver_dollar' }]}
        onSubmit={onSubmit}
      />,
    )
    await user.selectOptions(screen.getByLabelText(/Stem length/), '70')
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Silver Dollar standard 70 cm')

    await user.selectOptions(screen.getByLabelText(/Stem length/), 'other')
    await user.clear(screen.getByLabelText(/Length in centimetres/))
    await user.click(screen.getByRole('button', { name: 'Add product' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/stem length/)

    await user.type(screen.getByLabelText(/Length in centimetres/), '65')
    await user.click(screen.getByRole('button', { name: 'Add product' }))
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        length_cm: 65,
        name: 'Silver Dollar standard 65 cm',
        sku: 'SD-STD-65',
      }),
    )
  })
})
