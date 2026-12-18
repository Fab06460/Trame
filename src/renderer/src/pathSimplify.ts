import type { Pt } from '@/freehand'
import { bezierAt, segmentCount, segmentCurve, type PenNode, type PenPath } from '@/pen'

/**
 * Simplifier et lisser un contour : ses courbes sont échantillonnées, découpées aux angles (si on les garde), puis chaque morceau est
 * ajusté par le moins possible de courbes de Bézier cubiques qui restent à moins de `tolerance` pixels des points d'origine
 * (algorithme de Philip J. Schneider, « An Algorithm for Automatically Fitting Digitized Curves », Graphics Gems, 1990).
 */

const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y })
const add = (a: Pt, b: Pt): Pt => ({ x: a.x + b.x, y: a.y + b.y })
const mul = (a: Pt, k: number): Pt => ({ x: a.x * k, y: a.y * k })
const dot = (a: Pt, b: Pt): number => a.x * b.x + a.y * b.y
const len = (a: Pt): number => Math.hypot(a.x, a.y)
const norm = (a: Pt): Pt => {
  const l = len(a)
  return l < 1e-12 ? { x: 0, y: 0 } : { x: a.x / l, y: a.y / l }
}

type Bez = [Pt, Pt, Pt, Pt]

const bezPoint = (b: Bez, t: number): Pt => bezierAt(b, t)
const bezD1 = (b: Bez, t: number): Pt => {
  const m = 1 - t
  return add(add(mul(sub(b[1], b[0]), 3 * m * m), mul(sub(b[2], b[1]), 6 * m * t)), mul(sub(b[3], b[2]), 3 * t * t))
}
const bezD2 = (b: Bez, t: number): Pt => {
  const m = 1 - t
  return add(mul(add(sub(b[2], mul(b[1], 2)), b[0]), 6 * m), mul(add(sub(b[3], mul(b[2], 2)), b[1]), 6 * t))
}

function chordLengthParameters(points: readonly Pt[]): number[] {
  const u = [0]
  for (let i = 1; i < points.length; i++) u.push(u[i - 1] + len(sub(points[i], points[i - 1])))
  const total = u[u.length - 1] || 1
  return u.map((v) => v / total)
}

function generateBezier(points: readonly Pt[], u: readonly number[], tLeft: Pt, tRight: Pt): Bez {
  const first = points[0]
  const last = points[points.length - 1]
  let c00 = 0
  let c01 = 0
  let c11 = 0
  let x0 = 0
  let x1 = 0
  for (let i = 0; i < points.length; i++) {
    const t = u[i]
    const m = 1 - t
    const b1 = 3 * t * m * m
    const b2 = 3 * t * t * m
    const a1 = mul(tLeft, b1)
    const a2 = mul(tRight, b2)
    c00 += dot(a1, a1)
    c01 += dot(a1, a2)
    c11 += dot(a2, a2)
    const tmp = sub(points[i], add(mul(first, m * m * m + b1), mul(last, b2 + t * t * t)))
    x0 += dot(a1, tmp)
    x1 += dot(a2, tmp)
  }
  const det = c00 * c11 - c01 * c01
  const alphaL = det === 0 ? 0 : (x0 * c11 - x1 * c01) / det
  const alphaR = det === 0 ? 0 : (c00 * x1 - c01 * x0) / det
  const seg = len(sub(last, first))
  const eps = 1e-6 * seg
  if (alphaL < eps || alphaR < eps) {
    const d = seg / 3
    return [first, add(first, mul(tLeft, d)), add(last, mul(tRight, d)), last]
  }
  return [first, add(first, mul(tLeft, alphaL)), add(last, mul(tRight, alphaR)), last]
}

function reparameterize(b: Bez, points: readonly Pt[], u: readonly number[]): number[] {
  return u.map((t, i) => {
    const d = sub(bezPoint(b, t), points[i])
    const d1 = bezD1(b, t)
    const d2 = bezD2(b, t)
    const num = dot(d, d1)
    const den = dot(d1, d1) + dot(d, d2)
    return den === 0 ? t : Math.min(1, Math.max(0, t - num / den))
  })
}

