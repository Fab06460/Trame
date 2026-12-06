import { useEffect, useRef } from 'react'
import { Circle, Group, Line, Path, Rect } from 'react-konva'
import type Konva from 'konva'
import type { Pt } from '@/freehand'
import { allPicks, elementSubpaths, hasPick, insertNode, isSmooth, moveHandle, moveNode, movePicks, nearestOnPath, pathFromNodes, pathInFrameSubpaths, refitSubpaths, removePicks, scaleNodes, toggleSmooth, type PenNode, type PenPath, type PenPick } from '@/pen'
import { useDraw } from '@/store/draw'
import { useEditor } from '@/store/editor'
import { usePenDraft, usePenEdit } from '@/store/pen'
import type { TrameElement } from '@/types'

const ACCENT = '#7c5cff'
/** Taille d'un point d'ancrage et rayon d'une poignée, en pixels d'écran (ils ne grandissent pas avec le zoom). */
const ANCHOR = 10
const HANDLE = 5

const cursor = (e: Konva.KonvaEventObject<MouseEvent>, value: string): void => {
  const c = e.target.getStage()?.container()
  if (c) c.style.cursor = value
}

/**
 * Le tracé que la plume est en train de poser : la courbe déjà posée, la ligne qui suit le pointeur jusqu'au prochain point, les
 * points (le premier s'agrandit quand le pointeur est assez près pour fermer le tracé) et les poignées du dernier point.
 */
export function PenDraftLayer({ offX, offY, scale }: { offX: number; offY: number; scale: number }): React.JSX.Element | null {
  const nodes = usePenDraft((p) => p.nodes)
  const hover = usePenDraft((p) => p.hover)
  const dragging = usePenDraft((p) => p.dragging)
  const cfg = useDraw((d) => d.settings.pen)
  if (!nodes.length) return null
  const shown: PenNode[] = hover && !dragging ? [...nodes, { x: hover.x, y: hover.y }] : nodes
  const closeHot = !dragging && nodes.length >= 3 && !!hover && Math.hypot(hover.x - nodes[0].x, hover.y - nodes[0].y) <= 10 / scale
  const k = 1 / scale
  const last = nodes[nodes.length - 1]
  return (
    <Group x={offX} y={offY} scaleX={scale} scaleY={scale} listening={false} data-pen-draft>
      <Path data={pathFromNodes(shown, false)} stroke={cfg.color} strokeWidth={cfg.width} opacity={cfg.opacity} lineCap="round" lineJoin="round" />
      {(['inH', 'outH'] as const).map((h) => {
        const p = last[h]
        return p ? (
          <Group key={h}>
            <Line points={[last.x, last.y, p.x, p.y]} stroke={ACCENT} strokeWidth={1 * k} />
            <Circle x={p.x} y={p.y} radius={HANDLE * k * 0.8} fill="#ffffff" stroke={ACCENT} strokeWidth={1.5 * k} />
          </Group>
        ) : null
      })}
      {nodes.map((n, i) => {
        const size = (i === 0 && closeHot ? ANCHOR * 1.6 : ANCHOR * 0.8) * k
        return <Rect key={i} x={n.x} y={n.y} offsetX={size / 2} offsetY={size / 2} width={size} height={size} fill={i === 0 && closeHot ? ACCENT : '#ffffff'} stroke={ACCENT} strokeWidth={1.5 * k} />
      })}
    </Group>
  )
}

/** L'élément tel qu'il est maintenant dans le document (les gestionnaires de glissement ne doivent pas se fier à une copie périmée). */
const latest = (id: string): TrameElement | undefined =>
  useEditor
    .getState()
    .doc.pages.flatMap((p) => p.elements)
    .find((o) => o.id === id)

/** Les contours avec celui-ci remplacé (points, et fermeture si elle est donnée). */
const withSub = (subs: readonly PenPath[], s: number, nodes: PenNode[], closed = subs[s].closed): PenPath[] => subs.map((p, k) => (k === s ? { nodes, closed } : p))

