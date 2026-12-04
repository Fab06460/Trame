import { describe, expect, it } from 'vitest'
import { convertSvg, parseColor, parseCss, parseTransform, svgSource, MAX_SVG_SHAPES } from '@/svgImport'
import { elementNodes } from '@/pen'

const PAGE = { width: 1000, height: 1000 }
let n = 0
const makeId = (): string => `id${n++}`
const conv = (svg: string, name?: string) => convertSvg(svg, PAGE, { makeId, name })
const ok = async (svg: string) => {
  const r = await conv(svg)
  if (!r.ok) throw new Error(`échec : ${r.reason}`)
  return r
}
const wrap = (body: string, attrs = 'viewBox="0 0 100 100"'): string => `<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${body}</svg>`

describe('parseColor', () => {
  it('lit les écritures usuelles', () => {
    expect(parseColor('#f00')).toEqual({ hex: '#ff0000', alpha: 1 })
    expect(parseColor('#12345680')?.alpha).toBeCloseTo(0.5, 1)
    expect(parseColor('rgb(10, 20, 30)')).toEqual({ hex: '#0a141e', alpha: 1 })
    expect(parseColor('rgba(0,0,0,0.25)')?.alpha).toBe(0.25)
    expect(parseColor('rgb(100% 0% 0% / 50%)')).toEqual({ hex: '#ff0000', alpha: 0.5 })
    expect(parseColor('hsl(120, 100%, 25%)')?.hex).toBe('#008000')
    expect(parseColor('Tomato')).toEqual({ hex: '#ff6347', alpha: 1 })
    expect(parseColor('currentColor', '#123456')).toEqual({ hex: '#123456', alpha: 1 })
  })
  it('« aucune » et l\'illisible donnent null', () => {
    expect(parseColor('none')).toBeNull()
    expect(parseColor('transparent')).toBeNull()
    expect(parseColor('pas-une-couleur')).toBeNull()
  })
})

describe('parseTransform', () => {
  it('compose de gauche à droite', () => {
    expect(parseTransform('translate(10 20) scale(2)')).toEqual([2, 0, 0, 2, 10, 20])
    expect(parseTransform('matrix(1 2 3 4 5 6)')).toEqual([1, 2, 3, 4, 5, 6])
    const r = parseTransform('rotate(90)')
    expect(r[0]).toBeCloseTo(0)
    expect(r[1]).toBeCloseTo(1)
  })
  it('rotation autour d\'un point', () => {
    const m = parseTransform('rotate(180 10 10)')
    // le point (10,10) reste en place
    expect(m[0] * 10 + m[2] * 10 + m[4]).toBeCloseTo(10)
    expect(m[1] * 10 + m[3] * 10 + m[5]).toBeCloseTo(10)
  })
  it('rien, ou n\'importe quoi : l\'identité', () => {
    expect(parseTransform(null)).toEqual([1, 0, 0, 1, 0, 0])
    expect(parseTransform('foo(1)')).toEqual([1, 0, 0, 1, 0, 0])
  })
})

describe('parseCss et svgSource', () => {
  it('lit les sélecteurs simples et ignore les autres', () => {
    const rules = parseCss('.st0{fill:#fff;stroke:none} g path{fill:red} #a{opacity:.5} rect.b{fill:blue}')
    expect(rules.map((r) => [r.tag, r.cls, r.id])).toEqual([[undefined, 'st0', undefined], [undefined, undefined, 'a'], ['rect', 'b', undefined]])
    expect(rules[0].props).toEqual({ fill: '#fff', stroke: 'none' })
  })
  it('décode une adresse de données', () => {
    expect(svgSource('data:image/svg+xml;base64,' + btoa('<svg/>'))).toBe('<svg/>')
    expect(svgSource('data:image/svg+xml;utf8,' + encodeURIComponent('<svg a="é"/>'))).toBe('<svg a="é"/>')
    expect(svgSource('data:image/png;base64,AAAA')).toBeNull()
  })
})