/** L'écart maximal (au carré) entre la courbe et les points, et le point où il est atteint. */
function maxError(b: Bez, points: readonly Pt[], u: readonly number[]): { err: number; split: number } {
  let split = Math.floor(points.length / 2)
  let worst = 0
  for (let i = 1; i < points.length - 1; i++) {
    const p = bezPoint(b, u[i])
    const d = sub(p, points[i])
    const e = dot(d, d)
    if (e >= worst) {
      worst = e
      split = i
    }
  }
  return { err: worst, split }
}

function fitCubic(points: readonly Pt[], tLeft: Pt, tRight: Pt, tol: number, depth = 0): Bez[] {
  const first = points[0]
  const last = points[points.length - 1]
  if (points.length === 2) {
    const d = len(sub(last, first)) / 3
    return [[first, add(first, mul(tLeft, d)), add(last, mul(tRight, d)), last]]
  }
  const tolSq = tol * tol
  let u = chordLengthParameters(points)
  let b = generateBezier(points, u, tLeft, tRight)
  let { err, split } = maxError(b, points, u)
  if (err < tolSq) return [b]
  if (err < tolSq * 4 && depth < 60) {
    for (let k = 0; k < 20; k++) {
      u = reparameterize(b, points, u)
      b = generateBezier(points, u, tLeft, tRight)
      ;({ err, split } = maxError(b, points, u))
      if (err < tolSq) return [b]
    }
  }
  // on coupe au pire point : la tangente y est celle de la corde entre ses voisins
  split = Math.min(points.length - 2, Math.max(1, split))
  let center = sub(points[split - 1], points[split + 1])
  if (center.x === 0 && center.y === 0) {
    const e = sub(points[split - 1], points[split])
    center = { x: -e.y, y: e.x }
  }
  const toCenter = norm(center)
  const fromCenter = mul(toCenter, -1)
  return [...fitCubic(points.slice(0, split + 1), tLeft, toCenter, tol, depth + 1), ...fitCubic(points.slice(split), fromCenter, tRight, tol, depth + 1)]
}

/** Vrai si la courbe reste à moins de `tol` de sa corde : on la remplace par un segment droit. */
function isStraight(b: Bez, tol: number): boolean {
  const ax = b[3].x - b[0].x
  const ay = b[3].y - b[0].y
  const l = Math.hypot(ax, ay)
  if (l < 1e-9) return false
  const near = (p: Pt): boolean => {
    const t = ((p.x - b[0].x) * ax + (p.y - b[0].y) * ay) / (l * l)
    return t > -0.1 && t < 1.1 && Math.abs((p.x - b[0].x) * ay - (p.y - b[0].y) * ax) / l <= tol * 0.5
  }
  return near(b[1]) && near(b[2])
}

interface Sample {
  p: Pt
  /** rang du point d'ancrage d'origine, ou -1 pour un point d'échantillonnage intermédiaire */
  node: number
}

const dedupe = (pts: readonly Pt[]): Pt[] => pts.filter((p, i) => i === 0 || len(sub(p, pts[i - 1])) > 1e-9)

/** La direction d'arrivée (`end`) ou de départ d'un point d'ancrage, d'après ses poignées ou, sans poignée, son segment. */
function direction(nodes: readonly PenNode[], i: number, closed: boolean, end: boolean): Pt {
  const n = nodes[i]
  const count = nodes.length
  const h = end ? n.inH : n.outH
  if (h && len(sub(h, n)) > 1e-9) return norm(end ? sub(n, h) : sub(h, n))
  const other = end ? (i > 0 ? nodes[i - 1] : closed ? nodes[count - 1] : undefined) : i < count - 1 ? nodes[i + 1] : closed ? nodes[0] : undefined
  if (!other) return { x: 0, y: 0 }
  const o = end ? (other.outH ?? other) : (other.inH ?? other)
  return norm(end ? sub(n, o) : sub(o, n))
}

/**
 * Le contour avec moins de points. `tolerance` : écart maximal toléré, en pixels. `keepCorners` : les angles (changements de direction de
 * plus de 25°) restent des angles ; sinon ils sont arrondis, ce qui lisse un tracé anguleux. Un contour de moins de trois points est rendu tel quel.
 */
