import { create } from 'zustand'
import type { SvgConversion } from '@/svgImport'

type Converted = Extract<SvgConversion, { ok: true }>

export type SvgChoice = 'paths' | 'image' | 'cancel'

interface SvgDialogState {
  /** le SVG en attente de choix (adresse de données, nom, résultat de la conversion) ; `null` : fenêtre fermée */
  pending: { src: string; name: string; result: Converted } | null
  /** appelée avec le choix de la personne */
  resolve: ((choice: SvgChoice) => void) | null
  ask: (pending: { src: string; name: string; result: Converted }) => Promise<SvgChoice>
  answer: (choice: SvgChoice) => void
}

/** Fenêtre « Importer un SVG » : tracés modifiables ou image. Un seul SVG à la fois ; les suivants attendent la réponse. */
export const useSvgDialog = create<SvgDialogState>((set, get) => ({
  pending: null,
  resolve: null,
  ask: (pending) =>
    new Promise<SvgChoice>((resolve) => {
      set({ pending, resolve })
    }),
  answer: (choice) => {
    const { resolve } = get()
    set({ pending: null, resolve: null })
    resolve?.(choice)
  }
}))
