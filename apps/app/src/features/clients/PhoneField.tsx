'use client'

import { Check, ChevronDown, Search } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Input } from '@rasko/ui'

import { flagUrl } from './flags.js'
import { countries, countryOfTyped, searchCountries } from './phone.js'
import type { CountryCode } from './phone.js'
import './phoneField.css'

export interface PhoneValue {
  country: CountryCode
  /** As typed, in the country's own format; `toE164` turns it into the stored number. */
  national: string
}

interface Props {
  value: PhoneValue
  onChange: (next: PhoneValue) => void
}

function Flag({ code }: { code: string }) {
  const url = flagUrl(code)
  // Decorative: the country's name is always written beside it.
  return url ? (
    <img className="phone-field__flag" src={url} alt="" loading="lazy" width={21} height={14} />
  ) : (
    <span className="phone-field__flag phone-field__flag--none" aria-hidden="true" />
  )
}

/**
 * A phone number with its country: a searchable country list (flag, name,
 * dial code) beside the number box. Lives inside a `Field`, whose label names
 * the number box; the country button names itself.
 */
export function PhoneField({ value, onChange }: Props) {
  const all = useMemo(() => countries(), [])
  const listId = useId()
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const selected = all.find((country) => country.code === value.country) ?? all[0]!
  const matches = useMemo(() => searchCountries(all, query), [all, query])

  useEffect(() => {
    if (!isOpen) return
    searchRef.current?.focus()
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [isOpen])

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      // Optional call: jsdom has no scrollIntoView; every WebView does.
      ?.scrollIntoView?.({ block: 'nearest' })
  }, [active])

  function open() {
    setQuery('')
    setActive(
      Math.max(
        0,
        all.findIndex((country) => country.code === value.country),
      ),
    )
    setIsOpen(true)
  }

  function close() {
    setIsOpen(false)
    buttonRef.current?.focus()
  }

  function choose(code: CountryCode) {
    onChange({ ...value, country: code })
    close()
  }

  function onSearchKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((index) => Math.min(matches.length - 1, index + 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => Math.max(0, index - 1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const match = matches[active]
      if (match) choose(match.code)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation() // closes the list, not the dialog around the form
      close()
    }
  }

  function onNumber(national: string) {
    // "+31 20 …" typed straight in moves the country to match.
    onChange({ country: countryOfTyped(national) ?? value.country, national })
  }

  return (
    <div className="phone-field" ref={rootRef}>
      <div className="phone-field__row">
        <button
          ref={buttonRef}
          type="button"
          className="phone-field__country"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label={`Country: ${selected.name}, +${selected.dialCode}. Change country`}
          onClick={() => (isOpen ? close() : open())}
        >
          <Flag code={selected.code} />
          <span className="phone-field__dial rsk-numeric">+{selected.dialCode}</span>
          <ChevronDown size={14} aria-hidden="true" />
        </button>
        <Input
          value={value.national}
          onChange={(event) => onNumber(event.target.value)}
          inputMode="tel"
          autoComplete="tel-national"
        />
      </div>

      {isOpen ? (
        <div className="phone-field__panel">
          <div className="phone-field__search">
            <Search size={15} aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              className="phone-field__search-input"
              placeholder="Country or code"
              aria-label="Search countries"
              aria-controls={listId}
              aria-activedescendant={
                matches[active] ? `${listId}-${matches[active]!.code}` : undefined
              }
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setActive(0)
              }}
              onKeyDown={onSearchKey}
            />
          </div>
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label="Countries"
            className="phone-field__list"
          >
            {matches.length === 0 ? (
              <li className="phone-field__empty">No country matches “{query}”.</li>
            ) : (
              matches.map((country, index) => (
                <li
                  key={country.code}
                  id={`${listId}-${country.code}`}
                  role="option"
                  aria-selected={country.code === value.country}
                  data-index={index}
                  data-active={index === active || undefined}
                  className="phone-field__option"
                  onPointerMove={() => setActive(index)}
                  onClick={() => choose(country.code)}
                >
                  <Flag code={country.code} />
                  <span className="phone-field__name">{country.name}</span>
                  <span className="phone-field__dial rsk-numeric">+{country.dialCode}</span>
                  {country.code === value.country ? <Check size={14} aria-hidden="true" /> : null}
                </li>
              ))
            )}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
