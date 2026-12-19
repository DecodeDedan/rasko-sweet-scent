/**
 * Every business fact the website states, in one file.
 *
 * WHY THIS FILE EXISTS
 * The site is a trade page. A florist reading it wants stem lengths, bunch
 * counts, lead times and a phone number, and a wrong figure here is worse than
 * a missing one: it produces an order that cannot be filled. So no component
 * anywhere in this site contains a business fact. They all read from here.
 *
 * HOW TO FILL IT IN
 * A fact we do not have yet is `null`. That is deliberate and it is enforced:
 *
 *   - Components omit a null field completely. Nothing renders a placeholder,
 *     so a visitor never reads "TBD" and never reads an invented number.
 *   - `scripts/check-content.mjs` lists what is still null, and fails the build
 *     if one of the REQUIRED facts is missing. Run `pnpm content` to see the
 *     outstanding list at any time.
 *
 * Replace a null with the real value once the client confirms it. Nothing else
 * needs to change: the layout already has a place for every field.
 *
 * This follows the repository rule in CLAUDE.md for unanswered client
 * questions: never invent a value silently, never bury one in code. The
 * corresponding open items are PRD section 12 questions 1 and 2.
 */

import type { PhotoName } from './photos'

/** A fact awaiting confirmation from the client. Rendered as nothing. */
export type Fact<T> = T | null

/**
 * How a variety is cut. Project owner, 2026-09-26: every variety is sold both
 * ways. Trade meanings, for client sign-off: a standard is one straight stem;
 * a spray is a branched stem carrying side shoots.
 */
export type StemForm = 'standard' | 'spray'

export type Variety = {
  /**
   * What we call it on the page. These two names describe what is visible in
   * the photographs rather than asserting a cultivar, because the cultivar has
   * not been confirmed. Once `tradeName` is filled in, it takes over.
   */
  readonly label: string
  /** The name the trade buys it under, e.g. "Baby Blue". */
  readonly tradeName: Fact<string>
  /** e.g. "Eucalyptus pulverulenta". Set italic by the Varieties section. */
  readonly botanicalName: Fact<string>
  readonly photo: PhotoName
  /** Describes the plant. Safe to write from the photographs. */
  readonly description: string
  /** The forms it is cut in (standard, spray, or both). */
  readonly forms: readonly StemForm[]
  /** Length grades per form (project owner, 2026-12-19), e.g. "40 to 80 cm". */
  readonly lengths: Readonly<Record<StemForm, string>>
  /**
   * What the pinned 3D study says while this variety is on screen. Each note
   * restates the description, so the study makes no claim of its own.
   */
  readonly study: readonly { readonly title: string; readonly body: string }[]
  /** Specification rows. A null value drops its row from the table. */
  readonly spec: {
    /** e.g. "10 stems" */
    readonly bunchSize: Fact<string>
    /** e.g. "14 to 21 days" */
    readonly vaseLife: Fact<string>
    /** e.g. "Year round" or "March to October" */
    readonly availability: Fact<string>
  }
}

