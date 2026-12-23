import type { Pt } from '@/freehand'
import { bezierAt, elementSubpaths, mapNode, refitSubpaths, segmentCount, segmentCurve, toPage, type PenNode, type PenPath, type PenPick } from '@/pen'
import type { TrameElement } from '@/types'

/** Deux extrémités plus proches que cela (en pixels) se fondent en un seul point ; au-delà, un segment les relie. */
export const JOIN_EPS = 0.5

const gap = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y)

const without = (n: PenNode, h: 'inH' | 'outH'): PenNode => {
  const out = { ...n }
  delete out[h]
  return out
}

/** Le même tracé parcouru dans l'autre sens : les poignées d'arrivée et de départ s'échangent, la forme ne change pas. */
export function reverseNodes(nodes: readonly PenNode[]): PenNode[] {
  return [...nodes].reverse().map(({ x, y, inH, outH }) => ({ x, y, ...(outH ? { inH: outH } : {}), ...(inH ? { outH: inH } : {}) }))
}

/** Le dernier point de `a` et le premier de `b` réunis en un seul : l'arrivée de l'un, le départ de l'autre. */
const fuse = (a: PenNode, b: PenNode): PenNode => ({ x: a.x, y: a.y, ...(a.inH ? { inH: a.inH } : {}), ...(b.outH ? { outH: b.outH } : {}) })

/** Met `b` au bout de `a` : les deux points se fondent s'ils se touchent, sinon un segment les relie. */
function append(a: readonly PenNode[], b: readonly PenNode[]): PenNode[] {
  const end = a[a.length - 1]
  if (gap(end, b[0]) <= JOIN_EPS) return [...a.slice(0, -1), fuse(end, b[0]), ...b.slice(1)]
  return [...a.slice(0, -1), without(end, 'outH'), without(b[0], 'inH'), ...b.slice(1)]
}

/** Ferme un tracé ouvert. Des extrémités qui se touchent (un tracé que l'on vient de couper) n'en font plus qu'une : pas de point en double. */
export function closePath(sp: PenPath): PenPath {
  const { nodes } = sp
  if (sp.closed || nodes.length < 2) return sp
  const last = nodes[nodes.length - 1]
  if (nodes.length > 2 && gap(last, nodes[0]) <= JOIN_EPS) return { closed: true, nodes: [fuse(last, nodes[0]), ...nodes.slice(1, -1)] }
  return { closed: true, nodes: [...nodes] }
}

/**
 * Coupe les contours aux points choisis : un contour fermé s'ouvre à cet endroit, un contour ouvert se sépare en deux. Le point est
 * dédoublé et la forme ne bouge pas. `pick` désigne l'une des deux extrémités quand il n'y a qu'une coupe. `null` s'il n'y a rien à
 * couper (aucun point, ou seulement des extrémités).
 */
export function cutPicks(subs: readonly PenPath[], picks: readonly PenPick[]): { subs: PenPath[]; pick: PenPick | null } | null {
  const out: PenPath[] = []
  let cuts = 0
  let pick: PenPick | null = null
  subs.forEach((sp, sub) => {
    const n = sp.nodes.length
    let at = [...new Set(picks.filter((p) => p.sub === sub && p.i >= 0 && p.i < n).map((p) => p.i))].sort((a, b) => a - b)
    if (!sp.closed) at = at.filter((i) => i > 0 && i < n - 1)
    if (!at.length) return void out.push(sp)
    cuts += at.length
    let nodes = sp.nodes
    if (sp.closed) {
      // le contour part du premier point coupé et y revient ; les autres coupes se font comme sur un tracé ouvert
      const first = at[0]
      nodes = [...nodes.slice(first), ...nodes.slice(0, first), nodes[first]]
      at = at.slice(1).map((i) => i - first)
    }
    const stops = [0, ...at, nodes.length - 1]
    for (let k = 0; k + 1 < stops.length; k++) {
      const piece = nodes.slice(stops[k], stops[k + 1] + 1)
      piece[0] = without(piece[0], 'inH')
      piece[piece.length - 1] = without(piece[piece.length - 1], 'outH')
      out.push({ closed: false, nodes: piece })
    }
    pick = { sub: out.length - 1, i: sp.closed ? out[out.length - 1].nodes.length - 1 : 0 }
  })
  return cuts ? { subs: out, pick: cuts === 1 ? pick : null } : null
}

/**
 * Joint deux extrémités choisies : celles d'un même contour le ferment, celles de deux contours n'en font plus qu'un (retourné s'il le
 * faut). `null` si les deux points ne sont pas des extrémités de contours ouverts.
 */
export function joinPicks(subs: readonly PenPath[], picks: readonly PenPick[]): PenPath[] | null {
  if (picks.length !== 2) return null
  const [a, b] = picks[0].sub <= picks[1].sub ? picks : [picks[1], picks[0]]
  const isEnd = (p: PenPick): boolean => !!subs[p.sub] && !subs[p.sub].closed && (p.i === 0 || p.i === subs[p.sub].nodes.length - 1)
  if (!isEnd(a) || !isEnd(b)) return null
  if (a.sub === b.sub) {
    // deux points reliés par un segment droit n'enferment rien
    if (a.i === b.i || subs[a.sub].nodes.length < 3) return null
    return subs.map((sp, k) => (k === a.sub ? closePath(sp) : sp))
  }
  const na = subs[a.sub].nodes
  const nb = subs[b.sub].nodes
  const joined = append(a.i === 0 ? reverseNodes(na) : na, b.i === 0 ? nb : reverseNodes(nb))
  return subs.flatMap((sp, k) => (k === a.sub ? [{ closed: false, nodes: joined }] : k === b.sub ? [] : [sp]))
}

