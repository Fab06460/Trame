import { DOMParser } from '@xmldom/xmldom'
import { nanoid } from 'nanoid'
import { normalizedOutline, paperScope } from '@/pathBoolean'
import type { Gradient, TrameElement } from '@/types'

/**
 * Import d'un SVG en tracés modifiables : chaque forme du dessin (chemin, rectangle, cercle, ellipse, ligne, polygone…) devient un
 * tracé ordinaire de Trame (`path`, viewBox 100 × 100, `M L C Z` absolus : la plume le rouvre point par point), avec sa couleur, son
 * contour, son opacité et son dégradé, réunis dans un groupe. Le fichier n'est jamais exécuté : on n'en lit que la géométrie et le style.
 *
 * Ce qui n'est pas repris (et se compte dans le rapport) : textes, images incorporées, filtres, motifs, masques et découpes. Les dégradés
 * sont ramenés à deux couleurs (la première et la dernière), sans transformation propre.
 */

type Matrix = [number, number, number, number, number, number]
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0]
/** Au-delà, l'import est refusé : le dessin ferait un document lent à manipuler. */
export const MAX_SVG_SHAPES = 1500
/** Part de la page (largeur et hauteur) que prend le dessin importé. */
export const SVG_FIT = 0.6

const mul = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5]
]