export function simplifyPath(path: PenPath, tolerance: number, keepCorners = true): PenPath {
  const { nodes, closed } = path
  if (nodes.length < 3) return path
  const tol = Math.max(0.01, tolerance)
  const count = nodes.length
  const segs = segmentCount(nodes, closed)

  // échantillonnage : chaque segment courbe en autant de points que sa taille l'exige
  const samples: Sample[] = []
  for (let i = 0; i < segs; i++) {
    const c = segmentCurve(nodes, i)
    samples.push({ p: { x: c[0].x, y: c[0].y }, node: i })
    if (c[0] !== c[1] || c[2] !== c[3]) {
      const poly = len(sub(c[1], c[0])) + len(sub(c[2], c[1])) + len(sub(c[3], c[2]))
      const n = Math.min(40, Math.max(2, Math.ceil(poly / Math.max(tol / 2, 0.5))))
      for (let k = 1; k < n; k++) samples.push({ p: bezierAt(c, k / n), node: -1 })
    }
  }
  if (!closed) samples.push({ p: { x: nodes[count - 1].x, y: nodes[count - 1].y }, node: count - 1 })

  // les angles : des points d'ancrage où la direction change de plus de 25°
  const isCorner = (i: number): boolean => {
    if (!closed && (i === 0 || i === count - 1)) return true
    if (!keepCorners) return false
    const a = direction(nodes, i, closed, true)
    const b = direction(nodes, i, closed, false)
    if ((a.x === 0 && a.y === 0) || (b.x === 0 && b.y === 0)) return false
    return dot(a, b) < Math.cos((25 * Math.PI) / 180)
  }
  const cornerIdx: number[] = []
  samples.forEach((s, k) => {
    if (s.node >= 0 && isCorner(s.node)) cornerIdx.push(k)
  })

  // les morceaux entre deux angles (un contour fermé sans angle : un seul morceau, de son premier point à lui-même)
  const runs: Pt[][] = []
  let smoothClosed = false
  if (!closed) {
    for (let c = 0; c + 1 < cornerIdx.length; c++) runs.push(samples.slice(cornerIdx[c], cornerIdx[c + 1] + 1).map((s) => s.p))
  } else if (cornerIdx.length === 0) {
    smoothClosed = true
    runs.push([...samples.map((s) => s.p), samples[0].p])
  } else {
    for (let c = 0; c < cornerIdx.length; c++) {
      const from = cornerIdx[c]
      const to = cornerIdx[(c + 1) % cornerIdx.length]
      const part = to > from ? samples.slice(from, to + 1) : [...samples.slice(from), ...samples.slice(0, to + 1)]
      runs.push(part.map((s) => s.p))
    }
  }

  // chaque morceau devient quelques courbes ; leurs jonctions deviennent les points d'ancrage du résultat
  const out: PenNode[] = []
  const pushRun = (pts: Pt[], tLeft0?: Pt, tRight0?: Pt): void => {
    const clean = dedupe(pts)
    if (clean.length < 2) return
    const tLeft = tLeft0 ?? norm(sub(clean[1], clean[0]))
    const tRight = tRight0 ?? norm(sub(clean[clean.length - 2], clean[clean.length - 1]))
    const beziers = fitCubic(clean, tLeft, tRight, tol)
    beziers.forEach((b, k) => {
      const straight = isStraight(b, tol)
      if (out.length === 0 || !same(out[out.length - 1], b[0])) out.push({ x: b[0].x, y: b[0].y })
      const from = out[out.length - 1]
      if (!straight && len(sub(b[1], b[0])) > 1e-6) from.outH = b[1]
      out.push({ x: b[3].x, y: b[3].y, ...(!straight && len(sub(b[2], b[3])) > 1e-6 ? { inH: b[2] } : {}) })
    })
  }
  const same = (a: Pt, b: Pt): boolean => Math.hypot(a.x - b.x, a.y - b.y) < 1e-6

  if (smoothClosed) {
    const pts = runs[0]
    const t = norm(sub(pts[1], pts[pts.length - 2]))
    pushRun(pts, t, mul(t, -1))
  } else for (const r of runs) pushRun(r)

  if (closed) {
    // le dernier point retombe sur le premier : il n'en fait qu'un (ses poignées sont reprises)
    const lastNode = out[out.length - 1]
    const firstNode = out[0]
    if (out.length > 1 && same(lastNode, firstNode)) {
      if (lastNode.inH) firstNode.inH = lastNode.inH
      out.pop()
    }
  }
  if (out.length < 2) return path
  return { nodes: out, closed }
}
