// Szkic: na razie kolorowy kafel i pop-up z napisem „Case study coming soon”.
// Jak będziesz gotowy: wrzuć cover.* (kafel w siatce) i grafiki, popraw summary,
// dopisz facts / sections (przykład: ../hotb26/project.ts, opis pól: ../../README.md).
import type { ProjectMeta } from '../../../data/types'

export const project = {
  title: 'Better Meow',
  category: 'Brand identity',
  year: 2025,
  tags: ['Logo', 'UI', 'Brand identity'],
  summary: 'Logo, interface and brand identity for Better Meow.', // TODO: 1–2 zdania: problem i rozwiązanie
  facts: [['Timeline', '2024 – 2025']],
} satisfies ProjectMeta
