// NeuroRandki: redesign UI i logo „Love Testera” z EEG dla KN Neuron (aplikację napisał zespół programistów).
// Obrazki wrzuć do tego folderu pod nazwami z `file:` poniżej (cover.* to kafel w siatce, 2400 × 1350).
// Dopóki pliku nie ma, podczas pracy (npm run dev) w pop-upie widać przerywaną ramkę z jego nazwą; na stronie znika.
import type { ProjectMeta } from '../../../data/types'

export const project = {
  title: 'NeuroRandki',
  category: 'UI · Logo',
  year: 2026,
  client: 'KN Neuron',
  tags: ['UI', 'Logo'],
  coverEdge: '#ff47c7', // tło okładki
  summary:
    'A biometric love tester for events: two people put on EEG headsets, and an AI model compares their brainwaves. ' +
      'The developers asked me to get rid of its AI-slop look, so I redesigned the interface and designed a new logo.',
  facts: [
    ['Role', 'UI redesign & logo'],
    ['Team', 'Me + the KN Neuron dev team'],
    ['Tools', 'Figma'],
  ],
  sections: [
    {
      title: 'Context',
      lead: 'Are your brains on the same wavelength?',
      text: [
        'NeuroRandki is an ice-breaker for events and parties. Two players wear EEG headsets and go through the same short audio-visual tasks. Neuroguard, an AI model KN Neuron built for another project, turns each recording into a brain “fingerprint”, and the app shows how close the two are.',
        'The app already worked, but it looked like AI slop. I redesigned the love tester only: the friendship graph wasn’t built yet when I took this on.',
      ],
    },
    {
      // suwak „przed i po”: ten sam ekran przed i po redesignie, oba pliki w tym samym rozmiarze
      title: 'Before & after',
      lead: 'From AI slop to a face of its own.',
      compare: {
        before: { file: 'before.webp', caption: 'Before' },
        after: { file: 'after.webp', caption: 'After' },
      },
    },
    {
      title: 'Direction',
      lead: 'An old love tester, with a sci-fi twist.',
      text: [
        'The team wanted the feel of old arcade love testers. Because the app reads brainwaves, I added a futuristic, technical layer on top, kept retro enough to stay fun. The result landed somewhere in cute Y2K.',
        'The cat peeking over the screens is my own asset, borrowed from my Better Meow concept, which is Y2K too.',
      ],
      images: [
        { file: 'moodboard.png', caption: 'Moodboard' }, // opcjonalnie
        { file: 'registration.png', caption: 'Player registration' },
      ],
    },
    {
      // na stronie sekcja pokaże się sama, gdy wgrasz choć jeden z tych plików
      title: 'Logo & system',
      images: [
        // jedna plansza z czterema wersjami: kolor, mono, inverse, sam znak (szer. 2400 px)
        { file: 'logo-variants.png', caption: 'Logo: colour, mono, inverse and symbol' },
        // plansza stylu po angielsku na ciemnym albo neutralnym tle (na różu giną jasne kolory): kolory, typografia, przyciski, assety (szer. 2400 px)
        { file: 'style-guide.png', caption: 'Colours, type and components' },
      ],
    },
    {
      title: 'Two moods',
      lead: 'Cute, with a bit of bite.',
      text: [
        'The cute / dark switch was already in the first version. I leaned into it: the same screens as a sugary light theme and a dark one with pink and orange neon. Both push the look further, cute but never sweet enough to be bland.',
      ],
      // ten sam ekran wyników w obu trybach, w tym samym rozmiarze
      compare: {
        before: { file: 'results-light.webp', caption: 'Cute mode' },
        after: { file: 'results-dark.webp', caption: 'Dark mode' },
      },
    },
  ],
} satisfies ProjectMeta
