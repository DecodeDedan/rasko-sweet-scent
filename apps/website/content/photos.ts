/**
 * GENERATED FILE. Do not edit.
 *
 * Written by scripts/build-photos.mjs from photos.manifest.json.
 * To change a photograph or its alt text, edit the manifest and re-run:
 *   pnpm --filter @rasko/website photos
 */

export type Photo = {
  /** Basename of the exported files in /public/photos. */
  readonly name: string
  /** Describes what is in the frame, for people who cannot see it. */
  readonly alt: string
  /** Exported widths, ascending. Used to build the srcset. */
  readonly widths: readonly number[]
  /** Intrinsic size of the original, so the browser can reserve the space. */
  readonly width: number
  readonly height: number
  /**
   * Set only on licensed reference photography that the farm did not shoot.
   * Null on the farm's own originals. The privacy page lists every credit: that is
   * the licence condition, not a nicety.
   */
  readonly credit: {
    readonly license: string
    readonly licenseUrl: string
    readonly artist: string
    readonly url: string
  } | null
}

export const photos = {
  'field-silver-sky': {
    name: 'field-silver-sky',
    alt: "A silver-blue eucalyptus growing in an open field bed, its branches reaching across a bright sky.",
    credit: null,
    widths: [640, 960, 1200],
    width: 1200,
    height: 1600,
  },
  'variety-silver': {
    name: 'variety-silver',
    alt: "A Baby Blue eucalyptus in a field bed, its stems covered from base to tip in round silver-blue leaves.",
    credit: null,
    widths: [640, 960, 1200],
    width: 1200,
    height: 1600,
  },
  'variety-gunni': {
    name: 'variety-gunni',
    alt: "A Gunni eucalyptus in a field bed, long narrow green leaves with copper new growth at the tips.",
    credit: null,
    widths: [640, 960, 1200],
    width: 1200,
    height: 1600,
  },
  'variety-parvifolia': {
    name: 'variety-parvifolia',
    alt: "Parvifolia eucalyptus, small pointed blue-green leaves set closely along fine branching stems.",
    credit: null,
    widths: [640, 960, 1200],
    width: 1200,
    height: 1600,
  },
  'variety-globulus': {
    name: 'variety-globulus',
    alt: "A Globulus eucalyptus bush, broad rounded green leaves on red stems with bronze new growth.",
    credit: null,
    widths: [640, 960, 1200],
    width: 1200,
    height: 1600,
  },
  'variety-silver-dollar': {
    name: 'variety-silver-dollar',
    alt: "Silver Dollar eucalyptus, rounded silver-grey leaves overlapping along a stem.",
    credit: {"license":"CC BY 4.0","licenseUrl":"https://creativecommons.org/licenses/by/4.0","artist":"Tournasol7","url":"https://commons.wikimedia.org/wiki/File:Eucalyptus_cinerea_Silver_Dollar_in_Parc_de_la_Tete_d%27Or_(2).jpg"},
    widths: [640, 960, 1280],
    width: 1500,
    height: 2000,
  },
  'variety-cinerea': {
    name: 'variety-cinerea',
    alt: "Cinerea eucalyptus, rounded grey-green leaves edged in pink, in pairs set straight onto the stem.",
    credit: {"license":"CC BY 3.0 US","licenseUrl":"https://creativecommons.org/licenses/by/3.0/us/deed.en","artist":"Forest and Kim Starr","url":"https://commons.wikimedia.org/wiki/File:Starr-110331-4506-Eucalyptus_cinerea-leaves-Shibuya_Farm_Kula-Maui_(24988511871).jpg"},
    widths: [640, 960, 1280],
    width: 1500,
    height: 2000,
  },
  'rss-plantation': {
    name: 'rss-plantation',
    alt: "Rows of young Baby Blue eucalyptus in red-soil field beds on the Rasko Sweet Scent plantation, with cypress trees behind.",
    credit: null,
    widths: [640, 960],
    width: 960,
    height: 1280,
  },
  'cut-stems': {
    name: 'cut-stems',
    alt: "Freshly cut eucalyptus stems laid against a timber wall, cut ends turned to face the same way.",
    credit: null,
    widths: [640, 960, 1200],
    width: 1200,
    height: 1600,
  },
  'sorting': {
    name: 'sorting',
    alt: "Cut eucalyptus being sorted into bunches on a bench, with the stem ends gathered and aligned.",
    credit: null,
    widths: [640, 960, 1200],
    width: 1200,
    height: 1600,
  },
  'bunch-tied': {
    name: 'bunch-tied',
    alt: "A tied bunch of eucalyptus resting on card, its stems trimmed level across the base.",
    credit: null,
    widths: [640, 960, 1200],
    width: 1200,
    height: 1600,
  },
  'shed-rows': {
    name: 'shed-rows',
    alt: "Cut eucalyptus held in quantity inside the packing shed, banked in rows against a timber wall.",
    credit: null,
    widths: [640, 960, 1200],
    width: 1200,
    height: 1600,
  },
  'shed-wide': {
    name: 'shed-wide',
    alt: "The packing shed seen wide, filled with cut eucalyptus waiting to be graded and tied.",
    credit: null,
    widths: [640, 960, 1280],
    width: 1600,
    height: 1200,
  },
} as const satisfies Record<string, Photo>

export type PhotoName = keyof typeof photos
