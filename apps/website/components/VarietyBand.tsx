import { site } from '../content/site'

/** Copies of the name run laid end to end, so the scrub never shows an edge. */
const COPIES = 4

/**
 * A band of the variety names in display type, moved sideways by the scroll
 * (components/motion/ScrollMotion.tsx, `.rw-band__track`).
 *
 * Decorative and hidden from assistive technology: every name here already
 * appears as a heading in the section above, and reading it four times over
 * would be noise.
 */
export function VarietyBand() {
  const names = site.varieties.items.flatMap((variety) => [
    { text: variety.tradeName ?? variety.label, isBotanical: false },
    ...(variety.botanicalName !== null ? [{ text: variety.botanicalName, isBotanical: true }] : []),
  ])

  return (
    <div className="rw-band" aria-hidden="true">
      <div className="rw-band__track">
        {Array.from({ length: COPIES }, (_, copy) =>
          names.map((name) => (
            <span
              className={
                name.isBotanical ? 'rw-band__word rw-band__word--outline' : 'rw-band__word'
              }
              key={`${copy}-${name.text}`}
            >
              {name.text}
            </span>
          )),
        )}
      </div>
    </div>
  )
}
