import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }))
vi.mock('../../../data/bootstrap.js', () => ({ isTauriRuntime: () => false }))

const { PackhouseReport } = await import('../PackhouseReport.js')
import type { DeliveryDetail, DeliveryLine } from '../types.js'

const line = (id: string, name: string, sent: number, primary = 0, codes: number[] = []) =>
  ({
    id,
    delivery_id: 'd1',
    product_id: `p-${id}`,
    product_name: name,
    unit: 'stem',
    stem_length_cm: 55,
    quantity_sent: sent,
    quantity_received: sent,
    rejected_primary: primary,
    rejected_secondary: 0,
    rejection_codes: codes,
    position: 0,
  }) satisfies DeliveryLine

// The week-46 sample sheet, with one rejection added so codes print.
const DELIVERY: DeliveryDetail = {
  id: 'd1',
  client_id: 'c1',
  client_name: 'Flower Season',
  delivery_date: '2026-11-14',
  week: 46,
  product: 'Eucalyptus',
  duty_clerk: 'Wanjiru',
  delivery_note_number: null,
  gatepass_number: '290',
  grn_number: null,
  arrival_temp_c: null,
  qc_officer: 'Juma',
  packhouse_manager: 'Nelius',
  status: 'received',
  received_at: '2026-11-14T08:00:00.000Z',
  order_id: null,
  order_number: null,
  wastage_recorded_at: null,
  notes: 'Stems cooled before packing.',
  sent: 13_050,
  received: 13_050,
  rejected: 50,
  accepted: 13_000,
  lines: [line('l1', 'Baby Blue', 11_350, 50, [3]), line('l2', 'Silver Dollar', 1_700)],
}

describe('PackhouseReport', () => {
  it('prints the sheet: header, prepared for, every column, totals and the code legend', () => {
    render(<PackhouseReport delivery={DELIVERY} company={null} onClose={() => {}} />)

    // Headed by the pack house; the default until Settings names it otherwise.
    expect(screen.getByRole('heading', { name: 'Rasko Packhouse' })).toBeTruthy()
    expect(screen.getByText(/^Pack house report/)).toBeTruthy()
    expect(screen.getByText('Week 46 · 14/11/2026')).toBeTruthy()
    // Laid out across A4, so every column prints at full size.
    expect(screen.getByRole('article').className).toContain('doc-page--landscape')
    expect(screen.getByText('Flower Season')).toBeTruthy()
    expect(screen.getByText('Wanjiru')).toBeTruthy()
    expect(screen.getByText('Stems cooled before packing.')).toBeTruthy()

    const table = screen.getByRole('table')
    expect(within(table).getByText('Rejected at secondary QC')).toBeTruthy()
    const total = within(table).getByText('Total').closest('tr')!
    // Delivered, received, primary, secondary, total rejected, accepted.
    expect(within(total).getAllByText('13,050')).toHaveLength(2)
    expect(within(total).getAllByText('50')).toHaveLength(2)
    expect(within(total).getByText('13,000')).toBeTruthy()

    const legend = screen.getByRole('region', { name: 'Quality codes' })
    expect(within(legend).getAllByRole('listitem')).toHaveLength(47)
  })

  it('names no client when the work was the owner’s alone', () => {
    render(
      <PackhouseReport
        delivery={{ ...DELIVERY, client_id: null, client_name: null }}
        company={null}
        onClose={() => {}}
      />,
    )
    expect(screen.queryByText('Prepared for')).toBeNull()
  })

  it('takes the pack house name from the company settings', () => {
    render(
      <PackhouseReport
        delivery={DELIVERY}
        company={
          { company_name: 'Rasko Sweet Scent', packhouse_name: 'Molo Grading Shed' } as never
        }
        onClose={() => {}}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Molo Grading Shed' })).toBeTruthy()
  })
})