const NUMBER = /[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi
const numbers = (s: string | null | undefined): number[] => (s ?? '').match(NUMBER)?.map(Number) ?? []
const num = (s: string | null | undefined, fallback = 0): number => {
  const v = parseFloat(s ?? '')
  return Number.isFinite(v) ? v : fallback
}

/** La transformation d'un attribut `transform` (`matrix`, `translate`, `scale`, `rotate`, `skewX`, `skewY`, dans l'ordre d'écriture). */
export function parseTransform(value: string | null | undefined): Matrix {
  let m = IDENTITY
  const re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g
  let found: RegExpExecArray | null
  while ((found = re.exec(value ?? ''))) {
    const a = numbers(found[2])
    let t: Matrix | null = null
    switch (found[1]) {
      case 'matrix':
        if (a.length === 6) t = a as Matrix
        break
      case 'translate':
        t = [1, 0, 0, 1, a[0] ?? 0, a[1] ?? 0]
        break
      case 'scale':
        t = [a[0] ?? 1, 0, 0, a[1] ?? a[0] ?? 1, 0, 0]
        break
      case 'rotate': {
        const r = ((a[0] ?? 0) * Math.PI) / 180
        const c = Math.cos(r)
        const s = Math.sin(r)
        const rot: Matrix = [c, s, -s, c, 0, 0]
        t = a.length >= 3 ? mul(mul([1, 0, 0, 1, a[1], a[2]], rot), [1, 0, 0, 1, -a[1], -a[2]]) : rot
        break
      }
      case 'skewX':
        t = [1, 0, Math.tan(((a[0] ?? 0) * Math.PI) / 180), 1, 0, 0]
        break
      case 'skewY':
        t = [1, Math.tan(((a[0] ?? 0) * Math.PI) / 180), 0, 1, 0, 0]
        break
    }
    if (t) m = mul(m, t)
  }
  return m
}

const NAMED =
  'aliceblue:f0f8ff,antiquewhite:faebd7,aqua:00ffff,aquamarine:7fffd4,azure:f0ffff,beige:f5f5dc,bisque:ffe4c4,black:000000,blanchedalmond:ffebcd,blue:0000ff,blueviolet:8a2be2,brown:a52a2a,burlywood:deb887,cadetblue:5f9ea0,chartreuse:7fff00,chocolate:d2691e,coral:ff7f50,cornflowerblue:6495ed,cornsilk:fff8dc,crimson:dc143c,cyan:00ffff,darkblue:00008b,darkcyan:008b8b,darkgoldenrod:b8860b,darkgray:a9a9a9,darkgreen:006400,darkgrey:a9a9a9,darkkhaki:bdb76b,darkmagenta:8b008b,darkolivegreen:556b2f,darkorange:ff8c00,darkorchid:9932cc,darkred:8b0000,darksalmon:e9967a,darkseagreen:8fbc8f,darkslateblue:483d8b,darkslategray:2f4f4f,darkslategrey:2f4f4f,darkturquoise:00ced1,darkviolet:9400d3,deeppink:ff1493,deepskyblue:00bfff,dimgray:696969,dimgrey:696969,dodgerblue:1e90ff,firebrick:b22222,floralwhite:fffaf0,forestgreen:228b22,fuchsia:ff00ff,gainsboro:dcdcdc,ghostwhite:f8f8ff,gold:ffd700,goldenrod:daa520,gray:808080,green:008000,greenyellow:adff2f,grey:808080,honeydew:f0fff0,hotpink:ff69b4,indianred:cd5c5c,indigo:4b0082,ivory:fffff0,khaki:f0e68c,lavender:e6e6fa,lavenderblush:fff0f5,lawngreen:7cfc00,lemonchiffon:fffacd,lightblue:add8e6,lightcoral:f08080,lightcyan:e0ffff,lightgoldenrodyellow:fafad2,lightgray:d3d3d3,lightgreen:90ee90,lightgrey:d3d3d3,lightpink:ffb6c1,lightsalmon:ffa07a,lightseagreen:20b2aa,lightskyblue:87cefa,lightslategray:778899,lightslategrey:778899,lightsteelblue:b0c4de,lightyellow:ffffe0,lime:00ff00,limegreen:32cd32,linen:faf0e6,magenta:ff00ff,maroon:800000,mediumaquamarine:66cdaa,mediumblue:0000cd,mediumorchid:ba55d3,mediumpurple:9370db,mediumseagreen:3cb371,mediumslateblue:7b68ee,mediumspringgreen:00fa9a,mediumturquoise:48d1cc,mediumvioletred:c71585,midnightblue:191970,mintcream:f5fffa,mistyrose:ffe4e1,moccasin:ffe4b5,navajowhite:ffdead,navy:000080,oldlace:fdf5e6,olive:808000,olivedrab:6b8e23,orange:ffa500,orangered:ff4500,orchid:da70d6,palegoldenrod:eee8aa,palegreen:98fb98,paleturquoise:afeeee,palevioletred:db7093,papayawhip:ffefd5,peachpuff:ffdab9,peru:cd853f,pink:ffc0cb,plum:dda0dd,powderblue:b0e0e6,purple:800080,rebeccapurple:663399,red:ff0000,rosybrown:bc8f8f,royalblue:4169e1,saddlebrown:8b4513,salmon:fa8072,sandybrown:f4a460,seagreen:2e8b57,seashell:fff5ee,sienna:a0522d,silver:c0c0c0,skyblue:87ceeb,slateblue:6a5acd,slategray:708090,slategrey:708090,snow:fffafa,springgreen:00ff7f,steelblue:4682b4,tan:d2b48c,teal:008080,thistle:d8bfd8,tomato:ff6347,turquoise:40e0d0,violet:ee82ee,wheat:f5deb3,white:ffffff,whitesmoke:f5f5f5,yellow:ffff00,yellowgreen:9acd32'
const NAMED_COLORS = new Map(NAMED.split(',').map((p) => p.split(':') as [string, string]))

const hex2 = (v: number): string => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number): number => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number): number => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return [f(0) * 255, f(8) * 255, f(4) * 255]
}

/** Une couleur CSS en `#rrggbb` et opacité ; `null` pour « aucune » (`none`, `transparent`) ou une valeur qu'on ne sait pas lire. */
export function parseColor(value: string, current = '#000000'): { hex: string; alpha: number } | null {
  const v = value.trim().toLowerCase()
  if (!v || v === 'none' || v === 'transparent') return null
  if (v === 'currentcolor') return parseColor(current, '#000000')
  const named = NAMED_COLORS.get(v)
  if (named) return { hex: `#${named}`, alpha: 1 }
  let m = /^#([0-9a-f]{3,8})$/.exec(v)
  if (m) {
    let h = m[1]
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('')
    if (h.length !== 6 && h.length !== 8) return null
    return { hex: `#${h.slice(0, 6)}`, alpha: h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1 }
  }
  m = /^(rgba?|hsla?)\(([^)]*)\)$/.exec(v)
  if (m) {
    const parts = m[2].split(/[\s,/]+/).filter(Boolean)
    if (parts.length < 3) return null
    const part = (s: string, scale: number): number => (s.endsWith('%') ? (parseFloat(s) / 100) * scale : parseFloat(s))
    const alpha = parts[3] === undefined ? 1 : Math.max(0, Math.min(1, part(parts[3], 1)))
    let rgb: [number, number, number]
    if (m[1].startsWith('rgb')) rgb = [part(parts[0], 255), part(parts[1], 255), part(parts[2], 255)]
    else rgb = hslToRgb(parseFloat(parts[0]), part(parts[1], 1), part(parts[2], 1))
    if (rgb.some((c) => !Number.isFinite(c))) return null
    return { hex: `#${hex2(rgb[0])}${hex2(rgb[1])}${hex2(rgb[2])}`, alpha: Number.isFinite(alpha) ? alpha : 1 }
  }
  return null
}

