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
  const subs = elementSubpaths(el)
  if (!subs) return null
  const picks = editing ? picked.filter((p) => subs[p.sub] && p.i < subs[p.sub].nodes.length) : []
  const current = subs[sub] ?? subs[0]
  const hasHandles = (p: { sub: number; i: number }): boolean => !!(subs[p.sub].nodes[p.i].inH || subs[p.sub].nodes[p.i].outH)
  const allSmooth = picks.length > 0 && picks.every(hasHandles)
  const allCorner = picks.length > 0 && picks.every((p) => !hasHandles(p))
  const apply = (next: PenPath[]): void => useEditor.getState().updateElement(el.id, refitSubpaths(el, next))
  const afterRemoval = removePicks(subs, picks)
  const center = picksCenter(subs, el, picks)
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
          <label>
            <input
              type="checkbox"
              data-field="penClosed"
              checked={current.closed}
              onChange={(e) => apply(subs.map((p, k) => (k === (subs[sub] ? sub : 0) ? { ...p, closed: e.target.checked } : p)))}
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
        </>
      )}
    </div>
  )
}
