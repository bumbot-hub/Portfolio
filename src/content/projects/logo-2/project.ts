// Szkic: logo z własnym case study. Na razie kolorowy kafel i pop-up z napisem „Case study coming soon”.
// Jak będziesz gotowy: zmień nazwę folderu na nazwę marki (z niej robi się link, np. …/#nazwa-marki),
// wpisz tytuł, rok i summary, wrzuć cover.* i grafiki, a potem odkomentuj i wypełnij sections.
import type { ProjectMeta } from '../../../data/types'

export const project = {
  title: 'Logo 02', // TODO: nazwa marki
  category: 'Logo',
  year: 2025, // TODO
  tags: ['Logo'],
  summary: 'Logo design.', // TODO: 1–2 zdania: dla kogo, jaki był problem i jaki pomysł stoi za znakiem
  // Propozycja układu (krótko, grafika najpierw):
  // sections: [
  //   { title: 'Brief', lead: 'Czego potrzebowała marka?', text: ['…'] },
  //   { title: 'Process', text: ['Szkice i odrzucone kierunki.'], layout: 'bento',
  //     images: [{ file: 'sketch-1.webp', size: 'wide' }, { file: 'sketch-2.webp' }, { file: 'sketch-3.webp' }] },
  //   { title: 'Construction', text: ['Siatka, proporcje, krój.'], images: [{ file: 'grid.webp' }] },
  //   { title: 'In use', layout: 'bento',
  //     images: [{ file: 'mockup-1.webp', size: 'big' }, { file: 'mockup-2.webp', size: 'tall' }, { file: 'mockup-3.webp', size: 'tall' }] },
  // ],
} satisfies ProjectMeta