/** Un élément dont le tracé n'est régénéré ou interprété par rien d'autre (formule, QR code, graphique, masque, pile). */
const plainPath = (e: TrameElement): boolean => e.type === 'path' && !e.formula && !e.qr && !e.chart && !e.clip && !e.stack

const onlyOpen = (e: TrameElement): PenNode[] | null => {
  if (!plainPath(e)) return null
  const subs = elementSubpaths(e)
  return subs && subs.length === 1 && !subs[0].closed ? subs[0].nodes : null
}

/** Au moins deux éléments, tous des tracés ouverts d'un seul contour. */
export const canJoinElements = (els: readonly TrameElement[]): boolean => els.length >= 2 && els.every((e) => onlyOpen(e) !== null)

/**
 * Joint plusieurs tracés ouverts en un seul élément, de proche en proche par leurs extrémités les plus voisines. Le résultat prend le
 * style et la place du premier (celui du dessous) ; si ses deux bouts se touchent, il est fermé.
 */
export function joinElements(els: readonly TrameElement[], makeId: () => string): TrameElement | null {
  if (!canJoinElements(els)) return null
  const rest = els.map((e) => (onlyOpen(e) as PenNode[]).map((n) => mapNode(n, (p) => toPage(e, p))))
  let chain = rest.shift() as PenNode[]
  while (rest.length) {
    let best = { d: Infinity, k: 0, flipChain: false, flipNext: false }
    rest.forEach((nodes, k) => {
      for (const flipChain of [false, true])
        for (const flipNext of [false, true]) {
          const d = gap(chain[flipChain ? 0 : chain.length - 1], nodes[flipNext ? nodes.length - 1 : 0])
          if (d < best.d) best = { d, k, flipChain, flipNext }
        }
    })
    const [next] = rest.splice(best.k, 1)
    chain = append(best.flipChain ? reverseNodes(chain) : chain, best.flipNext ? reverseNodes(next) : next)
  }
  const touching = chain.length > 2 && gap(chain[0], chain[chain.length - 1]) <= JOIN_EPS
  const path = touching ? closePath({ closed: false, nodes: chain }) : { closed: false, nodes: chain }
  const base: TrameElement = { ...els[0], id: makeId(), x: 0, y: 0, rotation: 0 }
  delete base.groupId
  delete base.ends
  return { ...base, ...refitSubpaths(base, [path]) }
}

/** Le point est-il à l'intérieur du polygone (règle pair-impair) ? */
function inside(p: Pt, poly: readonly Pt[]): boolean {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}

const outline = (sp: PenPath): Pt[] => {
  const pts: Pt[] = [sp.nodes[0]]
  for (let i = 0; i < segmentCount(sp.nodes, sp.closed); i++) {
    const c = segmentCurve(sp.nodes, i)
    if (c[0] === c[1] && c[2] === c[3]) pts.push(c[3])
    else for (let k = 1; k <= 8; k++) pts.push(bezierAt(c, k / 8))
  }
  return pts
}

/**
 * Les contours à garder ensemble quand on sépare un tracé : un trou reste avec la forme qu'il perce (le « o » d'un mot converti en
 * tracé). Avec `strokeOnly` (un tracé sans remplissage), il n'y a pas de trou : chaque contour est seul.
 */
export function contourGroups(subs: readonly PenPath[], strokeOnly: boolean): PenPath[][] {
  if (strokeOnly || subs.length < 2) return subs.map((sp) => [sp])
  const polys = subs.map(outline)
  // un contour ouvert n'est jamais un trou : deux morceaux que l'on vient de couper se touchent sans se contenir
  const holders = subs.map((sp, i) => (!sp.closed ? [] : polys.flatMap((poly, j) => (j !== i && inside(sp.nodes[0], poly) ? [j] : []))))
  const groups = new Map<number, PenPath[]>()
  subs.forEach((sp, i) => {
    if (holders[i].length % 2 === 0) groups.set(i, [sp])
  })
  subs.forEach((sp, i) => {
    if (holders[i].length % 2 === 0) return
    // la forme percée est la plus intérieure de celles qui entourent le trou
    const owner = holders[i].find((j) => holders[j].length === holders[i].length - 1)
    const group = owner === undefined ? undefined : groups.get(owner)
    if (group) group.push(sp)
    else groups.set(i, [sp])
  })
  return [...groups.values()]
}

/** Un élément par contour (un trou reste avec sa forme), au même endroit et avec le même style ; `null` s'il n'y a rien à séparer. */
export function splitElement(el: TrameElement, makeId: () => string): TrameElement[] | null {
  const subs = plainPath(el) ? elementSubpaths(el) : null
  const groups = subs ? contourGroups(subs, !!el.open) : []
  return groups.length < 2 ? null : groups.map((g) => ({ ...el, id: makeId(), ...refitSubpaths(el, g) }))
}
