import { adultGameExpression } from '~/ads/adult-content'
import { getCollection } from '~/db'

/**
 * Flags the games without an `adult` field from their tags alone. The scraper
 * flags every game it saves, so this only reaches games scraped before the
 * flag existed, delisted ones included, which are never scraped again.
 */
export async function flagAdultGames(): Promise<number> {
  const games = await getCollection('games')
  const result = await games.updateMany({ adult: { $exists: false } }, [
    { $set: { adult: adultGameExpression } }
  ])

  return result.modifiedCount
}
