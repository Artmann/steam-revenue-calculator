import { describe, expect, it } from 'vitest'

import { isAdultGame, isAdultTag } from './adult-content'

const sexualContent = 12095
const nudity = 6650
const hentai = 9130
const action = 19
const rpg = 122
const openWorld = 1695

describe('isAdultGame', () => {
  it('flags a game with two adult tags among its three strongest.', () => {
    expect(isAdultGame({ tagIds: [sexualContent, nudity, action] })).toBe(true)
    expect(isAdultGame({ tagIds: [action, hentai, sexualContent] })).toBe(true)
  })

  it('leaves mainstream games with a single adult tag alone.', () => {
    expect(isAdultGame({ tagIds: [openWorld, rpg, nudity, action] })).toBe(false)
  })

  it('ignores adult tags players weighted below the top three.', () => {
    expect(
      isAdultGame({ tagIds: [openWorld, rpg, action, sexualContent, nudity] })
    ).toBe(false)
  })

  it('flags games Steam marks as adult only, whatever their tags.', () => {
    expect(
      isAdultGame({ tagIds: [action, rpg], contentDescriptorIds: [1, 3, 5] })
    ).toBe(true)
    expect(
      isAdultGame({ tagIds: [action, rpg], contentDescriptorIds: [1, 2, 5] })
    ).toBe(false)
  })

  it('flags games with an explicit word in their name.', () => {
    for (const name of [
      'My MILF Stepmom💋',
      'Furry Arena [18+]',
      'Fap and Cum',
      'SEX with HITLER',
      'Hentai Girl: Milfs Edition',
      'NSFW_Quest'
    ]) {
      expect(isAdultGame({ name }), name).toBe(true)
    }
  })

  it('only matches whole words in names.', () => {
    for (const name of [
      'Outfit Sextet',
      'Hunt: Showdown 1896',
      'Cumulus',
      'Essex Wars',
      'Titsworth Manor',
      'Pornography Reborn',
      'Counter-Strike 2',
      'Age 180+'
    ]) {
      expect(isAdultGame({ name }), name).toBe(false)
    }
  })

  it('handles games without tags or a name.', () => {
    expect(isAdultGame({})).toBe(false)
    expect(isAdultGame({ name: null, tagIds: null })).toBe(false)
  })
})

describe('isAdultTag', () => {
  it('flags the adult tags only.', () => {
    expect(isAdultTag(hentai)).toBe(true)
    expect(isAdultTag(40500)).toBe(true)
    expect(isAdultTag(action)).toBe(false)
  })
})
