import { nanoid } from 'nanoid'
import { useT } from '@/i18n'
import { canJoinElements, joinElements } from '@/penJoin'
import { selectPage, useEditor } from '@/store/editor'

/** « Joindre les tracés » : plusieurs tracés ouverts sélectionnés (crayon, plume, lignes) deviennent un seul, par leurs bouts les plus proches. */
export function JoinPanel(): React.JSX.Element | null {
  const t = useT()
  const page = useEditor(selectPage)
  const selectedIds = useEditor((s) => s.selectedIds)
  const paths = page.elements.filter((e) => selectedIds.includes(e.id))
  if (!canJoinElements(paths)) return null
  return (
    <button
      data-action="join-paths"
      title={t('pen.joinPaths.title')}
      onClick={() => {
        const joined = joinElements(paths, () => nanoid(8))
        if (joined && !useEditor.getState().replaceSelection(joined)) void window.trame.showInfo(t('pen.joinPaths'), t('bool.locked'))
      }}
    >
      {t('pen.joinPaths')}
    </button>
  )
}
