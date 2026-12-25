import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const faviconSvg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8')

describe('favicon', () => {
  it('is linked from the document head without external dependencies', () => {
    const head = indexHtml.slice(0, indexHtml.indexOf('</head>'))
    expect(head).toMatch(/<link\s+rel="icon"[^>]*type="image\/svg\+xml"[^>]*href="\/favicon\.svg"\s*\/?>/)
    expect(head).not.toMatch(/<link[^>]+rel="icon"[^>]+href="https?:/)
  })

  it('ships a local SVG using the app ink and saffron palette', () => {
    expect(faviconSvg).toMatch(/<svg[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
    expect(faviconSvg).toContain('#0b1626')
    expect(faviconSvg).toContain('#ef8a4e')
    expect(faviconSvg).not.toMatch(/<script|<image|href="https?:|url\(https?:/i)
  })
})
