import type { HeadersFunction, MetaFunction } from 'react-router'
import { Link } from 'react-router'
import type { ReactElement } from 'react'

import { AdUnit } from '~/components/ad-unit'
import { Page } from '~/components/page'
import { formatCurrency, formatNumber } from '~/games'
import {
  calculateRevenue,
  estimateCopiesSold,
  reviewMultipliers,
  revenueBreakdown
} from '~/revenue'

const title = 'The Boxleiter Method — Estimate Steam Sales From Reviews'
const description =
  'The Boxleiter method estimates Steam sales by multiplying a game’s review count by 20–59 sales per review. See the multiplier table, a worked example and its limits.'
const url = 'https://steam-revenue-calculator.com/boxleiter-method'

export const meta: MetaFunction = () => {
  return [
    { title },
    { name: 'description', content: description },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: url },
    { tagName: 'link', rel: 'canonical', href: url }
  ]
}

export const headers: HeadersFunction = () => {
  return {
    'Cache-Control':
      'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800'
  }
}

// A review count from the middle of each tier, to show what the multiplier
// does to it.
const exampleReviewCounts = [500, 5_000, 25_000, 75_000, 200_000]

const tiers = reviewMultipliers.map(({ multiplier, reviewsBelow }, index) => {
  const reviewsFrom = index === 0 ? 0 : reviewMultipliers[index - 1].reviewsBelow
  const exampleReviews = exampleReviewCounts[index]

  return {
    label: Number.isFinite(reviewsBelow)
      ? `${formatNumber(reviewsFrom)}–${formatNumber(reviewsBelow - 1)}`
      : `${formatNumber(reviewsFrom)} or more`,
    multiplier,
    exampleReviews,
    exampleCopies: estimateCopiesSold(exampleReviews)
  }
})

const example = {
  reviews: 5_000,
  price: 20
}
const exampleCopies = estimateCopiesSold(example.reviews)
const exampleGross = calculateRevenue(example.reviews, example.price)
const exampleNet = revenueBreakdown(exampleGross).netRevenue

export default function BoxleiterMethodRoute(): ReactElement {
  return (
    <Page>
      <article className="blog max-w-3xl">
        <h1>The Boxleiter method: estimating Steam sales from reviews</h1>

        <p>
          The Boxleiter method estimates how many copies a Steam game has sold
          by multiplying its number of reviews by a fixed ratio of sales per
          review. Steam doesn’t publish sales figures, but it does show every
          game’s review count, so reviews are the best public signal of how
          many people bought a game. We use a ratio of 20 to 59 sales per
          review, depending on how many reviews the game has.
        </p>

        <p>
          Every estimate on this site comes from it, from the{' '}
          <Link to="/">revenue calculator</Link> to the{' '}
          <Link to="/games">ranking of every game on Steam</Link>.
        </p>

        <h2>The reviews-to-sales multiplier</h2>

        <p>
          The original rule of thumb used a single ratio for every game. Later
          research by{' '}
          <a
            href="https://newsletter.gamediscover.co/p/steam-sales-estimates-why-game-popularity"
            rel="noopener noreferrer"
            target="_blank"
          >
            GameDiscoverCo
          </a>{' '}
          found that the ratio depends on how popular a game is, so we pick the
          multiplier from the review count:
        </p>

        <div className="table-scroll">
          <table data-testid="multiplier-table">
            <thead>
              <tr>
                <th>Reviews</th>
                <th>Sales per review</th>
                <th>Example</th>
              </tr>
            </thead>
            <tbody>
              {tiers.map((tier) => (
                <tr key={tier.label}>
                  <td>{tier.label}</td>
                  <td>{tier.multiplier}</td>
                  <td>
                    {formatNumber(tier.exampleReviews)} reviews ≈{' '}
                    {formatNumber(tier.exampleCopies)} copies
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p>
          Put the other way round, a small game gets about one review for every
          20 buyers, while a popular one gets one for every 36 to 59. The
          biggest hits drop back to 48.
        </p>

        <h2>A worked example</h2>

        <p>
          Take a game with {formatNumber(example.reviews)} reviews that sells
          for {formatCurrency(example.price)}. It falls in the 36 sales per
          review tier, so it has sold about{' '}
          {formatNumber(example.reviews)} × 36 ={' '}
          {formatNumber(exampleCopies)} copies. At full price that’s{' '}
          {formatCurrency(exampleGross)} in gross revenue.
        </p>

        <p>
          That isn’t what the developer earns. Regional pricing, discounts,
          refunds, VAT and{' '}
          <Link to="/blog/the-real-talk-on-steams-cut-what-your-game-actually-makes-and-why-its-complicated">
            Steam’s 30% cut
          </Link>{' '}
          all come out first, which leaves about {formatCurrency(exampleNet)}.
          The <Link to="/">Steam Revenue Calculator</Link> runs these numbers
          for any review count and price.
        </p>

        <AdUnit
          className="mt-10"
          placement="general"
        />

        <h2>How accurate is it?</h2>

        <p>
          Treat a Boxleiter estimate as an order of magnitude, not an exact
          figure. Two games with the same review count can have sold very
          different numbers of copies, and the estimate is most likely to be
          off when:
        </p>

        <ul>
          <li>
            the game has a passionate community, which leaves more reviews per
            sale, or a casual audience, which leaves fewer;
          </li>
          <li>
            it came out many years ago, since older games tend to have fewer
            reviews per sale;
          </li>
          <li>
            a lot of its copies were sold in bundles, deep discounts or key
            giveaways, which bring in players who rarely review;
          </li>
          <li>
            it’s free to play, where the estimate counts players rather than
            sales and there’s no price to multiply.
          </li>
        </ul>

        <p>
          The estimate also uses the current base price. A game that has spent
          most of its life on sale has earned less per copy than the gross
          revenue figure suggests.
        </p>

        <h2>Using it to plan your own game</h2>

        <p>
          The method works in reverse too. If you know how many copies you need
          to sell, divide by the multiplier to see how many reviews a game like
          yours needs. Before launch, wishlists are the better signal: the{' '}
          <Link to="/wishlist-calculator">wishlist to sales calculator</Link>{' '}
          estimates first-week, first-month and first-year sales from your
          wishlist count.
        </p>

        <p>
          To see what games like yours make, browse the market by{' '}
          <Link to="/tags">Steam tag</Link>, with median revenue, price bands
          and top earners for each one. Our post on{' '}
          <Link to="/blog/what-112000-steam-games-taught-us-about-pricing-your-indie-game">
            what 112,000 Steam games taught us about pricing
          </Link>{' '}
          applies the method to the whole store.
        </p>
      </article>
    </Page>
  )
}
