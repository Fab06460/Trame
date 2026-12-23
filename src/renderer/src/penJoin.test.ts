import { describe, expect, it } from 'vitest'
import { elementSubpaths, fitSubpaths, pathFromSubpaths, subpathsFromPath, toPage, type PenNode, type PenPath } from './pen'
import { canJoinElements, closePath, contourGroups, cutPicks, joinElements, joinPicks, reverseNodes, splitElement } from './penJoin'
import type { TrameElement } from './types'

const sub = (closed: boolean, ...pts: Array<[number, number]>): PenPath => ({ closed, nodes: pts.map(([x, y]) => ({ x, y })) })
const square = sub(true, [0, 0], [100, 0], [100, 100], [0, 100])
const curved: PenPath = {
  closed: false,
  nodes: [
    { x: 0, y: 0, outH: { x: 10, y: -20 } },
    { x: 50, y: 0, inH: { x: 40, y: -20 }, outH: { x: 60, y: 20 } },
    { x: 100, y: 0, inH: { x: 90, y: 20 } }
  ]
}
let ids = 0
const id = (): string => `n${++ids}`
const element = (subs: PenPath[], more: Partial<TrameElement> = {}): TrameElement => ({ id: id(), type: 'path', rotation: 0, opacity: 1, fill: '#000000', ...fitSubpaths(subs), ...more })
const ends = (e: TrameElement): PenNode[][] => (elementSubpaths(e) ?? []).map((s) => s.nodes.map((n) => toPage(e, n)))

describe('couper', () => {
  it('ouvre un contour fermé au point choisi, sans changer la forme', () => {
    const cut = cutPicks([square], [{ sub: 0, i: 1 }])
    expect(cut?.subs).toEqual([sub(false, [100, 0], [100, 100], [0, 100], [0, 0], [100, 0])])
    expect(cut?.pick).toEqual({ sub: 0, i: 4 })
  })

  it('sépare un contour ouvert en deux ; chaque morceau garde ses poignées utiles', () => {
    const cut = cutPicks([curved], [{ sub: 0, i: 1 }])
    expect(cut?.subs).toHaveLength(2)
    expect(cut?.subs[0].nodes[1]).toEqual({ x: 50, y: 0, inH: { x: 40, y: -20 } })
    expect(cut?.subs[1].nodes[0]).toEqual({ x: 50, y: 0, outH: { x: 60, y: 20 } })
    expect(cut?.pick).toEqual({ sub: 1, i: 0 })
  })

  it('plusieurs points : un contour fermé coupé en deux endroits donne deux tracés', () => {
    const cut = cutPicks([square], [{ sub: 0, i: 2 }, { sub: 0, i: 0 }])
    expect(cut?.subs).toEqual([sub(false, [0, 0], [100, 0], [100, 100]), sub(false, [100, 100], [0, 100], [0, 0])])
    expect(cut?.pick).toBeNull()
  })

  it('une extrémité ne se coupe pas, les autres contours ne changent pas', () => {
    expect(cutPicks([curved], [{ sub: 0, i: 0 }, { sub: 0, i: 2 }])).toBeNull()
    expect(cutPicks([curved], [])).toBeNull()
    expect(cutPicks([curved, square], [{ sub: 1, i: 0 }])?.subs[0]).toBe(curved)
  })
})

describe('joindre', () => {
  it('recolle exactement ce que l\'on vient de couper', () => {
    const open = cutPicks([curved], [{ sub: 0, i: 1 }])!.subs
    expect(joinPicks(open, [{ sub: 0, i: 1 }, { sub: 1, i: 0 }])).toEqual([curved])
    const ring = cutPicks([square], [{ sub: 0, i: 0 }])!.subs
    expect(joinPicks(ring, [{ sub: 0, i: 0 }, { sub: 0, i: 4 }])).toEqual([square])
  })

  it('relie par un segment deux extrémités éloignées, dans les quatre orientations', () => {
    const a = sub(false, [0, 0], [10, 0])
    const b = sub(false, [30, 0], [40, 0])
    const xs = (i: number, j: number): number[] => joinPicks([a, b], [{ sub: 0, i }, { sub: 1, i: j }])![0].nodes.map((n) => n.x)
    expect(xs(1, 0)).toEqual([0, 10, 30, 40])
    expect(xs(1, 1)).toEqual([0, 10, 40, 30])
    expect(xs(0, 0)).toEqual([10, 0, 30, 40])
    expect(xs(0, 1)).toEqual([10, 0, 40, 30])
  })

  it('refuse un point intérieur, un contour fermé, un segment seul', () => {
    expect(joinPicks([curved], [{ sub: 0, i: 0 }, { sub: 0, i: 1 }])).toBeNull()
    expect(joinPicks([square, curved], [{ sub: 0, i: 0 }, { sub: 1, i: 0 }])).toBeNull()
    expect(joinPicks([sub(false, [0, 0], [10, 0])], [{ sub: 0, i: 0 }, { sub: 0, i: 1 }])).toBeNull()
    expect(joinPicks([curved], [{ sub: 0, i: 0 }])).toBeNull()
  })

  it('closePath ne laisse pas de point en double, même après relecture du chemin', () => {
    const closed = closePath(cutPicks([square], [{ sub: 0, i: 2 }])!.subs[0])
    expect(closed.nodes).toHaveLength(4)
    expect(subpathsFromPath(pathFromSubpaths([closed]))?.[0].nodes).toHaveLength(4)
  })

  it('reverseNodes deux fois rend le tracé d\'origine', () => {
    expect(reverseNodes(reverseNodes(curved.nodes))).toEqual(curved.nodes)
    expect(reverseNodes(curved.nodes)[0]).toEqual({ x: 100, y: 0, outH: { x: 90, y: 20 } })
  })
})

