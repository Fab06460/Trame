import { describe, expect, it } from 'vitest'
import { simplifyPath } from '@/pathSimplify'
import { bezierAt, segmentCount, segmentCurve, subpathsFromPath, type PenNode, type PenPath } from '@/pen'

const sampleCurve = (p: PenPath, perSeg = 60): Array<{ x: number; y: number }> => {
  const out: Array<{ x: number; y: number }> = []
  for (let i = 0; i < segmentCount(p.nodes, p.closed); i++) {
    const c = segmentCurve(p.nodes, i)
    for (let k = 0; k <= perSeg; k++) out.push(bezierAt(c, k / perSeg))
  }
  return out
}
const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y)
/** Distance d'un point à une ligne brisée. */
const toPolyline = (p: { x: number; y: number }, line: Array<{ x: number; y: number }>): number => {
  let best = Infinity
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]
    const b = line[i + 1]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const l2 = dx * dx + dy * dy
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2))
    best = Math.min(best, dist(p, { x: a.x + t * dx, y: a.y + t * dy }))
  }
  return best
}
/** Le plus grand écart entre deux courbes, dans les deux sens (distance de Hausdorff approchée par échantillons). */
const hausdorff = (a: PenPath, b: PenPath): number => {
  const sa = sampleCurve(a, 60)
  const sb = sampleCurve(b, 60)
  return Math.max(...sa.map((p) => toPolyline(p, sb)), ...sb.map((p) => toPolyline(p, sa)))
}

const circle = (n: number, r = 100): PenPath => ({
  closed: true,
  nodes: Array.from({ length: n }, (_, i) => ({ x: 150 + r * Math.cos((2 * Math.PI * i) / n), y: 150 + r * Math.sin((2 * Math.PI * i) / n) }))
})

describe('simplifyPath', () => {
  it('un cercle de 200 points devient quelques courbes qui restent dans la tolérance', () => {
    const src = circle(200)
    const out = simplifyPath(src, 0.5)
    expect(out.closed).toBe(true)
    expect(out.nodes.length).toBeLessThanOrEqual(12)
    expect(out.nodes.length).toBeGreaterThanOrEqual(3)
    expect(out.nodes.some((n) => n.inH || n.outH)).toBe(true)
    expect(hausdorff(src, out)).toBeLessThan(1)
  })

  it('une tolérance plus large garde moins de points', () => {
    const src = circle(200)
    expect(simplifyPath(src, 5).nodes.length).toBeLessThanOrEqual(simplifyPath(src, 0.2).nodes.length)
  })

  it('un carré garde ses quatre angles et ses côtés droits, même avec des points au milieu des côtés', () => {
    const sq: PenPath = {
      closed: true,
      nodes: [0, 50, 100, 100, 100, 50, 0, 0].map((_, i) => {
        const pts = [[0, 0], [50, 0], [100, 0], [100, 50], [100, 100], [50, 100], [0, 100], [0, 50]]
        return { x: pts[i][0], y: pts[i][1] }
      })
    }
    const out = simplifyPath(sq, 1)
    expect(out.nodes).toHaveLength(4)
    expect(out.nodes.every((n) => !n.inH && !n.outH)).toBe(true)
    expect(hausdorff(sq, out)).toBeLessThan(0.5)
  })

  it('sans « garder les angles », les angles sont arrondis (lissage)', () => {
    const zig: PenPath = { closed: false, nodes: [0, 20, 40, 60, 80, 100].map((x, i): PenNode => ({ x, y: i % 2 ? 10 : 0 })) }
    const kept = simplifyPath(zig, 3, true)
    const smooth = simplifyPath(zig, 3, false)
    expect(smooth.nodes.length).toBeLessThan(zig.nodes.length)
    expect(smooth.nodes.some((n) => n.inH || n.outH)).toBe(true)
    expect(kept.nodes.length).toBeGreaterThanOrEqual(smooth.nodes.length)
  })

  it('un tracé ouvert garde ses deux extrémités exactes', () => {
    const open: PenPath = { closed: false, nodes: Array.from({ length: 80 }, (_, i) => ({ x: i * 3, y: Math.sin(i / 8) * 40 })) }
    const out = simplifyPath(open, 1)
    expect(out.closed).toBe(false)
    expect(out.nodes[0]).toMatchObject({ x: 0, y: 0 })
    expect(out.nodes[out.nodes.length - 1].x).toBeCloseTo(79 * 3, 6)
    expect(out.nodes.length).toBeLessThan(15)
    expect(hausdorff(open, out)).toBeLessThan(1.5)
  })

  it('une courbe déjà simple reste simple', () => {
    const p = subpathsFromPath('M0 0 C40 0 60 100 100 100')?.[0] as PenPath
    const out = simplifyPath(p, 1)
    expect(out.nodes).toHaveLength(2)
    expect(hausdorff(p, out)).toBeLessThan(1.5)
  })

  it('un contour de deux points est rendu tel quel', () => {
    const p: PenPath = { closed: false, nodes: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }
    expect(simplifyPath(p, 1)).toBe(p)
  })

  it('ne rend jamais plus de points qu\'il n\'y en avait pour un tracé dense', () => {
    const src = circle(60)
    expect(simplifyPath(src, 0.3).nodes.length).toBeLessThanOrEqual(60)
  })

  it('un contour à courbes et à angles garde ses angles et suit la forme', () => {
    // un demi-disque : un arc de cercle fermé par un diamètre droit
    const arc = Array.from({ length: 60 }, (_, i): PenNode => ({ x: 100 + 100 * Math.cos((Math.PI * i) / 59), y: 100 - 100 * Math.sin((Math.PI * i) / 59) }))
    const half: PenPath = { closed: true, nodes: arc }
    const out = simplifyPath(half, 0.5)
    expect(out.nodes.length).toBeLessThanOrEqual(8)
    expect(hausdorff(half, out)).toBeLessThan(1)
  })
})
