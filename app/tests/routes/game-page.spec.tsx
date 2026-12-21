// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest'
import { useLoaderData } from 'react-router'

import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

import GameRoute, { meta } from '~/routes/app.$id.$slug'

vi.mock('react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-router')>()),
  useLoaderData: vi.fn()
}))

describe('GameRoute', () => {
  it('uses the price and number of reviews to calculate the gross & net revenue.', async () => {
    vi.mocked(useLoaderData).mockReturnValue({
      game: {
        id: 1,
        description: 'A game about rugs and pumpkins.',
        developers: ['Facepunch Studios'],
        metacritic: {
          score: 74,
          url: ''
        },
        name: 'Rust',
        numberOfReviews: 32,
        publishers: ['Facepunch Studios'],
        price: 3999,
        screenshot: null
      }
    } as never)

    render(
      <MemoryRouter>
        <GameRoute />
      </MemoryRouter>
    )

    expect(screen.getByTestId('title')).toHaveTextContent('Rust')
    expect(screen.getByTestId('description')).toHaveTextContent(
      'A game about rugs and pumpkins.'
    )

    expect(screen.getByText('Estimated gross revenue')).toBeInTheDocument()
  })

  const rust = {
    id: 1,
    description: 'A game about rugs and pumpkins.',
    developers: ['Facepunch Studios'],
    metacritic: {},
    name: 'Rust',
    numberOfReviews: 32,
    publishers: ['Facepunch Studios'],
    price: 3999,
    screenshot: null
  }

  it('links tags that have a market page and lists the rest as text.', () => {
    vi.mocked(useLoaderData).mockReturnValue({
      game: rust,
      tags: [
        { tagId: 1, name: 'Survival', slug: 'survival', hasPage: true },
        { tagId: 2, name: 'Tiny Tag', slug: 'tiny-tag', hasPage: false }
      ]
    } as never)

    render(
      <MemoryRouter>
        <GameRoute />
      </MemoryRouter>
    )

    expect(screen.getByRole('link', { name: 'Survival' })).toHaveAttribute('href', '/tags/survival')
    expect(screen.getByText('Tiny Tag').closest('a')).toBeNull()
  })

  it('renders no Metacritic block when there is no score.', () => {
    vi.mocked(useLoaderData).mockReturnValue({ game: rust, tags: [] } as never)

    render(
      <MemoryRouter>
        <GameRoute />
      </MemoryRouter>
    )

    expect(screen.queryByText('Metacritic')).not.toBeInTheDocument()
  })

  it('hides the screenshot and company line when they are missing.', () => {
    vi.mocked(useLoaderData).mockReturnValue({
      game: { ...rust, developers: [], publishers: [] },
      tags: []
    } as never)

    render(
      <MemoryRouter>
        <GameRoute />
      </MemoryRouter>
    )

    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.queryByText('By')).not.toBeInTheDocument()
  })
})

describe('GameRoute estimates', () => {
  const rust = {
    id: 1,
    description: 'A game about rugs and pumpkins.',
    developers: ['Facepunch Studios'],
    metacritic: {},
    name: 'Rust',
    numberOfReviews: 5_000,
    publishers: ['Facepunch Studios'],
    price: 2000,
    screenshot: null
  }

  it('shows the estimated copies sold and links to the method.', () => {
    vi.mocked(useLoaderData).mockReturnValue({ game: rust, tags: [] } as never)

    render(
      <MemoryRouter>
        <GameRoute />
      </MemoryRouter>
    )

    expect(screen.getByTestId('copies-sold')).toHaveTextContent('~180K')
    expect(screen.getByTestId('revenue-summary')).toHaveTextContent(
      'sold about 180,000 copies and made $3,600,000.00 in gross revenue'
    )
    const summary = screen.getByTestId('revenue-summary').parentElement!

    expect(
      within(summary).getByRole('link', { name: 'Boxleiter method' })
    ).toHaveAttribute('href', '/boxleiter-method')
  })

  it('answers how much the game made in its title and description.', () => {
    const tags = meta({ loaderData: { game: rust, tags: [] } } as never) as {
      title?: string
      name?: string
      content?: string
    }[]

    expect(tags.find((tag) => tag.title)?.title).toBe(
      'How Much Did Rust Make? ~$3.6M Estimated Steam Revenue'
    )
    expect(tags.find((tag) => tag.name === 'description')?.content).toMatch(
      /^Rust has sold an estimated 180K copies on Steam, for \$3\.6M in gross revenue and \$[\d.]+M net\. Based on 5,000 reviews at \$20\.00\.$/
    )
  })
})
