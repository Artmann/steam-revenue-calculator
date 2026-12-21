import type { HeadersFunction, LoaderFunction, MetaFunction } from 'react-router'
import { Link, useLoaderData } from 'react-router'
import type { ReactElement } from 'react'
import slugify from 'slugify'

import { isAdultGame } from '~/ads/adult-content'
import { AdUnit } from '~/components/ad-unit'
import { Page } from '~/components/page'
import type { GamePageDetails } from '~/games'
import { formatCurrency, formatNumber, toGamePageDetails } from '~/games'
import { formatCompactCurrency } from '~/market/format'
import { getTagIndex, type TagIndexEntry } from '~/market/market-service.server'
import { GameService } from '~/services/game-service.server'
import {
  calculateRevenue,
  estimateCopiesSold,
  revenueBreakdown,
  reviewMultiplier
} from '~/revenue'
import { RevenueBreakdownTable } from '~/revenue/revenue-breakdown-table'

interface LoaderData {
  game: GamePageDetails
  tags: TagIndexEntry[]
}

const compactNumber = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1
})

const linkClassName =
  'text-accent hover:text-accent-strong underline underline-offset-4'

interface GameEstimates {
  copiesSold: number
  grossRevenue: number
  netRevenue: number
}

function estimateGame(game: GamePageDetails): GameEstimates {
  const grossRevenue = calculateRevenue(game.numberOfReviews, game.price / 100)

  return {
    copiesSold: estimateCopiesSold(game.numberOfReviews),
    grossRevenue,
    netRevenue: revenueBreakdown(grossRevenue).netRevenue
  }
}

// Searchers ask how much a game made, so the title answers it up front.
function gameTitle(game: GamePageDetails, estimates: GameEstimates): string {
  if (game.price === 0) {
    return `${game.name} Player Count & Reviews — Steam Estimates`
  }

  return `How Much Did ${game.name} Make? ~${formatCompactCurrency(
    estimates.grossRevenue
  )} Estimated Steam Revenue`
}

function gameDescription(
  game: GamePageDetails,
  estimates: GameEstimates
): string {
  const copies = compactNumber.format(estimates.copiesSold)
  const reviews = formatNumber(game.numberOfReviews)

  if (game.price === 0) {
    return `${game.name} is free to play on Steam. Based on its ${reviews} reviews, an estimated ${copies} players have picked it up.`
  }

  return `${game.name} has sold an estimated ${copies} copies on Steam, for ${formatCompactCurrency(
    estimates.grossRevenue
  )} in gross revenue and ${formatCompactCurrency(
    estimates.netRevenue
  )} net. Based on ${reviews} reviews at ${formatCurrency(game.price / 100)}.`
}

// Vercel treats a cached game page as stale once s-maxage runs out, even when
// the ISR expiration in vite.config.ts is longer, and renders it again. Keep
// the two at the same 14 days.
export const headers: HeadersFunction = () => {
  return {
    'Cache-Control':
      'public, max-age=300, s-maxage=1209600, stale-while-revalidate=604800'
  }
}

export const loader: LoaderFunction = async ({
  params
}): Promise<LoaderData | Response> => {
  const gameId = parseInt(params.id as string, 10)

  const game = await new GameService().findGamePage(gameId)

  if (!game) {
    throw new Response(null, {
      status: 404,
      statusText: 'Game Not Found.'
    })
  }

  if (!game.details) {
    throw new Response(null, {
      status: 404,
      statusText: 'Game Not Found.'
    })
  }

  // Gone rather than not found, so search engines drop the page for good.
  if (
    game.adult ||
    isAdultGame({ name: game.details.name, tagIds: game.tagIds })
  ) {
    throw new Response(null, { status: 410, statusText: 'Game Not Found.' })
  }

  const tagIndex = await getTagIndex()
  const tagsById = new Map(tagIndex.map((tag) => [tag.tagId, tag]))

  return {
    game: toGamePageDetails(game.details, gameId),
    tags: (game.tagIds ?? []).flatMap((tagId) => {
      const tag = tagsById.get(tagId)

      return tag ? [tag] : []
    })
  }
}

export const meta: MetaFunction = ({ loaderData }) => {
  const data = loaderData as LoaderData
  const screenshot = data.game.screenshot
  const estimates = estimateGame(data.game)
  const title = gameTitle(data.game, estimates)
  const description = gameDescription(data.game, estimates)

  return [
    { title },
    { property: 'og:title', content: title },
    { name: 'description', content: description },
    ...(screenshot ? [{ property: 'og:image', content: screenshot }] : []),
    { property: 'og:description', content: description },
    {
      name: 'og:url',
      content: `https://steam-revenue-calculator.com/app/${
        data.game.id
      }/${slugify(data.game.name, {
        lower: true
      })}`
    },
    {
      tagName: 'link',
      rel: 'canonical',
      href: data.game.id
        ? `https://steam-revenue-calculator.com/app/${data.game.id}/${slugify(data.game.name, { lower: true })}`
        : 'https://steam-revenue-calculator.com/games'
    },
    ...(screenshot
      ? [
          {
            tagName: 'link',
            rel: 'preload',
            href: screenshot,
            as: 'image',
            fetchpriority: 'high'
          }
        ]
      : [])
  ]
}