/**
 * Modification d'un tracé point par point, posée sur l'élément (même repère et même rotation que lui) : on tire un point ou une poignée,
 * on clique la courbe pour y ajouter un point, on double-clique un point pour le passer d'angle à courbe, Suppr le retire. Un tracé composé
 * (plusieurs contours : anneau, « O », forme à trous) montre tous ses contours. Toute la séance de glissement est un seul pas
 * d'historique ; la boîte de l'élément se réajuste à l'ensemble des courbes au lâcher.
 */
export function PenEdit({ el, offX, offY, scale }: { el: TrameElement; offX: number; offY: number; scale: number }): React.JSX.Element | null {
  const sel = usePenEdit((p) => p.sel)
  const selSub = usePenEdit((p) => p.sub)
  const picks = usePenEdit((p) => p.picks)
  const snap = useRef<{ subs: PenPath[]; smooth: boolean; picks: PenPick[] } | null>(null)
  const subs = elementSubpaths(el)

  // clavier : Suppr retire le point choisi, les flèches le déplacent, Entrée et Échap terminent
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return
      const cur = latest(el.id)
      const all = cur ? elementSubpaths(cur) : null
      if (!cur || !all) return
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        usePenEdit.getState().set(null)
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault()
        e.stopPropagation()
        usePenEdit.getState().setPicks(allPicks(all))
        return
      }
      const picks = usePenEdit.getState().picks.filter((p) => all[p.sub] && p.i < all[p.sub].nodes.length)
      if (!picks.length) return
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        e.stopPropagation()
        const next = removePicks(all, picks)
        if (!next) return
        useEditor.getState().updateElement(el.id, refitSubpaths(cur, next))
        usePenEdit.getState().select(null)
        return
      }
      const step = e.shiftKey ? 10 : 1
      const d = e.key === 'ArrowLeft' ? [-step, 0] : e.key === 'ArrowRight' ? [step, 0] : e.key === 'ArrowUp' ? [0, -step] : e.key === 'ArrowDown' ? [0, step] : null
      if (!d) return
      e.preventDefault()
      e.stopPropagation()
      useEditor.getState().updateElement(el.id, refitSubpaths(cur, movePicks(all, picks, d[0], d[1])))
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [el.id])

  if (!subs) return null
  const select = usePenEdit.getState().select

  const begin = (smooth: boolean, moving: PenPick[] = []): void => {
    snap.current = { subs, smooth, picks: moving }
    useEditor.getState().beginChange()
  }
  /** pendant le glissement : le chemin suit, dans la boîte de départ (elle se réajuste au lâcher) */
  const follow = (next: PenPath[]): void => useEditor.getState().updateElement(el.id, { path: pathInFrameSubpaths(el, next) }, false)
  const settle = (): void => {
    snap.current = null
    const cur = latest(el.id)
    const p = cur ? elementSubpaths(cur) : null
    if (cur && p) useEditor.getState().updateElement(el.id, refitSubpaths(cur, p), false)
  }
  /** position (en pixels de la page, dans le repère de l'élément) d'un nœud Konva centré sur son point */
  const at = (e: Konva.KonvaEventObject<DragEvent>): Pt => ({ x: e.target.x() / scale, y: e.target.y() / scale })

  /** un clic sur une courbe y ajoute un point : le contour le plus proche du clic */
  const addPoint = (e: Konva.KonvaEventObject<MouseEvent>): void => {
    e.cancelBubble = true
    const rp = e.target.getRelativePointerPosition()
    if (!rp) return
    const p = { x: rp.x / scale, y: rp.y / scale }
    let best: { s: number; seg: number; t: number; dist: number } | null = null
    subs.forEach((sp, s) => {
      const near = nearestOnPath(sp.nodes, sp.closed, p)
      if (near && (!best || near.dist < best.dist)) best = { s, ...near }
    })
    const hit = best as { s: number; seg: number; t: number; dist: number } | null
    if (!hit || hit.dist * scale > 12) return
    useEditor.getState().updateElement(el.id, refitSubpaths(el, withSub(subs, hit.s, insertNode(subs[hit.s].nodes, hit.seg, hit.t))))
    select(hit.seg + 1, hit.s)
  }

  const chosen = sel !== null ? subs[selSub]?.nodes[sel] : undefined
  return (
    <Group x={offX + el.x * scale} y={offY + el.y * scale} rotation={el.rotation} data-pen-edit data-pen-subs={subs.length}>
      {subs.map((sp, s) => (
        <Path key={s} data={pathFromNodes(scaleNodes(sp.nodes, scale), sp.closed)} stroke={ACCENT} strokeWidth={1.5} hitStrokeWidth={14} onMouseDown={addPoint} onMouseEnter={(e) => cursor(e, 'copy')} onMouseLeave={(e) => cursor(e, '')} name="pen-curve" />
      ))}
      {chosen &&
        sel !== null &&
        picks.length === 1 &&
        (['inH', 'outH'] as const).map((h) => {
          const p = chosen[h]
          if (!p) return null
          return (
            <Group key={h}>
              <Line points={[chosen.x * scale, chosen.y * scale, p.x * scale, p.y * scale]} stroke={ACCENT} strokeWidth={1} listening={false} />
              <Circle
                name={`pen-${h}`}
                x={p.x * scale}
                y={p.y * scale}
                radius={HANDLE}
                fill="#ffffff"
                stroke={ACCENT}
                strokeWidth={1.5}
                draggable
                onMouseEnter={(e) => cursor(e, 'move')}
                onMouseLeave={(e) => cursor(e, '')}
                onMouseDown={(e) => (e.cancelBubble = true)}
                onDragStart={(e) => {
                  e.cancelBubble = true
                  begin(isSmooth(subs[selSub].nodes[sel]))
                }}
                onDragMove={(e) => {
                  e.cancelBubble = true
                  const st = snap.current
                  if (st) follow(withSub(st.subs, selSub, moveHandle(st.subs[selSub].nodes, sel, h === 'inH' ? 'in' : 'out', at(e), st.smooth && !e.evt.altKey)))
                }}
                onDragEnd={(e) => {
                  e.cancelBubble = true
                  settle()
                }}
              />
            </Group>
          )
        })}
      {subs.map((sp, s) =>
        scaleNodes(sp.nodes, scale).map((n, i) => (
          <Rect
            key={`${s}-${i}`}
            name={s === 0 ? `pen-node-${i}` : `pen-node-${s}-${i}`}
            x={n.x}
            y={n.y}
            offsetX={ANCHOR / 2}
            offsetY={ANCHOR / 2}
            width={ANCHOR}
            height={ANCHOR}
            fill={hasPick(picks, { sub: s, i }) ? ACCENT : '#ffffff'}
            stroke={ACCENT}
            strokeWidth={1.5}
            draggable
            onMouseEnter={(e) => cursor(e, 'move')}
            onMouseLeave={(e) => cursor(e, '')}
            onMouseDown={(e) => {
              e.cancelBubble = true
              const me = { sub: s, i }
              if (e.evt.shiftKey) usePenEdit.getState().toggle(i, s)
              else if (!hasPick(usePenEdit.getState().picks, me)) select(i, s) // un point déjà choisi garde le groupe : on peut le tirer avec les autres
            }}
            onDblClick={(e) => {
              e.cancelBubble = true
              useEditor.getState().updateElement(el.id, refitSubpaths(el, withSub(subs, s, toggleSmooth(sp.nodes, sp.closed, i))))
            }}
            onDragStart={(e) => {
              e.cancelBubble = true
              const me = { sub: s, i }
              const chosenNow = usePenEdit.getState().picks
              if (!hasPick(chosenNow, me)) select(i, s)
              begin(false, hasPick(chosenNow, me) ? chosenNow : [me])
            }}
            onDragMove={(e) => {
              e.cancelBubble = true
              const st = snap.current
              if (!st) return
              const from = st.subs[s].nodes[i]
              const to = at(e)
              follow(st.picks.length > 1 ? movePicks(st.subs, st.picks, to.x - from.x, to.y - from.y) : withSub(st.subs, s, moveNode(st.subs[s].nodes, i, to)))
            }}
            onDragEnd={(e) => {
              e.cancelBubble = true
              settle()
            }}
          />
        ))
      )}
    </Group>
  )
}
