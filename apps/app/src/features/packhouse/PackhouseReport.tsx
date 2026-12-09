'use client'

import { formatDate, formatPhone, formatQuantity } from '@rasko/ui'

import { DocumentOverlay } from '../../shell/DocumentOverlay.js'
import { DocumentMark, DocumentPage } from '../../shell/DocumentPage.js'
import { pdfFileName } from '../../shell/print.js'
import { DEFAULT_PACKHOUSE_NAME } from '../invoices/types.js'
import type { CompanySettings } from '../invoices/types.js'
import { REJECTION_CODE_NUMBERS, lineOutcome, rejectionLabel } from './types.js'
import type { DeliveryDetail } from './types.js'

/** Six columns of eight across landscape A4, so the legend stays on the sheet's page. */
const LEGEND_COLUMNS = 6

/** The sheet's file name: "Pack house report - Flower Season - 2026-11-14.pdf". */
export function packhouseReportFileName(delivery: DeliveryDetail): string {
  return pdfFileName(
    ['Pack house report', delivery.client_name ?? delivery.product],
    delivery.delivery_date,
  )
}

/** Per-line figures and their column totals, exactly as the sheet adds them up. */
export function reportRows(delivery: DeliveryDetail) {
  const rows = delivery.lines.map((line) => {
    const outcome = lineOutcome(line)
    const isCounted = line.quantity_received !== null
    return {
      id: line.id,
      variety: line.product_name,
      length: line.stem_length_cm,
      sent: line.quantity_sent,
      received: isCounted ? outcome.received : null,
      primary: isCounted ? line.rejected_primary : null,
      secondary: isCounted ? line.rejected_secondary : null,
      rejected: isCounted ? outcome.rejected : null,
      accepted: isCounted ? outcome.accepted : null,
      codes: line.rejection_codes,
    }
  })
  const sum = (pick: (row: (typeof rows)[number]) => number | null) =>
    rows.reduce((total, row) => total + (pick(row) ?? 0), 0)
  return {
    rows,
    totals: {
      sent: sum((row) => row.sent),
      received: sum((row) => row.received),
      primary: sum((row) => row.primary),
      secondary: sum((row) => row.secondary),
      rejected: sum((row) => row.rejected),
      accepted: sum((row) => row.accepted),
    },
  }
}

function legendColumns(): number[][] {
  const perColumn = Math.ceil(REJECTION_CODE_NUMBERS.length / LEGEND_COLUMNS)
  return Array.from({ length: LEGEND_COLUMNS }, (_, index) =>
    REJECTION_CODE_NUMBERS.slice(index * perColumn, (index + 1) * perColumn),
  )
}

const count = (value: number | null): string => (value === null ? '' : formatQuantity(value))

/**
 * The owner's pack house report: the intake and QC sheet for one session,
 * laid out like the industry "product quality check & receipt confirmation"
 * sheet, issued by Rasko. A4, ink on white, through the shared document
 * overlay; only the owner opens it, and only the owner decides who gets it.
 */
