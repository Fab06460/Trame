import { elementSubpaths, refitSubpaths, removeNode, toggleSmooth, type PenNode, type PenPath } from '@/pen'
import { useEditor } from '@/store/editor'
import { usePenEdit } from '@/store/pen'
import { useT } from '@/i18n'
import type { TrameElement } from '@/types'

/**
 * Modification d'un tracé point par point : le bouton qui ouvre ou ferme le mode (poignées sur la page), puis, pendant la modification,
 * le point choisi (angle ou courbe, suppression), la fermeture du contour et, pour un tracé composé (anneau, « O », forme à trous), la
 * suppression du contour choisi. N'apparaît que pour un chemin que la plume sait relire (segments droits et courbes de Bézier) : les
 * formes à arcs, par exemple, restent telles quelles.
 */
export function PenPanel({ el }: { el: TrameElement }): React.JSX.Element | null {
  const t = useT()
  const editing = usePenEdit((p) => p.id === el.id)
  const sel = usePenEdit((p) => p.sel)
  const sub = usePenEdit((p) => p.sub)
  const subs = elementSubpaths(el)
  if (!subs) return null
  const current = subs[sub] ?? subs[0]
  const { nodes, closed } = current
  const node: PenNode | undefined = editing && sel !== null ? nodes[sel] : undefined
  const apply = (next: PenPath[]): void => useEditor.getState().updateElement(el.id, refitSubpaths(el, next))
  const replace = (next: PenNode[], nextClosed = closed): PenPath[] => subs.map((p, k) => (k === (subs[sub] ? sub : 0) ? { nodes: next, closed: nextClosed } : p))
  const smooth = !!node && !!(node.inH || node.outH)
  return (
    <div data-pen-panel>
      <button data-action="pen-edit" aria-pressed={editing} className={editing ? 'active' : ''} disabled={!!el.locked} onClick={() => usePenEdit.getState().set(editing ? null : el.id)}>
        {t(editing ? 'pen.edit.done' : 'pen.edit')}
      </button>
      {editing && (
        <>
          <small className="hint">{t('pen.edit.hint')}</small>
          <div className="seg" role="group" aria-label={t('pen.node')}>
            <button data-pen-node="corner" disabled={!node} aria-pressed={!!node && !smooth} className={node && !smooth ? 'active' : ''} onClick={() => sel !== null && smooth && apply(replace(toggleSmooth(nodes, closed, sel)))}>
              {t('pen.node.corner')}
            </button>
            <button data-pen-node="smooth" disabled={!node} aria-pressed={smooth} className={smooth ? 'active' : ''} onClick={() => sel !== null && !smooth && apply(replace(toggleSmooth(nodes, closed, sel)))}>
              {t('pen.node.smooth')}
            </button>
          </div>
          <button
            data-action="pen-delete-node"
            disabled={!node || nodes.length <= 2}
            onClick={() => {
              const next = sel !== null ? removeNode(nodes, sel) : null
              if (!next) return
              apply(replace(next))
              usePenEdit.getState().select(null)
            }}
          >
            {t('pen.node.delete')}
          </button>
          <label>
            <input type="checkbox" data-field="penClosed" checked={closed} onChange={(e) => apply(replace(nodes, e.target.checked))} />
            <span>{t('pen.closed')}</span>
          </label>
          {subs.length > 1 && (
            <button
              data-action="pen-delete-sub"
              title={t('pen.sub.delete.title')}
              disabled={!node}
              onClick={() => {
                apply(subs.filter((_, k) => k !== sub))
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
