import { useEffect } from 'react'
import { useSvgDialog } from '@/store/svgDialog'
import { useT } from '@/i18n'

/** Fenêtre « Importer un SVG » : le dessin devient des tracés que l'on retouche point par point, ou une image que l'on redimensionne seulement. */
export function SvgImportDialog(): React.JSX.Element | null {
  const t = useT()
  const pending = useSvgDialog((s) => s.pending)

  useEffect(() => {
    if (!pending) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') useSvgDialog.getState().answer('cancel')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pending])

  if (!pending) return null
  const { result, src, name } = pending
  const { stats } = result
  const notes: string[] = []
  if (stats.texts) notes.push(t('svg.note.texts', { count: stats.texts }))
  if (stats.images) notes.push(t('svg.note.images', { count: stats.images }))
  if (stats.masks) notes.push(t('svg.note.masks', { count: stats.masks }))
  if (stats.effects) notes.push(t('svg.note.effects', { count: stats.effects }))
  if (stats.gradients) notes.push(t('svg.note.gradients', { count: stats.gradients }))
  const answer = useSvgDialog.getState().answer

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={t('svg.title')} data-svg-dialog>
      <div className="modal">
        <h3>{t('svg.title')}</h3>
        <div className="svg-preview">
          <img src={src} alt={name} />
        </div>
        <p data-svg-shapes={stats.shapes}>{t('svg.summary', { count: stats.shapes })}</p>
        <p className="hint">{t('svg.hint')}</p>
        {notes.length > 0 && (
          <div className="warn" role="status" data-svg-notes>
            <strong>{t('svg.notes')}</strong>
            <ul>
              {notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="row end">
          <button data-action="svg-cancel" onClick={() => answer('cancel')}>{t('common.cancel')}</button>
          <button data-action="svg-image" title={t('svg.image.title')} onClick={() => answer('image')}>{t('svg.image')}</button>
          <button className="primary" data-action="svg-paths" title={t('svg.paths.title')} onClick={() => answer('paths')} autoFocus>{t('svg.paths')}</button>
        </div>
      </div>
    </div>
  )
}
