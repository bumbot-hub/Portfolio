// Szkic: logofolio, trzy logo na jednej stronie, każde jako krótki case ze szkicami i procesem.
// Na razie kolorowy kafel i pop-up z napisem „Case study coming soon”.
// Jak będziesz gotowy: wpisz summary, wrzuć cover.* i grafiki, a potem odkomentuj i wypełnij sections.
// Najmocniejsze logo daj jako pierwsze.
import type { ProjectMeta } from '../../../data/types'

export const project = {
  title: 'Logofolio',
  category: 'Logo',
  year: 2025, // TODO
  tags: ['Logo'],
  summary: 'Selected logos, from first sketches to the final mark.', // TODO: dopisać, dla kogo były
  // Propozycja układu, jedna sekcja na logo (drugie i trzecie tak samo, z plikami logo-2-*, logo-3-*):
  // sections: [
  //   { title: 'Nazwa marki', lead: 'Dla kogo i co miało mówić?', text: ['Dlaczego wygrał ten kierunek.'], layout: 'bento',
  //     images: [{ file: 'logo-1-final.webp', size: 'big' }, { file: 'logo-1-sketch-1.webp' }, { file: 'logo-1-sketch-2.webp' },
  //              { file: 'logo-1-mono.webp' }, { file: 'logo-1-use.webp', size: 'wide' }] },
  // ],
} satisfies ProjectMeta
