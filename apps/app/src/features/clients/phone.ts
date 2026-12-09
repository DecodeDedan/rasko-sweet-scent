import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
} from 'libphonenumber-js/max'
import type { CountryCode } from 'libphonenumber-js/max'

/**
 * Client phones by country (FR-3.1, widened for buyers abroad).
 *
 * The user picks the client's country, then keys the number the way that
 * country writes it; this turns the pair into the +E.164 form the database
 * stores (clients.phone check constraint) and back again for editing.
 *
 * `max` metadata, not the default `min`: `min` checks length only, so a
 * Kenyan number with a wrong prefix would pass. The difference is ~20 kB
 * gzipped, and this number is printed on invoices.
 */

export type { CountryCode }

export interface Country {
  code: CountryCode
  name: string
  /** Without the plus: "254". */
  dialCode: string
}

/** The farm is Kenyan; most clients are too. */
export const DEFAULT_COUNTRY: CountryCode = 'KE'

let cached: Country[] | null = null

function regionName(code: string): string {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code
  } catch {
    // A runtime without region names still gets a usable, searchable list.
    return code
  }
}

/** Every country the numbering metadata knows, by English name, Kenya first. */
export function countries(): Country[] {
  if (cached) return cached
  const list = getCountries().map((code) => ({
    code,
    name: regionName(code),
    dialCode: getCountryCallingCode(code),
  }))
  list.sort((a, b) =>
    a.code === DEFAULT_COUNTRY ? -1 : b.code === DEFAULT_COUNTRY ? 1 : a.name.localeCompare(b.name),
  )
  cached = list
  return cached
}

const fold = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/** Matches a name ("neth", "cote"), an ISO code ("NL") or a dial code ("+31", "31"). */
export function searchCountries(list: readonly Country[], query: string): Country[] {
  const term = fold(query.trim())
  if (!term) return [...list]
  const digits = term.replace(/^\+/, '')
  return list.filter(
    (country) =>
      fold(country.name).includes(term) ||
      country.code.toLowerCase() === term ||
      (/^\d+$/.test(digits) && country.dialCode.startsWith(digits)),
  )
}

/**
 * The stored form of what was typed, or null if it is not a valid number.
 * A number typed with its own "+" or "00" prefix speaks for itself; anything
 * else is read in the chosen country's national format.
 */
export function toE164(country: CountryCode, typed: string): string | null {
  const text = typed.trim()
  if (!text) return null
  const international = text.startsWith('+') || text.startsWith('00')
  const phone = international
    ? parsePhoneNumberFromString(text.startsWith('00') ? `+${text.slice(2)}` : text)
    : parsePhoneNumberFromString(text, country)
  return phone?.isValid() ? phone.number : null
}

/** A stored number split back into its country and national form, for editing. */
export function splitE164(stored: string | null | undefined): {
  country: CountryCode
  national: string
} {
  const phone = stored ? parsePhoneNumberFromString(stored) : undefined
  if (!phone?.country) return { country: DEFAULT_COUNTRY, national: stored ?? '' }
  return { country: phone.country, national: phone.formatNational() }
}

/** The country a typed international number belongs to, so the picker can follow it. */
export function countryOfTyped(typed: string): CountryCode | null {
  const text = typed.trim()
  if (!text.startsWith('+') && !text.startsWith('00')) return null
  const phone = parsePhoneNumberFromString(text.startsWith('00') ? `+${text.slice(2)}` : text)
  return phone?.country ?? null
}
