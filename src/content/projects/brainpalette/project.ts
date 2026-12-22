// Brain Palette: redesign UI aplikacji badawczej z EEG (ta sama historia co NeuroRandki: zdejmujemy AI-slop).
// Faza konceptu: dwa kierunki ekranu głównego czekają na decyzję zespołu.
// Obrazki wrzuć do tego folderu pod nazwami z `file:` poniżej (cover.* to kafel w siatce, 2400 × 1350).
// Dopóki pliku nie ma, podczas pracy (npm run dev) w pop-upie widać przerywaną ramkę z jego nazwą; na stronie znika.
import type { ProjectMeta } from '../../../data/types'

export const project = {
  title: 'Brain Palette',
  category: 'Interface',
  year: 2026,
  client: 'KN Neuron',
  tags: ['UI'],
  summary:
    'A desktop app for EEG research: it shows colours and records how the brain reacts to them. ' +
    'Its interface was AI slop that could even skew the results, so I’m redesigning it into a quiet, neutral tool.',
  facts: [
    ['Role', 'UI redesign'],
    ['Team', 'Me + the Brain Palette team at KN Neuron'],
    ['Tools', 'Figma'],
    ['Status', 'Concept, in progress'],
  ],
  sections: [
    {
      title: 'Context',
      lead: 'Show a colour, read the brain.',
      text: [
        'Brain Palette runs colour experiments: it displays colours to a participant and records their brain’s reaction through EEG in real time.',
      ],
      list: [
        'Biased buttons — The menu was full of coloured buttons, in an app whose whole point is measuring reactions to colour.',
        'Baked-in buttons — The buttons were part of one big picture: they didn’t scale and had no hover or pressed states.',
        'AI artwork — The whole screen was one generated image, with typos and a watermark still on it.',
      ],
    },
    {
      // suwak „przed i po”: stary ekran główny vs nowy, oba pliki w tym samym rozmiarze
      title: 'Before & after',
      lead: 'From AI slop to a lab tool.',
      compare: {
        before: { file: 'before.png', caption: 'Before' },
        after: { file: 'after.png', caption: 'After' },
      },
    },
    {
      title: 'Direction',
      lead: 'Teenage Engineering, with a painter’s palette.',
      text: [
        'I took the calm, technical minimalism of Teenage Engineering and kept one idea from the old app: the painter’s palette.',
        'The old version gave almost every button its own bright colour. That feels natural for an app about colour, but here colour is the stimulus: a red button seen just before a red test screen could already change the reaction. So I took colour out of the interface completely. It is built from warm greys, and the only colours a participant should notice are the ones being tested. Colour comes back only where it carries information, like the EEG status.',
        'Type is Space Grotesk, with Space Mono for labels, and the icons come from Phosphor.',
      ],
      images: [
        // plansza stylu po angielsku: paleta, typografia, ikony (szer. 2400 px)
        { file: 'style-guide.png', caption: 'Colours, type and icons' },
      ],
    },
    {
      // gdy zespół wybierze kierunek: zmień tekst na „wybraliśmy…” albo pokaż tylko finalny ekran
      title: 'Two directions',
      lead: 'Now with the team.',
      text: [
        'I’ve taken the home screen two ways: one keeps the palette as its shape, the other is a calm grid of tiles in the Teenage Engineering spirit. Both are with the team now, and the next step depends on their feedback.',
      ],
      images: [
        { file: 'home-palette.png', caption: 'Direction A: the palette' },
        { file: 'home-grid.png', caption: 'Direction B: the grid' },
      ],
    },
  ],
} satisfies ProjectMeta
