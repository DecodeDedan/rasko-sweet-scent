import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { DocumentMark, DocumentPage } from '../DocumentPage.js'

// Every component that opens a printable document, read as source.
const SOURCES = import.meta.glob<string>('../../features/**/*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
})

describe('the logo on every document (owner, 2026-12-09)', () => {
  it('puts a faint watermark on the page and a mark at its head', () => {
    const { container } = render(
      <DocumentPage className="extra">
        <DocumentMark />
        <p>Body</p>
      </DocumentPage>,
    )
    const page = container.querySelector('article')!
    expect(page.className).toBe('doc-page extra')
    expect(page.querySelector('img.doc-watermark')).not.toBeNull()
    expect(page.querySelector('img.doc-mark')).not.toBeNull()
  })

  it('leaves no document without the logo', () => {
    const documents = Object.entries(SOURCES).filter(
      ([path, source]) => !path.includes('__tests__') && source.includes('<DocumentOverlay'),
    )
    // Invoice, receipt, order summary, payslip, count sheet, statement, pack house.
    expect(documents.length).toBeGreaterThanOrEqual(7)
    const bare = documents
      .filter(([, source]) => !source.includes('<DocumentPage') && !source.includes('<BrandMark'))
      .map(([path]) => path)
    expect(bare).toEqual([])
  })
})
