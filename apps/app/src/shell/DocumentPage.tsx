'use client'

import type { ReactNode } from 'react'
import { cx } from '@rasko/ui'

import { BrandMark } from './BrandMark.js'

/** The watermark's height in CSS px: a third of a portrait A4 page. */
const WATERMARK_HEIGHT = 360
/** The header mark's height: beside the company name and its address lines. */
const HEADER_MARK_HEIGHT = 56

/**
 * One A4 document page carrying the farm's monogram as a faint watermark
 * (owner, 2026-12-09: every document the app produces carries the logo). The
 * watermark sits behind the content on screen and, in print, is fixed to the
 * paper, so every printed page of a long document carries it.
 *
 * The invoice keeps its own mark and watermark, drawn to match the paper book.
 */
export function DocumentPage({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <article className={cx('doc-page', className)}>
      <BrandMark height={WATERMARK_HEIGHT} className="doc-watermark" />
      {children}
    </article>
  )
}

/** The monogram at the head of a document, beside the company's name. */
export function DocumentMark() {
  return <BrandMark height={HEADER_MARK_HEIGHT} className="doc-mark" />
}