export const site = {
  name: 'Rasko Sweet Scent',

  /** Confirmed by the project owner, 2026-09-24. */
  slogan: 'All that nature gives.',

  /**
   * The site's public address, with no
   * trailing slash. While null, the build omits
   * everything that needs an absolute URL: the canonical link, the sitemap
   * entries, the share image and the JSON-LD `url` / `logo`. The page still
   * indexes without them; with them it indexes faster and previews properly.
   */
  url: 'https://www.raskosweetscent.com' as Fact<string>,

  /**
   * What a search result shows. The title leads with the brand, because a
   * search for the name must land here; the description carries the terms a
   * trade buyer types: Baby Blue, eucalyptus, foliage, Molo, Nakuru, Kenya.
   */
  seo: {
    title: 'Rasko Sweet Scent | Fresh Eucalyptus Foliage, Kenya',
    description:
      'Rasko Sweet Scent grows Baby Blue, Silver Dollar, Parvifolia, Globulus, Gunni and Cinerea eucalyptus in Molo, Nakuru County, cut as standard stems or sprays for florists and decorators in Kenya.',
    /** What the business knows about, for the structured data. */
    topics: [
      'Eucalyptus',
      'Baby Blue eucalyptus',
      'Eucalyptus pulverulenta',
      'Silver Dollar eucalyptus',
      'Eucalyptus cinerea',
      'Eucalyptus gunnii',
      'Eucalyptus parvifolia',
      'Eucalyptus globulus',
      'Cut foliage',
      'Floral greenery',
    ],
  },

  /** Used for the page title and the meta description. */
  summary:
    'A eucalyptus farm in Nakuru, Kenya, supplying fresh-cut foliage to florists, decorators and wholesalers.',

  hero: {
    headline: 'Eucalyptus foliage, cut and graded by experts.',
    standfirst:
      'We grow it ourselves in Molo, Nakuru County, sort it by hand, and tie it into bunches before it leaves the farm. Tell us what you need and the day you need it.',
    photo: 'field-silver-sky',
  },

  varieties: {
    heading: 'What we grow',
    // Baby Blue, Parvifolia, Globulus and Gunni were confirmed by the project
    // owner 2026-09-24 with a named photograph of each, and their descriptions
    // state only what those photographs show. Silver Dollar and Cinerea, and
    // every length, come from the owner's list of 2026-12-19. They have no
    // farm photograph yet: theirs are licensed, and credited on the privacy page.
    intro: 'Six eucalyptus varieties, every one of them cut as a standard stem or a spray.',
    /** Shown once beside the cards, so each card can simply say "Standard · Spray". */
    forms: {
      standard: { name: 'Standard', body: 'One straight stem, with leaf along its length.' },
      spray: { name: 'Spray', body: 'A branched stem carrying side shoots.' },
    } satisfies Record<StemForm, { name: string; body: string }>,
    items: [
      {
        label: 'Silver-blue eucalyptus',
        // Baby Blue is the specialty of the farm (project owner, 2026-09-23).
        tradeName: 'Baby Blue',
        botanicalName: 'Eucalyptus pulverulenta',
        photo: 'variety-silver',
        description:
          'Round leaves in close opposite pairs, matt silver over blue-green, running the whole length of the stem. It keeps much of its colour and its scent as it dries.',
        forms: ['standard', 'spray'],
        lengths: { standard: '40 to 80 cm', spray: '50 to 80 cm' },
        study: [
          {
            title: 'Round leaves, in pairs',
            body: 'Close opposite pairs from base to tip, each at a right angle to the one below, which is why a stem looks full from any side.',
          },
          {
            title: 'Silver over blue-green',
            body: 'A matt, powdery finish over blue-green. It keeps much of its colour and its scent as it dries.',
          },
        ],
        spec: {
          bunchSize: null,
          vaseLife: null,
          availability: null,
        },
      },
      {
        label: 'Coin-leaf eucalyptus',
        tradeName: 'Silver Dollar',
        // The trade sells two species as Silver Dollar (E. cinerea and
        // E. polyanthemos); the farm has not said which this one is.
        botanicalName: null,
        photo: 'variety-silver-dollar',
        description: 'Rounded leaves in silver-green, the coin shape that gives it its name.',
        forms: ['standard', 'spray'],
        lengths: { standard: '50 to 80 cm', spray: '50 to 80 cm' },
        study: [
          {
            title: 'Round as a coin',
            body: 'Rounded, silver-green leaves, the shape that gives it its name.',
          },
          {
            title: 'Graded by length',
            body: 'Sorted from 50 to 80 cm, as a standard stem or a spray.',
          },
        ],
        spec: {
          bunchSize: null,
          vaseLife: null,
          availability: null,
        },
      },
      {
        label: 'Small-leaf eucalyptus',
        tradeName: 'Parvifolia',
        botanicalName: 'Eucalyptus parvifolia',
        photo: 'variety-parvifolia',
        description:
          'Small, pointed blue-green leaves set closely along fine, branching stems. A light, airy filler.',
        forms: ['standard', 'spray'],
        lengths: { standard: '50 to 80 cm', spray: '50 to 80 cm' },
        study: [
          {
            title: 'Small and pointed',
            body: 'Small, pointed blue-green leaves, set closely along the stem.',
          },
          {
            title: 'Fine and branching',
            body: 'Fine stems that branch as they grow, which is what makes it a light, airy filler.',
          },
        ],
        spec: {
          bunchSize: null,
          vaseLife: null,
          availability: null,
        },
      },
      {
        label: 'Broad-leaf eucalyptus',
        tradeName: 'Globulus',
        botanicalName: 'Eucalyptus globulus',
        photo: 'variety-globulus',
        description:
          'Broad, rounded green leaves on red stems, the new growth coming through bronze and red.',
        forms: ['standard', 'spray'],
        lengths: { standard: '50 to 80 cm', spray: '50 to 80 cm' },
        study: [
          {
            title: 'Broad and rounded',
            body: 'Broad, rounded green leaves along the length of the stem.',
          },
          {
            title: 'Red stems, bronze growth',
            body: 'The stems are red, and new growth comes through bronze and red.',
          },
        ],
        spec: {
          bunchSize: null,
          vaseLife: null,
          availability: null,
        },
      },
      {
        label: 'Long-leaf eucalyptus',
        tradeName: 'Gunni',
        botanicalName: 'Eucalyptus gunnii',
        photo: 'variety-gunni',
        description:
          'Long, narrow green leaves on slender stems, with copper and orange new growth at the tips.',
        forms: ['standard', 'spray'],
        lengths: { standard: '50 to 80 cm', spray: '50 to 80 cm' },
        study: [
          {
            title: 'Long and narrow',
            body: 'Long, narrow green leaves carried on slender stems.',
          },
          {
            title: 'Copper at the tips',
            body: 'New growth comes through copper and orange at the tip of each stem.',
          },
        ],
        spec: {
          bunchSize: null,
          vaseLife: null,
          availability: null,
        },
      },
      {
        label: 'Heart-leaf eucalyptus',
        tradeName: 'Cinerea',
        botanicalName: 'Eucalyptus cinerea',
        photo: 'variety-cinerea',
        description:
          'Silver-grey leaves, round to heart-shaped, in opposite pairs set straight onto the stem under a waxy bloom.',
        forms: ['standard', 'spray'],
        lengths: { standard: '50 to 80 cm', spray: '50 to 80 cm' },
        study: [
          {
            title: 'Round to heart-shaped',
            body: 'Leaves in opposite pairs, set straight onto the stem with no stalk between.',
          },
          {
            title: 'Silver-grey, waxy',
            body: 'A waxy bloom over the leaf gives it its silver-grey colour.',
          },
        ],
        spec: {
          bunchSize: null,
          vaseLife: null,
          availability: null,
        },
      },
    ] satisfies readonly Variety[],
  },

  /**
   * A genuine sequence, which is the only reason the steps carry numbers.
   * Every line here describes something visible in the photograph beside it.
   */
  process: {
    heading: 'How an order is filled',
    steps: [
      {
        title: 'Cut',
        body: 'Stems are cut from the field beds by hand and carried in to the shed.',
        photo: 'cut-stems',
      },
      {
        title: 'Sort',
        body: 'Every stem is sorted by its length and by the condition of its leaf.',
        photo: 'sorting',
      },
      {
        title: 'Tie',
        body: 'Sorted stems are gathered into bunches and the ends trimmed level.',
        photo: 'bunch-tied',
      },
      {
        title: 'Hold',
        body: 'Bunches are kept in the packing shed until the time they are dispatched.',
        photo: 'shed-rows',
      },
    ],
  },

  farm: {
    heading: 'The farm',
    body: [
      'The eucalyptus grows outdoors in red-soil field beds, not under glass. Plants are cut back and left to regrow, so the same beds carry one crop after another.',
      'Cutting, sorting and tying all happen on site. Nothing is bought in and passed on.',
    ],
    photo: 'shed-wide',
    /**
     * The figures a buyer assessing capacity would ask for. Each renders as a
     * large tabular-numeral figure when set, and disappears when null.
     */
    figures: {
      /** e.g. { value: '1,200', unit: 'bunches a week' } */
      weeklyOutput: null as Fact<{ value: string; unit: string }>,
      plantedArea: null as Fact<{ value: string; unit: string }>,
      cuttingDays: null as Fact<{ value: string; unit: string }>,
    },
  },

  /**
   * The pinned 3D study: all six varieties in turn, the stem reshaping to
   * each one's leaf. The notes live on each variety (`study` above).
   */
  study: {
    eyebrow: 'The six we grow',
  },

  enquiry: {
    heading: 'Send an enquiry',
    body: 'Tell us what you need and we will come back to you on availability and price.',
    /** What a useful first message contains. This is real trade guidance. */
    checklist: [
      'Which variety, and standard or spray',
      'The stem length',
      'How many bunches',
      'The date you need them',
      'Where they are going',
    ],
    /**
     * Pre-filled into the WhatsApp composer so the buyer starts mid-task.
     *
     * DEFERRED, 2026-09-12. A plain greeting is in use. The alternative is a
     * template carrying the checklist above as blank lines, so enquiries arrive
     * already structured. That trades two round trips per enquiry against the
     * people who see a form to fill in and close it instead. Which way that
     * falls depends on how Rasko's buyers actually behave, so it is the
     * client's call and it is not being guessed at here. Revisit with them.
     */
    prefill: 'Hello Rasko Sweet Scent. I would like to enquire about eucalyptus foliage.',
    /**
     * Trade terms. Every one of these renders as a row and vanishes when null,
     * so the section degrades to the checklist alone until they are confirmed.
     */
    terms: {
      minimumOrder: null as Fact<string>,
      leadTime: null as Fact<string>,
      delivery: null as Fact<string>,
      packing: null as Fact<string>,
      payment: null as Fact<string>,
    },
  },

  location: {
    town: 'Nakuru',
    country: 'Kenya',
    /**
     * Street or area. Shown in the footer under the town. Molo confirmed by
     * the project owner, 2026-09-24.
     */
    area: 'Molo' as Fact<string>,
    /** County, for the map card's address line. */
    county: 'Nakuru County',
    /**
     * The farm's pin, as latitude,longitude. Taken from the location the
     * project owner shared on Google Maps, 2026-09-24. A coordinate rather
     * than the shared link: that link is a person's live location and
     * expires, while the pin does not move.
     */
    mapQuery: '-0.3542512, 35.69654',
  },

  map: {
    heading: 'Where we grow',
    body: 'The farm is in the Molo area of Nakuru County, in the Kenyan highlands.',
  },

  contact: {
    /**
     * Optional. International format, digits only, no plus and no spaces.
     * Kenyan mobile 0712 345 678 becomes '254712345678'.
     * The WhatsApp action is omitted while this is null.
     */
    whatsapp: '254724349141' as Fact<string>,
    /** Optional. How the same number is written for a human to read. */
    phoneDisplay: '+254 724 349 141' as Fact<string>,
    email: 'info@raskosweetscent.com' as Fact<string>,
    /** e.g. 'Monday to Saturday, 8am to 5pm' */
    hours: null as Fact<string>,
  },
} as const

/**
 * Facts that would block publishing if the site later needs a hard requirement.
 * Keep this list empty while contact details remain unconfirmed.
 *
 * Everything else is allowed to be missing: the page is designed to read
 * correctly without it.
 */
export const REQUIRED_FACTS = [] as const
