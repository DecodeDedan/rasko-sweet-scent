/**
 * Country flags as bundled SVG files (country-flag-icons, MIT), never emoji:
 * the brand rules forbid emoji in the UI, and Windows does not draw flag
 * emoji at all. Each flag is its own asset in the build, so a list of 250
 * countries loads only the flags that are scrolled into view, offline.
 *
 * The package does not export its .svg files, so they are globbed from disk.
 */
// ?no-inline: Vite would otherwise embed every flag under 4 kB in the bundle.
const FILES = import.meta.glob<string>('../../../node_modules/country-flag-icons/3x2/*.svg', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
})

// Two-letter ISO codes only: the set also holds GB-ENG.svg and the like,
// whose last two letters would otherwise shadow real codes (NG, Nigeria).
const BY_CODE: ReadonlyMap<string, string> = new Map(
  Object.entries(FILES).flatMap(([path, url]) => {
    const code = /\/([A-Z]{2})\.svg$/.exec(path)?.[1]
    return code ? [[code, url] as const] : []
  }),
)

/** The flag's URL, or null for a code the flag set lacks. */
export function flagUrl(code: string): string | null {
  return BY_CODE.get(code.toUpperCase()) ?? null
}

/** How many flags the build carries; a guard against the glob silently matching nothing. */
export const FLAG_COUNT = BY_CODE.size