/** Règles CSS simples d'un `<style>` : sélecteurs `balise`, `.classe`, `#id`, `balise.classe` (et leurs listes) ; les autres sont ignorés. */
interface CssRule {
  tag?: string
  cls?: string
  id?: string
  weight: number
  props: Record<string, string>
}

function declarations(text: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const part of text.split(';')) {
    const i = part.indexOf(':')
    if (i > 0) out[part.slice(0, i).trim().toLowerCase()] = part.slice(i + 1).replace(/!important/i, '').trim()
  }
  return out
}

export function parseCss(css: string): CssRule[] {
  const rules: CssRule[] = []
  const re = /([^{}]+)\{([^}]*)\}/g
  let m: RegExpExecArray | null
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '')
  while ((m = re.exec(text))) {
    const props = declarations(m[2])
    for (const sel of m[1].split(',')) {
      const s = /^\s*([a-zA-Z][\w-]*)?(?:\.([\w-]+))?(?:#([\w-]+))?\s*$/.exec(sel)
      if (!s || (!s[1] && !s[2] && !s[3])) {
        if (sel.trim() === '*') rules.push({ weight: 0, props })
        continue
      }
      rules.push({ tag: s[1], cls: s[2], id: s[3], weight: (s[1] ? 1 : 0) + (s[2] ? 10 : 0) + (s[3] ? 100 : 0), props })
    }
  }
  return rules
}

/** Les propriétés qui comptent pour le dessin. */
const PROPS = ['fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'opacity', 'display', 'visibility', 'color', 'clip-path', 'mask', 'filter'] as const

interface Paint {
  fill: string
  fillOpacity: number
  fillRule: 'evenodd' | 'nonzero'
  stroke: string
  strokeOpacity: number
  strokeWidth: number
  dash: boolean
  color: string
}

const ROOT_PAINT: Paint = { fill: '#000000', fillOpacity: 1, fillRule: 'nonzero', stroke: 'none', strokeOpacity: 1, strokeWidth: 1, dash: false, color: '#000000' }

const clamp01 = (v: number): number => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1)

interface Stop {
  color: string
  alpha: number
}

interface Shape {
  item: paper.PathItem
  fill: { hex: string; gradient?: Gradient } | null
  fillRule: 'evenodd' | 'nonzero'
  stroke: string | null
  /** épaisseur dans l'unité du dessin, déjà multipliée par l'échelle de la transformation de la forme */
  strokeWidth: number
  dash: boolean
  opacity: number
}

export interface SvgStats {
  /** formes reprises */
  shapes: number
  texts: number
  images: number
  /** découpes et masques */
  masks: number
  /** filtres et motifs */
  effects: number
  /** dégradés simplifiés (plus de deux couleurs, ou transformés) */
  gradients: number
}

export type SvgConversion =
  | { ok: true; elements: TrameElement[]; width: number; height: number; stats: SvgStats }
  | { ok: false; reason: 'invalid' | 'empty' | 'complex' }

/** Le texte d'un SVG depuis une adresse de données (`data:image/svg+xml;base64,…` ou en pourcentages) ; `null` si ce n'en est pas une. */
export function svgSource(src: string): string | null {
  const m = /^data:image\/svg\+xml(;[^,]*)?,/i.exec(src)
  if (!m) return null
  const body = src.slice(m[0].length)
  try {
    if (/;base64/i.test(m[1] ?? '')) {
      const bin = atob(body)
      return new TextDecoder('utf-8').decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
    }
    return decodeURIComponent(body)
  } catch {
    return null
  }
}