export function PackhouseReport({
  delivery,
  company,
  onClose,
}: {
  delivery: DeliveryDetail
  company: CompanySettings | null
  onClose: () => void
}) {
  const { rows, totals } = reportRows(delivery)
  const isCounted = delivery.status === 'received'
  const companyName = company?.company_name ?? 'Rasko Sweet Scent'
  // Who issued it and who it is for lead the facts, so the sheet fits one page.
  const facts: Array<[string, string | null]> = [
    ['Prepared by', companyName],
    ...(delivery.client_name ? [['Prepared for', delivery.client_name] as [string, string]] : []),
    ['Product', delivery.product],
    ['Gate pass number', delivery.gatepass_number],
    ['Delivery note number', delivery.delivery_note_number],
    ['Goods received note', delivery.grn_number],
    [
      'Arrival temperature',
      delivery.arrival_temp_c === null ? null : `${delivery.arrival_temp_c} °C`,
    ],
    ['Filled by duty clerk', delivery.duty_clerk],
    ['QA/QC confirmed by', delivery.qc_officer],
    ['Pack house manager', delivery.packhouse_manager],
  ]

  return (
    <DocumentOverlay
      onClose={onClose}
      fileName={packhouseReportFileName(delivery)}
      orientation="landscape"
    >
      {/* Landscape: nine columns of figures read across A4 at full size. */}
      <DocumentPage className="doc-page--landscape packhouse-report">
        <header className="doc-header">
          <div>
            <DocumentMark />
            <p className="doc-company">{companyName}</p>
            {company?.address ? <p className="doc-meta">{company.address}</p> : null}
            {company?.phone ? <p className="doc-meta">{formatPhone(company.phone)}</p> : null}
            {company?.email ? <p className="doc-meta">{company.email}</p> : null}
          </div>
          <div className="doc-title-block">
            {/* Headed by the pack house, as the buyer's sheet is ("KABUKU PACKHOUSE"). */}
            <h1 className="doc-title">{company?.packhouse_name ?? DEFAULT_PACKHOUSE_NAME}</h1>
            <p className="doc-meta">
              Pack house report · product quality check and receipt confirmation
            </p>
            <p className="doc-meta">
              Week {delivery.week} · {formatDate(delivery.delivery_date)}
            </p>
          </div>
        </header>

        <div className="doc-rule" />

        <dl className="packhouse-report__facts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="doc-label">{label}</dt>
              <dd>{value ?? '—'}</dd>
            </div>
          ))}
        </dl>

        {isCounted ? null : (
          <p className="doc-meta">
            The QC counts for this intake have not been recorded yet; only the quantities as
            delivered are shown.
          </p>
        )}

        <table className="doc-table packhouse-report__table">
          <thead>
            <tr>
              <th>Variety</th>
              <th className="rsk-numeric">Stem length (cm)</th>
              <th className="rsk-numeric">Quantity as per delivery note</th>
              <th className="rsk-numeric">Actual quantity received</th>
              <th className="rsk-numeric">Rejected at primary QC</th>
              <th className="rsk-numeric">Rejected at secondary QC</th>
              <th className="rsk-numeric">Total rejected</th>
              <th className="rsk-numeric">Total accepted</th>
              <th>Rejection reason codes</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.variety}</td>
                <td className="rsk-numeric">{row.length ?? ''}</td>
                <td className="rsk-numeric">{formatQuantity(row.sent)}</td>
                <td className="rsk-numeric">{count(row.received)}</td>
                <td className="rsk-numeric">{count(row.primary)}</td>
                <td className="rsk-numeric">{count(row.secondary)}</td>
                <td className="rsk-numeric">{count(row.rejected)}</td>
                <td className="rsk-numeric">{count(row.accepted)}</td>
                <td>{row.codes.join(', ')}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="doc-total-row">
              <td colSpan={2}>Total</td>
              <td className="rsk-numeric">{formatQuantity(totals.sent)}</td>
              <td className="rsk-numeric">{isCounted ? formatQuantity(totals.received) : ''}</td>
              <td className="rsk-numeric">{isCounted ? formatQuantity(totals.primary) : ''}</td>
              <td className="rsk-numeric">{isCounted ? formatQuantity(totals.secondary) : ''}</td>
              <td className="rsk-numeric">{isCounted ? formatQuantity(totals.rejected) : ''}</td>
              <td className="rsk-numeric">{isCounted ? formatQuantity(totals.accepted) : ''}</td>
              <td />
            </tr>
          </tfoot>
        </table>

        {delivery.notes ? (
          <section>
            <p className="doc-label">Other remarks</p>
            <p>{delivery.notes}</p>
          </section>
        ) : null}

        <section aria-label="Quality codes" className="packhouse-report__legend-block">
          <p className="packhouse-report__legend-head">
            <span className="doc-label">Quality codes</span>
            <span className="doc-meta">
              Accepted is the quantity received less the stems rejected at both QC checks.
            </span>
          </p>
          <div className="packhouse-report__legend">
            {legendColumns().map((column, index) => (
              <ol key={index} className="packhouse-report__codes">
                {column.map((code) => (
                  <li key={code}>
                    <span className="rsk-numeric">{code}</span> {rejectionLabel(code)}
                  </li>
                ))}
              </ol>
            ))}
          </div>
        </section>
      </DocumentPage>
    </DocumentOverlay>
  )
}
