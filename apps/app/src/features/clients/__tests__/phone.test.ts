import { describe, expect, it } from 'vitest'

import { FLAG_COUNT, flagUrl } from '../flags.js'
import { countries, countryOfTyped, searchCountries, splitE164, toE164 } from '../phone.js'

describe('client phones by country', () => {
  it('stores what was typed in the chosen country as +E.164', () => {
    expect(toE164('KE', '0712 004 518')).toBe('+254712004518')
    expect(toE164('UG', '0772 123456')).toBe('+256772123456')
    expect(toE164('NL', '020 123 4567')).toBe('+31201234567')
  })

  it('lets a number typed with its own +, or 00, speak for itself', () => {
    expect(toE164('KE', '+31 20 123 4567')).toBe('+31201234567')
    expect(toE164('KE', '0031 20 123 4567')).toBe('+31201234567')
    expect(countryOfTyped('+44 20 7946 0958')).toBe('GB')
    expect(countryOfTyped('0712 004 518')).toBeNull()
  })

  it('refuses a number the country does not issue, not only a wrong length', () => {
    expect(toE164('KE', '12345')).toBeNull()
    // Right length for Kenya, but no Kenyan number starts 0012… (max metadata).
    expect(toE164('KE', '0012 345 678')).toBeNull()
    expect(toE164('KE', '')).toBeNull()
  })

  it('opens a stored number on its own country, in its national form', () => {
    expect(splitE164('+31201234567')).toEqual({ country: 'NL', national: '020 123 4567' })
    expect(splitE164(null)).toEqual({ country: 'KE', national: '' })
  })

  it('lists Kenya first, then countries by name, and finds them by name, code or dial code', () => {
    const list = countries()
    expect(list[0]).toMatchObject({ code: 'KE', name: 'Kenya', dialCode: '254' })
    expect(list.length).toBeGreaterThan(200)
    expect(searchCountries(list, 'cote').map((c) => c.code)).toContain('CI') // Côte d’Ivoire
    expect(searchCountries(list, 'nl').map((c) => c.code)).toContain('NL')
    expect(searchCountries(list, '+256').map((c) => c.code)).toEqual(['UG'])
    expect(searchCountries(list, 'zzzz')).toEqual([])
  })

  it('has a flag file for the countries and never mistakes a sub-national flag for one', () => {
    expect(FLAG_COUNT).toBeGreaterThan(240)
    expect(flagUrl('ke')).toMatch(/KE\.svg/)
    // GB-ENG.svg must not have become Nigeria's flag.
    expect(flagUrl('NG')).toMatch(/\/NG\.svg/)
    expect(flagUrl('XX')).toBeNull()
  })
})