export default function AppRoute(): ReactElement {
  const { game, tags = [] } = useLoaderData<LoaderData>()

  const { copiesSold, grossRevenue } = estimateGame(game)
  const breakdown = revenueBreakdown(grossRevenue)
  const companies = [...new Set([...game.developers, ...game.publishers])]
  const screenshot = game.screenshot

  return (
    <Page>
      <div className=" flex flex-col gap-8">
        <div>
          <h1
            className="text-4xl"
            data-testid="title"
          >
            {game.name}
          </h1>
        </div>

        <AdUnit placement="gameTop" />

        <div className="flex flex-col gap-8 md:flex-row md:gap-16">
          <div className="md:flex-1 max-w-lg">
            <div className="flex flex-col gap-8">
              <div className="flex flex-col gap-4">
                {screenshot && (
                  <img
                    alt={game.name}
                    className="w-full h-auto aspect-video shadow-lg block"
                    width={616}
                    height={347}
                    src={screenshot}
                  />
                )}
                {companies.length > 0 && (
                  <div className="text-paper-muted text-sm">
                    <span className="eyebrow mr-2">By</span>
                    {companies.join(', ')}
                  </div>
                )}
                {tags.length > 0 && (
                  <ul
                    className="flex flex-wrap gap-x-4 gap-y-1 text-sm"
                    data-testid="tags"
                  >
                    {tags.map((tag) => (
                      <li key={tag.tagId}>
                        {tag.hasPage ? (
                          <Link
                            className="text-accent hover:text-accent-strong underline underline-offset-4"
                            to={`/tags/${tag.slug}`}
                          >
                            {tag.name}
                          </Link>
                        ) : (
                          <span className="text-paper-muted">{tag.name}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div data-testid="description">{game.description}</div>
              <div className="flex gap-10 md:gap-14 border-y border-rule py-4">
                <div className="space-y-1.5">
                  <div className="eyebrow">Price</div>
                  <div className="font-display text-xl tabular-nums">
                    {formatCurrency(game.price / 100)}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="eyebrow">Reviews</div>
                  <div className="font-display text-xl tabular-nums">
                    {formatNumber(game.numberOfReviews)}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="eyebrow">
                    {game.price === 0 ? 'Players' : 'Copies sold'}
                  </div>
                  <div
                    className="font-display text-xl tabular-nums"
                    data-testid="copies-sold"
                  >
                    ~{compactNumber.format(copiesSold)}
                  </div>
                </div>
                {game.metacritic?.score && (
                  <div className="space-y-1.5">
                    <div className="eyebrow">Metacritic</div>
                    <div className="font-display text-xl tabular-nums">
                      <a
                        href={game.metacritic.url}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {game.metacritic.score}
                      </a>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <Link
                  className="text-sm text-accent hover:text-accent-strong underline underline-offset-4 hover:decoration-accent"
                  to={`https://store.steampowered.com/app/${game.id}`}
                >
                  View on Steam →
                </Link>
              </div>

              <AdUnit placement="gameMid" />

              <div className="mt-4">
                <h2 className="mb-2 text-xl">
                  How much money did {game.name} make?
                </h2>
                <div className="flex flex-col gap-4">
                  <p data-testid="revenue-summary">
                    We estimate that {game.name} has sold about{' '}
                    {formatNumber(copiesSold)} copies and made{' '}
                    {formatCurrency(grossRevenue)} in gross revenue since its
                    release. Out of this, the developer had an estimated net
                    revenue of {formatCurrency(breakdown.netRevenue)}. Refer to
                    the revenue table for a full breakdown of these numbers.
                  </p>
                  <p className="text-sm text-paper-muted">
                    The copies sold come from the{' '}
                    <Link
                      className={linkClassName}
                      to="/boxleiter-method"
                    >
                      Boxleiter method
                    </Link>
                    : {formatNumber(game.numberOfReviews)} reviews ×{' '}
                    {reviewMultiplier(game.numberOfReviews)} sales per review.
                    Run your own numbers in the{' '}
                    <Link
                      className={linkClassName}
                      to="/"
                    >
                      revenue calculator
                    </Link>
                    .
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <RevenueBreakdownTable breakdown={breakdown} />
          </div>
        </div>
      </div>
    </Page>
  )
}
