// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

import BoxleiterMethodRoute from '~/routes/boxleiter-method'

describe('BoxleiterMethodRoute', () => {
  it('lists the sales per review for every tier.', () => {
    render(
      <MemoryRouter>
        <BoxleiterMethodRoute />
      </MemoryRouter>
    )

    const rows = within(screen.getByTestId('multiplier-table')).getAllByRole('row')

    expect(rows.slice(1).map((row) => row.textContent)).toEqual([
      '0–99920500 reviews ≈ 10,000 copies',
      '1,000–9,999365,000 reviews ≈ 180,000 copies',
      '10,000–49,9994925,000 reviews ≈ 1,225,000 copies',
      '50,000–99,9995975,000 reviews ≈ 4,425,000 copies',
      '100,000 or more48200,000 reviews ≈ 9,600,000 copies'
    ])
  })

  it('links to the calculators, tags and blog.', () => {
    render(
      <MemoryRouter>
        <BoxleiterMethodRoute />
      </MemoryRouter>
    )

    const hrefs = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))

    expect(hrefs).toEqual(
      expect.arrayContaining([
        '/',
        '/games',
        '/tags',
        '/wishlist-calculator',
        '/blog/what-112000-steam-games-taught-us-about-pricing-your-indie-game'
      ])
    )
  })
})
