import { describe, it, expect, vi, type Mock } from 'vitest'

import { getCollection } from '~/db'
import { loader } from '~/routes/sitemap-tags[.]xml'

vi.mock('~/db', () => ({ getCollection: vi.fn() }))

describe('sitemap-tags loader', () => {
  it('lists static pages and tags with stats, escaping slugs.', async () => {
    const find = vi.fn().mockReturnValue({
      sort: () => ({
        project: () => ({
          toArray: async () => [{ slug: 'roguelike' }, { slug: 'a&b<c>' }]
        })
      })
    })

    ;(getCollection as Mock).mockResolvedValue({ find })

    const response = await loader()
    const xml = await response.text()

    expect(find).toHaveBeenCalledWith({
      stats: { $exists: true },
      tagId: { $nin: [12095, 6650, 9130, 40500] }
    })
    expect(response.headers.get('Content-Type')).toContain('application/xml')
    expect(xml).toContain('<loc>https://steam-revenue-calculator.com/tags</loc>')
    expect(xml).toContain('<loc>https://steam-revenue-calculator.com/about</loc>')
    expect(xml).toContain(
      '<loc>https://steam-revenue-calculator.com/tags/roguelike</loc>'
    )
    expect(xml).toContain('/tags/a&amp;b&lt;c&gt;</loc>')
    expect(xml).not.toContain('a&b<c>')
    expect(xml).not.toContain('/app/')
  })
})