describe('joindre des éléments', () => {
  const line = (a: [number, number], b: [number, number], more: Partial<TrameElement> = {}): TrameElement => element([sub(false, a, b)], { open: true, stroke: '#ff0000', strokeWidth: 3, ...more })

  it('relie les tracés par leurs bouts les plus proches, avec le style du premier', () => {
    const joined = joinElements([line([0, 0], [100, 50]), line([300, 90], [200, 60], { stroke: '#0000ff' }), line([104, 50], [196, 60])], id)!
    expect(joined.stroke).toBe('#ff0000')
    const pts = ends(joined)[0]
    expect(pts.map((p) => Math.round(p.x))).toEqual([0, 100, 104, 196, 200, 300])
  })

  it('tient compte de la rotation d\'un élément', () => {
    const turned = line([0, 0], [100, 40], { rotation: 90, x: 500, y: 100 })
    const joined = joinElements([turned, line([0, 0], [20, 30])], id)!
    const pts = ends(joined)[0]
    const want = ends(turned)[0]
    for (const w of want) expect(pts.some((p) => Math.hypot(p.x - w.x, p.y - w.y) < 0.1)).toBe(true)
    expect(joined.rotation).toBe(0)
  })

  it('des bouts qui se touchent se fondent, et une boucle se ferme', () => {
    const joined = joinElements([line([0, 0], [100, 10]), line([100, 10], [50, 90]), line([50, 90], [0, 0])], id)!
    const subs = elementSubpaths(joined)!
    expect(subs[0].closed).toBe(true)
    expect(subs[0].nodes).toHaveLength(3)
  })

  it('refuse un tracé fermé, composé ou une formule', () => {
    const a = line([0, 0], [10, 10])
    expect(canJoinElements([a])).toBe(false)
    expect(canJoinElements([a, element([square])])).toBe(false)
    expect(canJoinElements([a, element([curved, curved])])).toBe(false)
    expect(canJoinElements([a, line([0, 0], [5, 5], { clip: true })])).toBe(false)
  })
})

describe('séparer', () => {
  const hole = sub(true, [25, 25], [75, 25], [75, 75], [25, 75])
  const island = sub(true, [40, 40], [60, 40], [60, 60], [40, 60])
  const far = sub(true, [200, 0], [300, 0], [300, 100])

  it('un trou reste avec sa forme, un îlot dans le trou est à part', () => {
    expect(contourGroups([hole, square, far, island], false)).toEqual([[square, hole], [far], [island]])
  })

  it('sans remplissage, chaque contour est seul', () => {
    expect(contourGroups([square, hole], true)).toEqual([[square], [hole]])
  })

  it('les morceaux d\'un contour coupé partout sont tous séparés', () => {
    const cut = cutPicks([square], [0, 1, 2, 3].map((i) => ({ sub: 0, i })))!.subs
    expect(contourGroups(cut, false)).toHaveLength(4)
  })

  it('splitElement laisse chaque morceau à sa place', () => {
    const el = element([square, hole, far], { rotation: 30 })
    const parts = splitElement(el, id)!
    expect(parts).toHaveLength(2)
    const before = ends(el).flat()
    const after = parts.flatMap(ends).flat()
    expect(after).toHaveLength(before.length)
    before.forEach((p, i) => expect(Math.hypot(p.x - after[i].x, p.y - after[i].y)).toBeLessThan(0.05))
    expect(splitElement(element([square, hole]), id)).toBeNull()
  })
})