describe('convertSvg', () => {
  it('un rectangle devient un tracé rempli, centré et mis à l\'échelle', async () => {
    const r = await ok(wrap('<rect x="0" y="0" width="100" height="50" fill="#336699"/>'))
    expect(r.elements).toHaveLength(1)
    const e = r.elements[0]
    expect(e.type).toBe('path')
    expect(e.fill).toBe('#336699')
    expect(e.groupId).toBeUndefined() // un seul tracé : pas de groupe
    // le viewBox 100×100 tient dans 60 % de la page : 600 px ; le rectangle en prend la moitié de la hauteur
    expect(e.width).toBeCloseTo(600, 1)
    expect(e.height).toBeCloseTo(300, 1)
    expect(e.x).toBeCloseTo(200, 1)
    expect(e.y).toBeCloseTo(200, 1)
    expect(r.width).toBe(600)
  })

  it('le tracé obtenu se rouvre à la plume', async () => {
    const r = await ok(wrap('<path d="M10 10 h 40 a 20 20 0 0 1 20 20 q 0 30 -30 30 z" fill="red"/>'))
    expect(r.elements[0].path).toMatch(/^[MLCZ\d\s.,-]+$/)
    expect(elementNodes(r.elements[0])).not.toBeNull()
  })

  it('plusieurs formes : un groupe, dans l\'ordre de peinture', async () => {
    const r = await ok(wrap('<rect width="10" height="10" fill="red"/><circle cx="50" cy="50" r="20" fill="blue"/><ellipse cx="70" cy="70" rx="10" ry="5" fill="green"/>'))
    expect(r.elements.map((e) => e.fill)).toEqual(['#ff0000', '#0000ff', '#008000'])
    expect(new Set(r.elements.map((e) => e.groupId)).size).toBe(1)
    expect(r.elements[0].groupId).toBeDefined()
    expect(r.stats.shapes).toBe(3)
  })

  it('le style hérite des groupes, la classe CSS l\'emporte sur l\'attribut, le style en ligne sur tout', async () => {
    const r = await ok(
      wrap(
        '<style>.a{fill:#00ff00}</style><g fill="#ff0000" opacity="0.5"><rect width="10" height="10"/><rect width="10" height="10" class="a"/><rect width="10" height="10" class="a" style="fill:#0000ff"/></g>'
      )
    )
    expect(r.elements.map((e) => e.fill)).toEqual(['#ff0000', '#00ff00', '#0000ff'])
    expect(r.elements.every((e) => e.opacity === 0.5)).toBe(true)
  })

  it('les transformations se composent', async () => {
    const r = await ok(wrap('<g transform="translate(50 0)"><rect width="50" height="100" fill="red" transform="scale(1 0.5)"/></g>'))
    const e = r.elements[0]
    expect(e.x).toBeCloseTo(200 + 300, 1) // moitié droite du cadre
    expect(e.width).toBeCloseTo(300, 1)
    expect(e.height).toBeCloseTo(300, 1) // 100 × 0,5 = 50 unités = la moitié de 600
  })

  it('un contour sans remplissage est ouvert s\'il n\'est pas fermé', async () => {
    const r = await ok(wrap('<path d="M10 10 L90 90" fill="none" stroke="#123456" stroke-width="5"/>'))
    const e = r.elements[0]
    expect(e.open).toBe(true)
    expect(e.stroke).toBe('#123456')
    expect(e.strokeWidth).toBeCloseTo(30, 1) // 5 unités × 6
    expect(e.fill).toBe('transparent')
  })

  it('un contour sans remplissage reste fermé si le tracé l\'est', async () => {
    const r = await ok(wrap('<rect x="10" y="10" width="80" height="80" fill="none" stroke="black"/>'))
    expect(r.elements[0].open).toBeUndefined()
    expect(r.elements[0].fill).toBe('transparent')
  })

  it('une ligne parfaitement horizontale a une boîte d\'un pixel', async () => {
    const r = await ok(wrap('<line x1="10" y1="50" x2="90" y2="50" stroke="red" stroke-width="2"/>'))
    const e = r.elements[0]
    expect(e.height).toBe(1)
    expect(e.width).toBeCloseTo(480, 1)
    expect(e.open).toBe(true)
  })

  it('les tirets et la règle pair-impair sont repris', async () => {
    const r = await ok(wrap('<path d="M0 0H100V100H0Z M25 25H75V75H25Z" fill="#000" fill-rule="evenodd" stroke="red" stroke-dasharray="4 2"/>'))
    expect(r.elements[0].fillRule).toBe('evenodd')
    expect(r.elements[0].strokeDashed).toBe(true)
  })

  it('un dégradé devient un dégradé à deux couleurs', async () => {
    const r = await ok(
      wrap(
        '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff0000"/><stop offset="0.5" stop-color="#00ff00"/><stop offset="1" stop-color="#0000ff"/></linearGradient></defs><rect width="100" height="100" fill="url(#g)"/>'
      )
    )
    const e = r.elements[0]
    expect(e.gradient).toEqual({ type: 'linear', from: '#ff0000', to: '#0000ff', angle: 180 })
    expect(r.stats.gradients).toBe(1) // trois couleurs : simplifié
  })

  it('un dégradé radial et un dégradé hérité par `href`', async () => {
    const r = await ok(
      wrap(
        '<defs><linearGradient id="base"><stop offset="0" stop-color="#111111"/><stop offset="1" stop-color="#222222"/></linearGradient><radialGradient id="r" xlink:href="#base" xmlns:xlink="http://www.w3.org/1999/xlink"/></defs><circle cx="50" cy="50" r="40" fill="url(#r)"/>'
      )
    )
    expect(r.elements[0].gradient).toEqual({ type: 'radial', from: '#111111', to: '#222222', angle: 0 })
  })

  it('`use` réutilise un élément', async () => {
    const r = await ok(wrap('<defs><rect id="a" width="10" height="10" fill="red"/></defs><use href="#a" x="20" y="30"/><use href="#a" x="60" y="60"/>'))
    expect(r.elements).toHaveLength(2)
    expect(r.elements[1].x).toBeGreaterThan(r.elements[0].x)
  })

  it('compte ce qui n\'est pas repris', async () => {
    const r = await ok(
      wrap(
        '<defs><pattern id="p" width="4" height="4"><rect width="2" height="2"/></pattern><filter id="f"/></defs><text x="10" y="10">Bonjour</text><image href="data:image/png;base64,AAAA" width="10" height="10"/><g clip-path="url(#c)"><rect width="50" height="50" fill="red" filter="url(#f)"/></g><rect width="20" height="20" fill="url(#p)" stroke="blue"/>'
      )
    )
    expect(r.stats.texts).toBe(1)
    expect(r.stats.images).toBe(1)
    expect(r.stats.masks).toBe(1)
    expect(r.stats.effects).toBe(2)
    expect(r.elements).toHaveLength(2) // le rectangle rouge et le contour bleu du motif
  })

  it('ignore ce qui est caché ou transparent', async () => {
    const r = await ok(wrap('<rect width="10" height="10" fill="red" display="none"/><rect width="10" height="10" fill="red" opacity="0"/><rect width="10" height="10" fill="red" visibility="hidden"/><rect width="10" height="10" fill="blue"/>'))
    expect(r.elements.map((e) => e.fill)).toEqual(['#0000ff'])
  })

  it('sans viewBox, le cadre est la boîte du dessin', async () => {
    const r = await ok(wrap('<rect x="40" y="40" width="20" height="10" fill="red"/>', 'width="100" height="100"'))
    expect(r.elements[0].width).toBeCloseTo(600, 1)
    expect(r.elements[0].height).toBeCloseTo(300, 1)
  })

  it('se place autour du point donné', async () => {
    const r = await convertSvg(wrap('<rect width="100" height="100" fill="red"/>'), PAGE, { center: { x: 100, y: 100 }, makeId })
    if (!r.ok) throw new Error('échec')
    expect(r.elements[0].x).toBeCloseTo(-200, 1)
    expect(r.elements[0].y).toBeCloseTo(-200, 1)
  })

  it('donne son nom aux tracés', async () => {
    const r = await conv(wrap('<rect width="10" height="10"/><rect width="10" height="10"/>'), 'Fusée')
    if (!r.ok) throw new Error('échec')
    expect(r.elements.every((e) => e.name === 'Fusée')).toBe(true)
  })

  it('refuse ce qui n\'est pas un SVG, ou sans forme visible', async () => {
    expect(await conv('pas du xml')).toEqual({ ok: false, reason: 'invalid' })
    expect(await conv('<html/>')).toEqual({ ok: false, reason: 'invalid' })
    expect(await conv(wrap('<text>seulement du texte</text>'))).toEqual({ ok: false, reason: 'empty' })
    expect(await conv(wrap('<rect width="10" height="10" fill="none"/>'))).toEqual({ ok: false, reason: 'empty' })
  })

  it('refuse un dessin trop complexe', async () => {
    const body = Array.from({ length: MAX_SVG_SHAPES + 1 }, (_, i) => `<rect x="${i % 90}" y="${i % 90}" width="5" height="5" fill="red"/>`).join('')
    expect(await conv(wrap(body))).toEqual({ ok: false, reason: 'complex' })
  }, 30000)
})
