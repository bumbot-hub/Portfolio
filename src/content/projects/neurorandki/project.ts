// Neuro randki: redesign UI i logo „Love Testera” z EEG dla KN Neuron (aplikację napisał zespół programistów).
// Obrazki wrzuć do tego folderu pod nazwami z `file:` poniżej (cover.* to kafel w siatce, 2400 × 1350).
// Dopóki pliku nie ma, podczas pracy (npm run dev) w pop-upie widać przerywaną ramkę z jego nazwą; na stronie znika.
import type { ProjectMeta } from '../../../data/types'

export const project = {
  title: 'Neuro randki',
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
    ['Development', 'KN Neuron, Neuro randki dev team'],
    ['Tools', 'Figma'],
  ],
  links: [['GitHub', 'Repository', 'https://github.com/KN-Neuron/neuro-randki']],
  sections: [
    {
      title: 'Context',
      lead: 'Are your brains on the same wavelength?',
      text: [
        'Neuro randki is an ice-breaker for events and parties. Two players wear EEG headsets and go through the same short audio-visual tasks. Neuroguard, an AI model KN Neuron built for another project, turns each recording into a brain “fingerprint”, and the app shows how close the two are.',
        'The app already worked, but it looked like AI slop. I redesigned the love tester only: the friendship graph wasn’t built yet when I took this on.',
      ],
    },
    {
      // stary ekran z uwagami składa się w serce z logo, a z niego wyskakuje nowy (src/ui/morph.ts)
      title: 'Before & after',
      lead: 'From AI slop to a face of its own.',
      morph: {
        before: { file: 'before.webp', caption: 'Before' },
        after: { file: 'after.webp', caption: 'After' },
        shape: 'heart.svg', // serce z sekcji „Icon” na planszy z logo
        color: '#ff47c8',
        problems: [
          'No identity — The name is one line of small text, easy to miss.',
          'Stock emoji — The same hearts everyone has on their phone.',
          'No story — Clean but dull. Nothing says it’s a game, let alone a retro love tester.',
        ],
        // gdzie to widać na before.webp (w % obrazka)
        spots: [
          [44.6, 11.6, 10.8, 5.6],
          [36.2, 28.8, 27.7, 7.4],
          [22.1, 7.3, 55.9, 85.4], // cały ekran
        ],
        solutions: [
          'Own logo — A heart you’ll recognise.',
          'Custom icons — One style, plus a cat.',
          'Arcade feel — Loud colours and one big heart to press.',
        ],
      },
    },
    {
      title: 'Logo & system',
      lead: 'An old love tester, with a sci-fi twist.',
      text: [
        'The team wanted the feel of old arcade love testers. Because the app reads brainwaves, I added a futuristic, technical layer on top, kept retro enough to stay fun. The result landed somewhere in cute Y2K.',
        'The logo is a sticker-like heart with two stars and the name running across it. Without the name, the same heart becomes the icon and the start button.',
        'Planet Kosmos is saved for the big moments, like the score. Oxanium handles headings and buttons, and Share Tech Mono gives the smaller text its lab-equipment feel. The cat peeking over the screens is borrowed from my Better Meow concept, which is Y2K too.',
      ],
      layout: 'pair',
      images: [
        { file: 'logo-board.png', alt: 'Logo: colour versions, clear space, icon and minimum size' },
        { file: 'style-guide.png', alt: 'Colours, type, assets and buttons' },
      ],
    },
    {
      title: 'The flow',
      lead: 'Headsets on, eyes on the screen.',
      text: ['Between sign-up and the score, there’s only one thing to press: a big heart. Then the countdown starts.'],
      device: {
        frame: 'macbook.webp',
        video: 'flow.mp4',
        poster: 'flow.webp',
        screen: [9.9, 11, 80.2, 78.25], // odrobinę większy niż otwór w ramce, żeby nic nie prześwitywało
        alt: 'The whole test on a laptop, from sign-up through the countdown to the score',
      },
      images: [
        { file: 'screen-home.webp', alt: 'Sign-up' },
        { file: 'screen-home-dark.webp', alt: 'Sign-up in dark mode' },
        { file: 'screen-ready.webp', alt: 'Get ready' },
        { file: 'results-light.webp', alt: 'The score' },
      ],
    },
    {
      title: 'Two moods',
      lead: 'Cute, with a bit of bite.',
      text: [
        'The cute / dark switch was already in the first version, so I pushed both sides further. Light is pure sugar, dark runs on pink and orange neon.',
      ],
      // ten sam ekran wyników w obu trybach, w tym samym rozmiarze
      compare: {
        before: { file: 'results-light.webp', caption: 'Cute mode' },
        after: { file: 'results-dark.webp', caption: 'Dark mode' },
      },
    },
    {
      title: 'Next time',
      lead: 'More of the logo in the interface.',
      list: [
        'Carry the shapes further — The logo ended up with more personality than the screens. I’d use its outline and stars across the whole UI.',
        'Make the score huge — It’s the moment everyone waits for, so it should fill the screen.',
        'Check contrast earlier — Small pink and orange text on white is harder to read than it should be.',
      ],
    },
  ],
} satisfies ProjectMeta
