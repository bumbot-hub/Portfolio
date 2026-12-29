// Neuron IDE: blokowe środowisko do eksperymentów EEG (KN Neuron). Projekt w toku: UI jeszcze się zmieni.
// Gdy skończysz nową wersję UI, podmień obrazki i popraw sekcję „Interface”.
// Obrazki wrzuć do tego folderu pod nazwami z `file:` poniżej (cover.* to kafel w siatce, 2400 × 1350).
// Dopóki pliku nie ma, podczas pracy (npm run dev) w pop-upie widać przerywaną ramkę z jego nazwą; na stronie znika.
import type { ProjectMeta } from '../../../data/types'

export const project = {
  title: 'Neuron IDE',
  category: 'Interface',
  year: 2026,
  client: 'KN Neuron',
  tags: ['UI', 'Front-end', 'Logo'],
  summary:
    'A block-based tool for building EEG experiments, made for neuroscientists who know the brain better than they know code. I lead the front-end and design the interface and the logo.',
  facts: [
    ['Role', 'Design engineer: front-end lead, UI, logo'],
    ['Team', 'KN Neuron, several sections'],
    ['Status', 'Work in progress'],
  ],
  sections: [
    {
      title: 'Context',
      lead: 'Almost the same code, over and over.',
      text: [
        'In the scientific club, every new EEG experiment meant writing nearly the same code again. Neuron IDE turns the steps of an experiment into blocks you snap together, so researchers can focus on the science instead of the syntax.',
        'It starts as a tool for KN Neuron, and the goal is to share it with the wider neuroscience community.',
      ],
    },
    {
      title: 'My role',
      list: [
        'Front-end — I lead the front-end section and build the interface.',
        'Design — I also design the UI and the logo, so the design and the code come from one person.',
      ],
    },
    {
      title: 'Logo',
      lead: 'A neuron that plugs in.',
      text: [
        'The end of the neuron slots into the letter I, the same way blocks connect in the editor.',
      ],
      images: [{ file: 'logo-board.png', alt: 'Neuron IDE logo, dark version, symbol, colour, font and clear space' }],
    },
    {
      title: 'Interface',
      lead: 'Built fast, now getting its own face.',
      text: [
        'The first version of the UI was built quickly to get the tool working. Now I’m giving it a character of its own, so it stops looking like every other AI-slop dashboard.',
      ],
      images: [
        { file: 'editor.png', caption: 'Block editor' },
        { file: 'blocks.png', caption: 'Experiment blocks' },
      ],
    },
  ],
} satisfies ProjectMeta
