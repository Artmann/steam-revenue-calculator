import { createHash } from 'node:crypto'

import { createGameSlug } from '~/games'
import type { ScrapedGame } from '~/steam/map-store-item'

export interface GameUpsertOperation {
  updateOne: {
    filter: { gameId: number }
    update: {
      $set: Record<string, unknown>
      $unset?: Record<string, ''>
      $setOnInsert: Record<string, unknown>
    }
    upsert: true
  }
}

export function buildGameUpsert(
  game: ScrapedGame,
  now: number,
  newId: string,
  listedAt: number,
  previousContentHash?: string
): GameUpsertOperation {
  const fields: Record<string, unknown> = {
    slug: createGameSlug(game.name),
    grossRevenue: game.grossRevenue,
    tagIds: game.tagIds,
    adult: game.adult,
    releaseDate: game.releaseDate,
    releaseYear: game.releaseYear,
    reviewCount: game.reviewCount,
    percentPositive: game.percentPositive,
    price: game.price,
    basePrice: game.basePrice,
    updatedAt: now,
    listedAt,
    'details.id': game.gameId,
    'details.name': game.name,
    'details.description': game.description,
    'details.developers': game.developers,
    'details.publishers': game.publishers,
    'details.screenshots': game.screenshots,
    // The game page recomputes revenue from these two, so they must match grossRevenue.
    'details.price': game.basePrice,
    'details.numberOfReviews': game.reviewCount
  }

  const entries = Object.entries(fields)
  const $set = Object.fromEntries(
    entries.filter(([, value]) => value !== undefined)
  )

  // Every game is rescraped on each run, so updatedAt only says when it last ran. Track
  // when the page content last changed, for the sitemap's lastmod.
  // The adult flag decides whether the page exists, not what it shows.
  const content = Object.entries($set).filter(
    ([key]) => key !== 'updatedAt' && key !== 'listedAt' && key !== 'adult'
  )
  const contentHash = createHash('sha1')
    .update(JSON.stringify(content))
    .digest('base64url')

  $set.contentHash = contentHash

  if (contentHash !== previousContentHash) {
    $set.contentUpdatedAt = now
  }

  // Clear values Steam no longer reports, so a rescrape never keeps stale data.
  const $unset = Object.fromEntries(
    entries
      .filter(([, value]) => value === undefined)
      .map(([key]) => [key, ''] as const)
  )

  return {
    updateOne: {
      filter: { gameId: game.gameId },
      update: {
        $set,
        ...(Object.keys($unset).length > 0 ? { $unset } : {}),
        $setOnInsert: {
          _id: newId,
          createdAt: now,
          'details.categories': [],
          'details.genres': [],
          'details.metacritic': {}
        }
      },
      upsert: true
    }
  }
}
