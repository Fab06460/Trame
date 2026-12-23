import { useMemo, useState } from 'react'
import { nanoid } from 'nanoid'
import { closePath, cutPicks, joinPicks, splitElement } from '@/penJoin'
import { simplifyPath } from '@/pathSimplify'
import { elementSubpaths, movePicksTo, picksCenter, refitSubpaths, removePicks, setPicksSmooth, type PenPath } from '@/pen'
import { NumberField } from '@/components/NumberField'
import { useEditor } from '@/store/editor'
import { usePenEdit } from '@/store/pen'
import { useT } from '@/i18n'
import type { TrameElement } from '@/types'

/**
 * Modification d'un tracé point par point : le bouton qui ouvre ou ferme le mode (poignées sur la page), puis, pendant la modification,
 * les points choisis (un seul, ou plusieurs : Maj+clic, rectangle sur le fond, ⌘A) : angle ou courbe, suppression ; la fermeture du
 * contour du dernier point choisi et, pour un tracé composé (anneau, « O », forme à trous), la suppression des contours des points
 * choisis. N'apparaît que pour un chemin que la plume sait relire (segments droits et courbes de Bézier) : les formes à arcs, par
 * exemple, restent telles quelles.
 */
export function PenPanel({ el }: { el: TrameElement }): React.JSX.Element | null {
  const t = useT()
  const editing = usePenEdit((p) => p.id === el.id)
  const picked = usePenEdit((p) => p.picks)
  const sub = usePenEdit((p) => p.sub)
  const [tolerance, setTolerance] = useState(2)
  const [keepCorners, setKeepCorners] = useState(true)
  const parts = useMemo(() => (editing ? splitElement(el, () => nanoid(8)) : null), [editing, el])
  const subs = elementSubpaths(el)
  if (!subs) return null
  const picks = editing ? picked.filter((p) => subs[p.sub] && p.i < subs[p.sub].nodes.length) : []
  const current = subs[sub] ?? subs[0]
  const hasHandles = (p: { sub: number; i: number }): boolean => !!(subs[p.sub].nodes[p.i].inH || subs[p.sub].nodes[p.i].outH)
  const allSmooth = picks.length > 0 && picks.every(hasHandles)
  const allCorner = picks.length > 0 && picks.every((p) => !hasHandles(p))
  const apply = (next: PenPath[]): void => useEditor.getState().updateElement(el.id, refitSubpaths(el, next))
  const afterRemoval = removePicks(subs, picks)
  const cut = cutPicks(subs, picks)
  const joined = joinPicks(subs, picks)
  const center = picksCenter(subs, el, picks)
  const total = subs.reduce((n, sp) => n + sp.nodes.length, 0)
  const picksSubs = new Set(picks.map((p) => p.sub))
  const keptSubs = subs.filter((_, k) => !picksSubs.has(k))
  return (
    <div data-pen-panel>
      <button data-action="pen-edit" aria-pressed={editing} className={editing ? 'active' : ''} disabled={!!el.locked} onClick={() => usePenEdit.getState().set(editing ? null : el.id)}>
        {t(editing ? 'pen.edit.done' : 'pen.edit')}
      </button>
      {editing && (
        <>
          <small className="hint">{t('pen.edit.hint')}</small>
          <small className="hint">{t('pen.multi.hint')}</small>
          {picks.length > 1 && (
            <small data-pen-picked={picks.length}>{t('pen.picked', { count: picks.length })}</small>
          )}
          {center && (
            <div className="row" title={t('pen.pos.title')} data-pen-position>
              <NumberField label="X" field="penX" value={center.x} suffix="px" disabled={!!el.locked} onCommit={(v) => apply(movePicksTo(subs, el, picks, { x: v, y: center.y }))} />
              <NumberField label="Y" field="penY" value={center.y} suffix="px" disabled={!!el.locked} onCommit={(v) => apply(movePicksTo(subs, el, picks, { x: center.x, y: v }))} />
            </div>
          )}
          <div className="seg" role="group" aria-label={t('pen.node')}>
            <button data-pen-node="corner" disabled={!picks.length} aria-pressed={allCorner} className={allCorner ? 'active' : ''} onClick={() => !allCorner && apply(setPicksSmooth(subs, picks, false))}>
              {t('pen.node.corner')}
            </button>
            <button data-pen-node="smooth" disabled={!picks.length} aria-pressed={allSmooth} className={allSmooth ? 'active' : ''} onClick={() => !allSmooth && apply(setPicksSmooth(subs, picks, true))}>
              {t('pen.node.smooth')}
            </button>
          </div>
          <button
            data-action="pen-delete-node"
            disabled={!afterRemoval}
            onClick={() => {
              if (!afterRemoval) return
              apply(afterRemoval)
              usePenEdit.getState().select(null)
            }}
          >
            {t('pen.node.delete')}
          </button>
          <div className="row">
            <button
              data-action="pen-cut"
              title={t('pen.cut.title')}
              disabled={!!el.locked || !cut}
              onClick={() => {
                if (!cut) return
                apply(cut.subs)
                usePenEdit.getState().setPicks(cut.pick ? [cut.pick] : [])
              }}
            >
              {t('pen.cut')}
            </button>
            <button
              data-action="pen-join"
              title={t('pen.join.title')}
              disabled={!!el.locked || !joined}
              onClick={() => {
                if (!joined) return
                apply(joined)
                usePenEdit.getState().select(null)
              }}
            >
              {t('pen.join')}
            </button>
          </div>
          {parts && (
            <button
              data-action="pen-split"
              title={t('pen.split.title')}
              disabled={!!el.locked}
              onClick={() => {
                if (useEditor.getState().expandElements([{ id: el.id, elements: parts }])) usePenEdit.getState().set(null)
              }}
            >
              {t('pen.split', { count: parts.length })}
            </button>
          )}
          <label>
            <input
              type="checkbox"
              data-field="penClosed"
              checked={current.closed}
              onChange={(e) => apply(subs.map((p, k) => (k === (subs[sub] ? sub : 0) ? e.target.checked ? closePath(p) : { ...p, closed: false } : p)))}
            />
            <span>{t('pen.closed')}</span>
          </label>
          {subs.length > 1 && (
            <button
              data-action="pen-delete-sub"
              title={t('pen.sub.delete.title')}
              disabled={!picks.length || keptSubs.length === 0}
              onClick={() => {
                apply(keptSubs)
                usePenEdit.getState().select(null)
              }}
            >
              {t('pen.sub.delete')}
            </button>
          )}
          <div data-pen-simplify>
            <small className="hint">{t('pen.simplify.hint')}</small>
            <NumberField label={t('pen.simplify.tolerance')} field="penTolerance" value={tolerance} min={0.1} max={50} step={0.5} suffix="px" onCommit={setTolerance} />
            <label>
              <input type="checkbox" data-field="penKeepCorners" checked={keepCorners} onChange={(e) => setKeepCorners(e.target.checked)} />
              <span>{t('pen.simplify.corners')}</span>
            </label>
            <button
              data-action="pen-simplify"
              disabled={!!el.locked}
              onClick={() => {
                apply(subs.map((sp, k) => (picks.length === 0 || picksSubs.has(k) ? simplifyPath(sp, tolerance, keepCorners) : sp)))
                usePenEdit.getState().select(null)
              }}
            >
              {t('pen.simplify')}
            </button>
            <small data-pen-count={total}>{t('pen.count', { count: total })}</small>
          </div>
        </>
      )}
    </div>
  )
}
