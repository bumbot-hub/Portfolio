// Szkic: na razie kolorowy kafel i pop-up z napisem „Case study coming soon”.
// Jak będziesz gotowy: wrzuć cover.* (kafel w siatce) i grafiki, popraw summary,
// dopisz facts / sections (przykład: ../hotb26/project.ts, opis pól: ../../README.md).
import type { ProjectMeta } from '../../../data/types'

export const project = {
  title: 'Neuron IDE',
  category: 'Interface',
  year: 2025,
  tags: ['Software development', 'UI', 'Logo'],
  summary: 'Logo, interface and development of Neuron IDE.', // TODO: 1–2 zdania: problem i rozwiązanie
} satisfies ProjectMeta
