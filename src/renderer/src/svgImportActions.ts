import { insertImage } from '@/clipboardActions'
import { convertSvg, svgSource } from '@/svgImport'
import { useEditor } from '@/store/editor'
import { useSvgDialog } from '@/store/svgDialog'

/**
 * Insère une image que l'on vient de choisir ou de déposer. Un SVG que l'on sait convertir ouvre la fenêtre « Importer un SVG » (tracés
 * modifiables ou image) ; tout autre fichier, ou un SVG illisible ou sans forme visible, est inséré comme image, comme avant. Rend le
 * nombre d'éléments insérés (0 si la personne annule).
 */
export async function insertImageOrSvg(src: string, name: string, center?: { x: number; y: number }): Promise<number> {
  const svg = svgSource(src)
  if (svg === null) {
    await insertImage(src, {}, center)
    return 1
  }
  const { doc } = useEditor.getState()
  const result = await convertSvg(svg, doc, { name: name.replace(/\.svg$/i, ''), center }).catch(() => null)
  if (!result || !result.ok) {
    await insertImage(src, {}, center)
    return 1
  }
  const choice = await useSvgDialog.getState().ask({ src, name, result })
  if (choice === 'cancel') return 0
  if (choice === 'image') await insertImage(src, {}, center)
  else useEditor.getState().insertChart(result.elements)
  return 1
}
