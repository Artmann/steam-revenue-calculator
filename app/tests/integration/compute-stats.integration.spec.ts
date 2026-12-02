import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest'

import { getCollection, resetDatabaseConnection } from '~/db'
import { isAdultGame } from '~/ads/adult-content'
import { computeAndSaveStats } from '~/market/compute-and-save-stats.server'
import { flagAdultGames } from '~/scrape/flag-adult-games'

beforeAll(() => {
  process.env.DB_URL = inject('mongoUri')
  process.env.DB_DATABASE = `test-${randomUUID()}`
})

afterAll(async () => {
  await resetDatabaseConnection()
})

describe('computeAndSaveStats (real MongoDB)', () => {
  it('writes the baseline and stats for tags with enough games.', async () => {
    const games = await getCollection('games')
    const tags = await getCollection('tags')

    await tags.insertMany([
      { tagId: 19, name: 'Action', slug: 'action', gameCount: 0 },
      { tagId: 492, name: 'Indie', slug: 'indie', gameCount: 0 }
    ])
    await games.insertMany(
      Array.from({ length: 12 }, (_, index) => ({
        gameId: index + 1,
        slug: `game-${index + 1}`,
        grossRevenue: 1000 * (index + 1),
        basePrice: 999,
        releaseYear: 2020,
        reviewCount: 10 * (index + 1),
        tagIds: index < 3 ? [19, 492] : [19],
        details: { name: `Game ${index + 1}`, developers: [], publishers: [] }
      }))
    )

    expect(await computeAndSaveStats()).toEqual({
      games: 12,
      tags: 2,
      tagsWithStats: 1
    })

    const action = await tags.findOne({ tagId: 19 })
    const indie = await tags.findOne({ tagId: 492 })
    const baseline = await (await getCollection('marketStats')).findOne({ _id: 'all' as any })

    expect(action?.gameCount).toBe(12)
    expect(action?.stats).toBeDefined()
    expect(indie?.gameCount).toBe(3)
    expect(indie?.stats).toBeUndefined()
    expect(baseline?.stats).toBeDefined()
  })

  it('leaves adult games and adult tags out of the stats.', async () => {
    process.env.DB_DATABASE = `test-${randomUUID()}`

    const games = await getCollection('games')
    const tags = await getCollection('tags')

    await tags.insertMany([
      { tagId: 19, name: 'Action', slug: 'action', gameCount: 0 },
      { tagId: 6650, name: 'Nudity', slug: 'nudity', gameCount: 0 }
    ])
    await games.insertMany(
      Array.from({ length: 24 }, (_, index) => ({
        gameId: index + 1,
        slug: `game-${index + 1}`,
        grossRevenue: 1000 * (index + 1),
        basePrice: 999,
        releaseYear: 2020,
        reviewCount: 10 * (index + 1),
        // Half are mainstream games tagged Nudity, half adult games, one of
        // them flagged by the scraper and the rest left to the tag check.
        ...(index < 12
          ? { tagIds: [19, 6650] }
          : index === 12
            ? { tagIds: [19], adult: true }
            : { tagIds: [12095, 6650, 19] }),
        details: { name: `Game ${index + 1}`, developers: [], publishers: [] }
      }))
    )

    expect(await computeAndSaveStats()).toEqual({
      games: 12,
      tags: 2,
      tagsWithStats: 1
    })

    const action = await tags.findOne({ tagId: 19 })
    const nudity = await tags.findOne({ tagId: 6650 })

    expect(action?.gameCount).toBe(12)
    expect(nudity?.stats).toBeUndefined()
  })
})

describe('flagAdultGames (real MongoDB)', () => {
  it('flags unflagged games the same way isAdultGame does.', async () => {
    process.env.DB_DATABASE = `test-${randomUUID()}`

    const games = await getCollection('games')
    const cases: { name?: string; tagIds?: number[] }[] = [
      { tagIds: [12095, 6650, 19] },
      { tagIds: [19, 9130, 12095] },
      { tagIds: [19, 122, 6650, 12095] },
      { tagIds: [19, 6650] },
      { tagIds: [] },
      {},
      { name: 'My MILF Stepmom💋', tagIds: [19] },
      { name: 'Furry Arena [18+]' },
      { name: 'SEX with HITLER' },
      { name: 'Outfit Sextet 1' },
      { name: 'Hunt: Showdown 1896' },
      { name: 'Cumulus' },
      { name: 'Essex Wars' }
    ]

    await games.insertMany(
      cases.map(({ name, tagIds }, index) => ({
        gameId: index + 1,
        ...(tagIds && { tagIds }),
        ...(name && { details: { name } })
      }))
    )
    await games.insertOne({ gameId: 100, tagIds: [12095, 6650], adult: false })

    expect(await flagAdultGames()).toBe(cases.length)

    const flagged = await games.find({}).sort({ gameId: 1 }).toArray()

    expect(flagged.map(({ adult }) => adult)).toEqual([
      ...cases.map(isAdultGame),
      // The scraper's flag, from Steam's content descriptors, is kept.
      false
    ])
  })
})
