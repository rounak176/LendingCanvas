import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { test } from 'node:test'

const root = new URL('../', import.meta.url)
const catalog = JSON.parse(readFileSync(new URL('src/generated/contracts/platform.en-IN.json', root))).messages
const { chapters } = JSON.parse(readFileSync(new URL('src/features/product-tour/tour.config.json', root)))

test('tour chapters use supported interactive views and complete catalog copy', () => {
  assert.equal(new Set(chapters.map(item => item.id)).size, chapters.length)
  for (const chapter of chapters) {
    assert.ok(['chat', 'application', 'dashboard'].includes(chapter.view))
    assert.ok(['conversation', 'website', 'dashboard'].includes(chapter.icon))
    for (const key of [chapter.titleKey, chapter.bodyKey, chapter.detailKey, chapter.altKey, ...chapter.tags]) assert.ok(catalog[key]?.length, `Missing catalog key: ${key}`)
  }
})

test('every tour film ships a looping GIF and a real JPEG poster', () => {
  for (const chapter of chapters) {
    assert.match(chapter.film, /^\/media\/demos\/[a-z]+\.gif$/)
    assert.match(chapter.poster, /^\/media\/demos\/[a-z]+-poster\.jpg$/)
    const gif = readFileSync(new URL(`public${chapter.film}`, root))
    assert.match(gif.subarray(0, 6).toString(), /^GIF8[79]a$/)
    assert.ok(gif.includes(Buffer.from('NETSCAPE2.0')), 'Loop extension must be present')
    assert.equal(gif.readUInt16LE(6), 864)
    assert.equal(gif.readUInt16LE(8), 608)
    assert.ok(gif.length < 3 * 1024 * 1024, 'Keep GIF downloads below 3 MiB each')
    const poster = readFileSync(new URL(`public${chapter.poster}`, root))
    assert.equal(poster.readUInt16BE(0), 0xffd8)
    assert.ok(statSync(new URL(`public${chapter.poster}`, root)).size > 1000)
  }
})
