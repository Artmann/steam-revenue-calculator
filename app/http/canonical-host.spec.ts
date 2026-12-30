import { describe, expect, it } from 'vitest'

import { redirectToCanonicalHost } from '~/http/canonical-host'

describe('redirectToCanonicalHost', () => {
  it.each([
    [
      'https://www.steam-revenue-calculator.com/',
      'https://steam-revenue-calculator.com/'
    ],
    [
      'http://www.steam-revenue-calculator.com:8080/games?page=2&q=a%20b',
      'https://steam-revenue-calculator.com/games?page=2&q=a%20b'
    ],
    [
      'https://www.steam-revenue-calculator.com//example.com/a',
      'https://steam-revenue-calculator.com//example.com/a'
    ]
  ])('permanently redirects %s to %s.', (from, to) => {
    const response = redirectToCanonicalHost(new Request(from))

    expect(response?.status).toBe(308)
    expect(response?.headers.get('Location')).toBe(to)
  })

  it.each([
    ['https://steam-revenue-calculator.com/games'],
    ['http://localhost:5173/'],
    ['https://preview.up.railway.app/'],
    ['https://www.example.com/']
  ])('leaves %s alone.', (url) => {
    expect(redirectToCanonicalHost(new Request(url))).toBeUndefined()
  })
})
