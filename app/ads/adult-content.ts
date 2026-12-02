// AdSense won't serve ads on a site with sexually explicit content, so the
// site leaves adult games and adult tags out entirely: no pages, no list
// entries, no sitemap entries and no market stats.

const sexualContentTagId = 12095
const nudityTagId = 6650
const hentaiTagId = 9130
const sexualThemesTagId = 40500

const adultGameTagIds = [sexualContentTagId, nudityTagId, hentaiTagId]

export const adultTagIds: ReadonlySet<number> = new Set([
  ...adultGameTagIds,
  sexualThemesTagId
])

// Steam's "Adult Only Sexual Content" descriptor. Steam hides these games from
// its own store unless the visitor opts in. Mainstream games with nudity
// (Baldur's Gate 3, The Witcher 3) only carry "Some Nudity or Sexual Content".
export const adultOnlyContentDescriptorId = 3

// Players tag plenty of mainstream games (Cyberpunk 2077, GTA V) with Nudity or
// Sexual Content, but rarely weight them above the genre. A game whose three
// strongest tags include two of the adult ones is an adult game.
const strongestTagCount = 3
const adultTagsNeeded = 2

// Words that, as a whole word in a game's name, mark it as adult. Picked
// against every name in the catalog: each word catches adult games almost
// only. Waifu, naked, succubus, harem, strip and bdsm are left out because
// they also name mainstream games (OshiRabu, Metal Gear Solid V DLC). Sexy is
// kept even though it takes The Sexy Brutale with it.
const adultWords = [
  String.raw`18\+`,
  'boobs',
  'busty',
  'creampie',
  'cum',
  'cumming',
  'ecchi',
  'erotica?',
  'eroticism',
  'fap',
  'fetish',
  'futa',
  'futanari',
  'hentai',
  'horny',
  'incest',
  'lewd',
  'milfs?',
  'nsfw',
  'nudes?',
  'orgasm',
  'porno?',
  'sex',
  'sexy',
  'stepmom',
  'stepmother',
  'stepsis',
  'stepsister',
  'tits',
  'titties',
  'uncensored',
  'xxx'
]

// No letter or digit on either side, so "Sextet", "Cumulus" and "1896" don't
// match. JavaScript and MongoDB both read this pattern.
const adultNamePattern = String.raw`(?<![\p{L}\p{N}])(?:${adultWords.join('|')})(?![\p{L}\p{N}])`

const adultName = new RegExp(adultNamePattern, 'iu')

export interface AdultGameSignals {
  name?: string | null
  // Ordered from the strongest to the weakest.
  tagIds?: readonly number[] | null
  contentDescriptorIds?: readonly number[] | null
}

/**
 * Whether a game is an adult game, judged from Steam's content descriptors,
 * its tags and its name.
 */
export function isAdultGame({
  name,
  tagIds,
  contentDescriptorIds
}: AdultGameSignals): boolean {
  if (contentDescriptorIds?.includes(adultOnlyContentDescriptorId)) {
    return true
  }

  if (name && adultName.test(name)) {
    return true
  }

  const adultTagCount = (tagIds ?? [])
    .slice(0, strongestTagCount)
    .filter((tagId) => adultGameTagIds.includes(tagId)).length

  return adultTagCount >= adultTagsNeeded
}

export function isAdultTag(tagId: number): boolean {
  return adultTagIds.has(tagId)
}

/**
 * The name and tag tests of isAdultGame, as a MongoDB expression, for games
 * scraped before the scraper stored the flag.
 */
export const adultGameExpression = {
  $or: [
    {
      $regexMatch: {
        input: { $ifNull: ['$details.name', ''] },
        regex: adultNamePattern,
        options: 'i'
      }
    },
    {
      $gte: [
        {
          $size: {
            $setIntersection: [
              { $slice: [{ $ifNull: ['$tagIds', []] }, strongestTagCount] },
              adultGameTagIds
            ]
          }
        },
        adultTagsNeeded
      ]
    }
  ]
}

/**
 * Matches the games the site shows. Games scraped before the flag existed have
 * no `adult` field and match until the next scrape flags them.
 */
export const notAdultGame = { adult: { $ne: true } }

/**
 * Matches the tags the site shows.
 */
export const notAdultTag = { tagId: { $nin: [...adultTagIds] } }
