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
        'In the scientific club, every new EEG experiment meant writing nearly the same code again. Neuron IDE turns the steps of an experiment into blocks you snap together, so researchers can focus on the science instead of the syntax. The idea was mine, and I’ve been designing it from the start.',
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
        'I started from drawings of neurons and tried different shapes and endings for the branches. Then I looked for a way to connect the cell with the name.',
        'In the final logo the end of the neuron slots into the letter I, the same way blocks connect in the editor.',
      ],
      images: [
        { file: 'logo-board.webp', alt: 'Neuron IDE logo on dark and light backgrounds, the symbol, primary colour #7662E9 and the Outfit typeface' },
        { file: 'logo-concept.webp', alt: 'From reference drawings of neurons, through sketches of the shape and the connection, to the final logo' },
        { file: 'logo-rules.png', alt: 'Logo construction and clear space, based on the width of the letter I' },
      ],
    },
    {
      title: 'Design system',
      lead: 'Every colour and typeface has a job.',
      text: [
        'Outfit is for headings, Atkinson Hyperlegible Next for the interface, and JetBrains Mono for numbers and code.',
        'Blocks are coloured by what they do: control flow, stimulus, participant response, or input and output. Purple marks buttons, connections and whatever is selected.',
      ],
      images: [
        { file: 'colors.webp', alt: 'Colour palette: backgrounds, borders, text, accent, error, warning, success and four block categories' },
        { file: 'typography.webp', alt: 'Type scale from headings to code, and the three typefaces: Outfit, Atkinson Hyperlegible Next and JetBrains Mono' },
      ],
    },
    {
      title: 'Interface',
      lead: 'Growing with the tool.',
      text: [
        'I’ve designed the interface from the first idea. As the tool grew, I gave it a full identity: its own logo, colours, type and a block system where every category is easy to recognise.',
      ],
      images: [
        { file: 'editor.png', caption: 'Block editor' },
        { file: 'blocks.png', caption: 'Experiment blocks' },
      ],
    },
  ],
} satisfies ProjectMeta
