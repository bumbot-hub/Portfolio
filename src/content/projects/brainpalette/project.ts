// Szkic: na razie kolorowy kafel i pop-up z napisem „Case study coming soon”.
// Jak będziesz gotowy: wrzuć cover.* (kafel w siatce) i grafiki, popraw summary,
// dopisz facts / sections (przykład: ../hotb26/project.ts, opis pól: ../../README.md).
import type { ProjectMeta } from '../../../data/types'

export const project = {
  title: 'BrainPalette', // sprawdź pisownię nazwy
  category: 'Interface',
  year: 2025,
  tags: ['UI'],
  summary: 'Interface design for BrainPalette.', // TODO: 1–2 zdania: problem i rozwiązanie
} satisfies ProjectMeta