type XmlNode = {
  nodeType: number
  nodeName: string
  localName?: string | null
  childNodes: ArrayLike<XmlNode>
  textContent?: string | null
  getAttribute(name: string): string | null
  hasAttribute(name: string): boolean
}

const tagOf = (n: XmlNode): string => (n.localName || n.nodeName.replace(/^.*:/, '')).toLowerCase()
const kids = (n: XmlNode): XmlNode[] => Array.from(n.childNodes).filter((c) => c.nodeType === 1)
const attr = (n: XmlNode, name: string): string | null => (n.hasAttribute(name) ? n.getAttribute(name) : null)
const hrefOf = (n: XmlNode): string | null => {
  const h = attr(n, 'href') ?? attr(n, 'xlink:href')
  return h && h.startsWith('#') ? h.slice(1) : null
}

/**
 * Convertit un SVG en tracés Trame placés au centre de la page (ou de `center`), au plus `SVG_FIT` de sa largeur et de sa hauteur, réunis
 * dans un groupe. Rend la raison de l'échec si le fichier est illisible, sans forme visible, ou trop complexe.
 */
export async function convertSvg(
  source: string,
  page: { width: number; height: number },
  options: { name?: string; center?: { x: number; y: number }; makeId?: () => string } = {}
): Promise<SvgConversion> {
  let root: XmlNode | null = null
  try {
    const parser = new DOMParser({ onError: () => {} })
    const doc = parser.parseFromString(source, 'image/svg+xml') as unknown as { documentElement: XmlNode | null }
    root = doc.documentElement
  } catch {
    return { ok: false, reason: 'invalid' }
  }
  if (!root || tagOf(root) !== 'svg') return { ok: false, reason: 'invalid' }

  const s = await paperScope()
  const stats: SvgStats = { shapes: 0, texts: 0, images: 0, masks: 0, effects: 0, gradients: 0 }

  // index des éléments par identifiant, règles CSS et dégradés
  const byId = new Map<string, XmlNode>()
  const rules: CssRule[] = []
  let visited = 0
  const index = (n: XmlNode): void => {
    if (++visited > 200_000) return
    const id = attr(n, 'id')
    if (id) byId.set(id, n)
    if (tagOf(n) === 'style') rules.push(...parseCss(n.textContent ?? ''))
    for (const c of kids(n)) index(c)
  }
  index(root)
  rules.sort((a, b) => a.weight - b.weight)

  const props = (n: XmlNode): Record<string, string> => {
    const out: Record<string, string> = {}
    for (const p of PROPS) {
      const v = attr(n, p)
      if (v !== null) out[p] = v.trim()
    }
    const tag = tagOf(n)
    const classes = (attr(n, 'class') ?? '').split(/\s+/).filter(Boolean)
    const id = attr(n, 'id')
    for (const r of rules) {
      if (r.tag && r.tag !== tag) continue
      if (r.cls && !classes.includes(r.cls)) continue
      if (r.id && r.id !== id) continue
      Object.assign(out, r.props)
    }
    Object.assign(out, declarations(attr(n, 'style') ?? ''))
    return out
  }

  const paintOf = (parent: Paint, p: Record<string, string>): Paint => {
    const pick = (key: string, inherited: string): string => (p[key] === undefined || p[key] === 'inherit' ? inherited : p[key])
    const color = pick('color', parent.color)
    return {
      fill: pick('fill', parent.fill),
      fillOpacity: p['fill-opacity'] === undefined ? parent.fillOpacity : clamp01(num(p['fill-opacity'], 1)),
      fillRule: p['fill-rule'] === undefined ? parent.fillRule : p['fill-rule'] === 'evenodd' ? 'evenodd' : 'nonzero',
      stroke: pick('stroke', parent.stroke),
      strokeOpacity: p['stroke-opacity'] === undefined ? parent.strokeOpacity : clamp01(num(p['stroke-opacity'], 1)),
      strokeWidth: p['stroke-width'] === undefined ? parent.strokeWidth : Math.max(0, num(p['stroke-width'], 1)),
      dash: p['stroke-dasharray'] === undefined ? parent.dash : p['stroke-dasharray'] !== 'none' && numbers(p['stroke-dasharray']).some((v) => v > 0),
      color
    }
  }

  const stopsOf = (g: XmlNode, seen = new Set<XmlNode>()): Stop[] => {
    if (seen.has(g)) return []
    seen.add(g)
    const own = kids(g)
      .filter((c) => tagOf(c) === 'stop')
      .map((c): Stop | null => {
        const pr = props(c)
        const color = parseColor(pr['stop-color'] ?? attr(c, 'stop-color') ?? declarations(attr(c, 'style') ?? '')['stop-color'] ?? '#000000')
        if (!color) return null
        const op = pr['stop-opacity'] ?? attr(c, 'stop-opacity') ?? declarations(attr(c, 'style') ?? '')['stop-opacity']
        return { color: color.hex, alpha: color.alpha * clamp01(num(op, 1)) }
      })
      .filter((x): x is Stop => x !== null)
    if (own.length) return own
    const ref = hrefOf(g)
    const next = ref ? byId.get(ref) : undefined
    return next ? stopsOf(next, seen) : []
  }

  /** `fill` en couleur ou en dégradé (en CSS : l'angle va vers le haut à 0° et vers la droite à 90°). */
  const fillOf = (value: string, current: string, m: Matrix): { hex: string; alpha: number; gradient?: Gradient } | null => {
    const url = /^url\(\s*['"]?#([^'")\s]+)['"]?\s*\)/.exec(value.trim())
    if (url) {
      const g = byId.get(url[1])
      const tag = g ? tagOf(g) : ''
      if (g && (tag === 'lineargradient' || tag === 'radialgradient')) {
        const stops = stopsOf(g)
        if (!stops.length) return null
        const first = stops[0]
        const last = stops[stops.length - 1]
        if (stops.length > 2 || attr(g, 'gradientTransform')) stats.gradients++
        if (tag === 'radialgradient') return { hex: first.color, alpha: first.alpha, gradient: { type: 'radial', from: first.color, to: last.color, angle: 0 } }
        const coord = (name: string, fallback: number): number => {
          const v = attr(g, name)
          if (v === null) return fallback
          return v.trim().endsWith('%') ? parseFloat(v) / 100 : num(v, fallback)
        }
        const dx = coord('x2', 1) - coord('x1', 0)
        const dy = coord('y2', 0) - coord('y1', 0)
        const tx = m[0] * dx + m[2] * dy
        const ty = m[1] * dx + m[3] * dy
        const angle = Math.round((((Math.atan2(tx, -ty) * 180) / Math.PI) % 360 + 360) % 360)
        return { hex: first.color, alpha: first.alpha, gradient: { type: 'linear', from: first.color, to: last.color, angle } }
      }
      stats.effects++ // motif ou référence introuvable
      return null
    }
    const c = parseColor(value, current)
    return c ? { hex: c.hex, alpha: c.alpha } : null
  }

  const shapes: Shape[] = []
  let tooComplex = false

  const pointsOf = (n: XmlNode): paper.Point[] => {
    const v = numbers(attr(n, 'points'))
    const out: paper.Point[] = []
    for (let i = 0; i + 1 < v.length; i += 2) out.push(new s.Point(v[i], v[i + 1]))
    return out
  }

  const geometry = (n: XmlNode): paper.PathItem | null => {
    switch (tagOf(n)) {
      case 'path': {
        const d = attr(n, 'd')
        if (!d || !d.trim()) return null
        return new s.CompoundPath({ pathData: d, insert: false })
      }
      case 'rect': {
        const w = num(attr(n, 'width'))
        const h = num(attr(n, 'height'))
        if (!(w > 0) || !(h > 0)) return null
        let rx = attr(n, 'rx') === null ? null : Math.max(0, num(attr(n, 'rx')))
        let ry = attr(n, 'ry') === null ? null : Math.max(0, num(attr(n, 'ry')))
        if (rx === null) rx = ry ?? 0
        if (ry === null) ry = rx
        rx = Math.min(rx, w / 2)
        ry = Math.min(ry, h / 2)
        const rect = new s.Rectangle(num(attr(n, 'x')), num(attr(n, 'y')), w, h)
        return rx > 0 && ry > 0 ? new s.Path.Rectangle({ rectangle: rect, radius: new s.Size(rx, ry), insert: false }) : new s.Path.Rectangle({ rectangle: rect, insert: false })
      }
      case 'circle': {
        const r = num(attr(n, 'r'))
        if (!(r > 0)) return null
        return new s.Path.Ellipse({ center: [num(attr(n, 'cx')), num(attr(n, 'cy'))], radius: [r, r], insert: false })
      }
      case 'ellipse': {
        const rx = num(attr(n, 'rx'))
        const ry = num(attr(n, 'ry'))
        if (!(rx > 0) || !(ry > 0)) return null
        return new s.Path.Ellipse({ center: [num(attr(n, 'cx')), num(attr(n, 'cy'))], radius: [rx, ry], insert: false })
      }
      case 'line':
        return new s.Path.Line({ from: [num(attr(n, 'x1')), num(attr(n, 'y1'))], to: [num(attr(n, 'x2')), num(attr(n, 'y2'))], insert: false })
      case 'polyline':
      case 'polygon': {
        const pts = pointsOf(n)
        if (pts.length < 2) return null
        return new s.Path({ segments: pts, closed: tagOf(n) === 'polygon', insert: false })
      }
      default:
        return null
    }
  }

  const SHAPE_TAGS = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon'])
  const SKIPPED = new Set(['defs', 'symbol', 'clippath', 'mask', 'pattern', 'lineargradient', 'radialgradient', 'style', 'title', 'desc', 'metadata', 'filter', 'marker', 'script', 'foreignobject'])
  let uses = 0

  const walk = (n: XmlNode, m: Matrix, parent: Paint, opacity: number, depth: number): void => {
    if (tooComplex || depth > 40) return
    const tag = tagOf(n)
    if (SKIPPED.has(tag)) return
    const p = props(n)
    if (p.display === 'none' || p.visibility === 'hidden' || p.visibility === 'collapse') return
    const own = parseTransform(attr(n, 'transform'))
    const matrix = mul(m, own)
    const paint = paintOf(parent, p)
    const alpha = opacity * clamp01(num(p.opacity, 1))
    if (alpha <= 0) return
    if (p['clip-path'] && p['clip-path'] !== 'none') stats.masks++
    if (p.mask && p.mask !== 'none') stats.masks++
    if (p.filter && p.filter !== 'none') stats.effects++

    if (tag === 'text') {
      stats.texts++
      return
    }
    if (tag === 'image') {
      stats.images++
      return
    }
    if (tag === 'use') {
      const ref = hrefOf(n)
      const target = ref ? byId.get(ref) : undefined
      if (!target || ++uses > 5000) return
      const moved = mul(matrix, [1, 0, 0, 1, num(attr(n, 'x')), num(attr(n, 'y'))])
      const t = tagOf(target)
      if (t === 'symbol' || t === 'svg') for (const c of kids(target)) walk(c, moved, paint, alpha, depth + 1)
      else walk(target, moved, paint, alpha, depth + 1)
      return
    }
    if (SHAPE_TAGS.has(tag)) {
      const fill = tag === 'line' ? null : fillOf(paint.fill, paint.color, matrix) // une ligne n'a pas de surface : son remplissage ne se voit pas
      const strokeColor = paint.stroke.startsWith('url(') ? null : parseColor(paint.stroke, paint.color)
      if (paint.stroke.startsWith('url(')) stats.effects++
      const scale = Math.sqrt(Math.abs(matrix[0] * matrix[3] - matrix[1] * matrix[2]))
      const strokeWidth = strokeColor && paint.strokeWidth > 0 ? paint.strokeWidth * scale : 0
      if (!fill && !strokeWidth) return
      const item = geometry(n)
      if (!item) return
      item.transform(new s.Matrix(matrix[0], matrix[1], matrix[2], matrix[3], matrix[4], matrix[5]))
      if (shapes.length >= MAX_SVG_SHAPES) {
        tooComplex = true
        return
      }
      const visible = fill ? paint.fillOpacity * fill.alpha : (strokeColor?.alpha ?? 1) * paint.strokeOpacity
      shapes.push({
        item,
        fill: fill ? { hex: fill.hex, gradient: fill.gradient } : null,
        fillRule: paint.fillRule,
        stroke: strokeWidth ? (strokeColor as { hex: string }).hex : null,
        strokeWidth,
        dash: paint.dash,
        opacity: alpha * visible
      })
      return
    }
    // groupe (`g`, `a`, `switch`, `svg` imbriqué…) : on descend
    const next = tag === 'svg' && n !== root ? mul(matrix, [1, 0, 0, 1, num(attr(n, 'x')), num(attr(n, 'y'))]) : matrix
    for (const c of kids(n)) walk(c, next, paint, alpha, depth + 1)
  }

  const rootProps = props(root)
  const rootPaint = paintOf(ROOT_PAINT, rootProps)
  for (const c of kids(root)) walk(c, parseTransform(attr(root, 'transform')), rootPaint, clamp01(num(rootProps.opacity, 1)), 0)
  if (tooComplex) return { ok: false, reason: 'complex' }

  // cadre du dessin : le viewBox, à défaut la boîte de ce qui est dessiné
  let frame: { x: number; y: number; w: number; h: number } | null = null
  const vb = numbers(attr(root, 'viewBox'))
  if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) frame = { x: vb[0], y: vb[1], w: vb[2], h: vb[3] }
  if (!frame && shapes.length) {
    const b = shapes.map((sh) => sh.item.bounds).reduce((a, r) => a.unite(r))
    if (b.width > 0 || b.height > 0) frame = { x: b.x, y: b.y, w: Math.max(b.width, 1e-3), h: Math.max(b.height, 1e-3) }
  }
  if (!frame || !shapes.length) return { ok: false, reason: 'empty' }

  const k = Math.min((page.width * SVG_FIT) / frame.w, (page.height * SVG_FIT) / frame.h)
  const width = frame.w * k
  const height = frame.h * k
  const center = options.center ?? { x: page.width / 2, y: page.height / 2 }
  const left = center.x - width / 2
  const top = center.y - height / 2
  const makeId = options.makeId ?? ((): string => nanoid(8))
  const groupId = makeId()
  const elements: TrameElement[] = []

  for (const sh of shapes) {
    const item = sh.item
    const children = (item.className === 'CompoundPath' ? (item as paper.CompoundPath).children : [item]) as paper.Path[]
    if (sh.fill) for (const c of children) c.closed = true // un remplissage ferme implicitement le tracé
    let open = !sh.fill && children.length > 0 && children.every((c) => !c.closed)
    item.translate(new s.Point(-frame.x, -frame.y))
    item.scale(k, k, new s.Point(0, 0))
    item.translate(new s.Point(left, top))
    const b = item.bounds
    let c = normalizedOutline(s, item)
    if (!c && sh.stroke && (b.width >= 0.01 || b.height >= 0.01)) {
      // une ligne parfaitement horizontale ou verticale n'a pas d'épaisseur : on lui donne une boîte d'un pixel
      open = true // sans épaisseur, le remplissage éventuel ne se voit pas : il ne reste que le trait
      c = b.height < 0.01 ? { path: 'M0 50 L100 50', x: b.x, y: b.y - 0.5, width: b.width, height: 1 } : { path: 'M50 0 L50 100', x: b.x - 0.5, y: b.y, width: 1, height: b.height }
    }
    if (!c) continue
    const strokeWidth = sh.stroke ? Math.round(sh.strokeWidth * k * 100) / 100 : 0
    const element: TrameElement = {
      id: makeId(),
      type: 'path',
      ...(options.name ? { name: options.name } : {}),
      x: c.x,
      y: c.y,
      width: c.width,
      height: c.height,
      rotation: 0,
      opacity: Math.round(sh.opacity * 1000) / 1000,
      fill: sh.fill ? sh.fill.hex : 'transparent',
      ...(sh.fill?.gradient ? { gradient: sh.fill.gradient } : {}),
      ...(strokeWidth > 0 && sh.stroke ? { stroke: sh.stroke, strokeWidth, ...(sh.dash ? { strokeDashed: true } : {}) } : {}),
      groupId,
      path: c.path,
      ...(sh.fillRule === 'evenodd' ? { fillRule: 'evenodd' as const } : {}),
      ...(open ? { open: true as const } : {})
    }
    elements.push(element)
  }
  if (!elements.length) return { ok: false, reason: 'empty' }
  if (elements.length === 1) delete elements[0].groupId // pas de groupe d'un seul tracé
  stats.shapes = elements.length
  return { ok: true, elements, width: Math.round(width), height: Math.round(height), stats }
}
