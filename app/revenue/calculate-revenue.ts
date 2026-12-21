export interface RevenueBreakdown {
  adjustedRegionalPricing: number
  discounts: number
  grossRevenue: number
  netRevenue: number
  refunds: number
  steamFee: number
  vat: number
}

export interface ReviewMultiplier {
  // The tier covers games with fewer reviews than this.
  reviewsBelow: number
  multiplier: number
}

// Copies sold per review, by how many reviews a game has. Source:
// https://newsletter.gamediscover.co/p/steam-sales-estimates-why-game-popularity
export const reviewMultipliers: readonly ReviewMultiplier[] = [
  { reviewsBelow: 1_000, multiplier: 20 },
  { reviewsBelow: 10_000, multiplier: 36 },
  { reviewsBelow: 50_000, multiplier: 49 },
  { reviewsBelow: 100_000, multiplier: 59 },
  { reviewsBelow: Infinity, multiplier: 48 }
]

export function reviewMultiplier(numberOfReviews: number): number {
  const tier = reviewMultipliers.find(
    ({ reviewsBelow }) => numberOfReviews < reviewsBelow
  )

  return tier?.multiplier ?? 48
}

export function estimateCopiesSold(numberOfReviews: number): number {
  return numberOfReviews * reviewMultiplier(numberOfReviews)
}

export function calculateRevenue(numberOfReviews: number, price: number): number {
  return estimateCopiesSold(numberOfReviews) * price
}

export function revenueBreakdown(grossRevenue: number): RevenueBreakdown {
  const adjustedRegionalPricing = grossRevenue * 0.09
  const discounts = grossRevenue * 0.2
  const refunds = grossRevenue * 0.12

  const realRevenue = grossRevenue - adjustedRegionalPricing - discounts - refunds

  // TODO: Add tiered pricing.
  const steamFee = realRevenue * 0.3
  const vat = realRevenue * 0.2

  const netRevenue = realRevenue - steamFee - vat

  return {
    adjustedRegionalPricing,
    discounts,
    grossRevenue,
    netRevenue,
    refunds,
    steamFee,
    vat,
  }
}