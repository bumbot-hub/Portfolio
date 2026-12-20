// Heroes of the Brain 2026: skrócona wersja case study z hotb26_opis.txt (pełny tekst zostaje w tamtym pliku).
// Grafiki (.webp) i animacja plakatu pochodzą ze starej strony (branche old-version i feat/fullscreen-home).
// cover.webp to na razie kopia plakatu A3; podmień, jeśli kafel w siatce ma pokazywać coś innego.
// Zasada: grafika najpierw, tekst krótko, obrazek mniej więcej co ekran.
//
// Obrazki wrzuć do tego folderu pod nazwami z `file:` poniżej (cover.* to kafel w siatce).
// Dopóki pliku nie ma, podczas pracy (npm run dev) w pop-upie widać przerywaną ramkę z jego nazwą.
import type { ProjectMeta } from '../../../data/types'

export const project = {
  title: 'Heroes of the Brain 2026',
  category: 'Art direction',
  year: 2026,
  client: 'KN Neuron',
  tags: ['Art direction', 'Brand identity', 'Print'],
  order: 1, // projekt 01 stoi na środku siatki
  hero: { file: 'poster-screen.webp', caption: 'Key visual, screen version' },
  summary:
    'The third edition of a 24-hour brain–computer interface hackathon, and the first with a complete, documented identity. I led five designers through every piece, from social templates to stickers, badges and print.',
  facts: [
    ['Role', 'Art Director & Design Lead'],
    ['Team', '5 designers'],
    ['Timeline', 'Mar – Nov 2026'],
    ['Tools', 'Figma, Affinity'],
  ],
  sections: [
    {
      title: 'Context',
      lead: 'Every edition started almost from scratch.',
      text: [
        'The logo and colours carried over each year, but layouts, graphics and type were reinvented every time, because nobody had written the identity down. Last year’s prints also came out too dark to read. I knew where things broke, partly because I’d broken some of them myself 🤓.',
        'So I kept the logo, palette and display fonts, merged the strongest parts of 2024 and 2025, pushed the cyberpunk look further and documented it all in a brand book for the next team.',
      ],
      layout: 'bento',
      images: [
        { file: 'brandbook-colour.webp', caption: 'Brand book · colour' },
        { file: 'brandbook-type.webp', caption: 'Brand book · type' },
        { file: 'brandbook-icons.webp', caption: 'Brand book · icons' },
        { file: 'brandbook-assets.webp', caption: 'Brand book · assets' },
      ],
    },
    {
      title: 'Visual system',
      lead: 'The A3 poster, taken apart.',
      text: ['Every piece the team made was assembled from the same seven layers.'],
      // Plakat rozkłada się na warstwy przy przewijaniu. Warstwy bez `file` to na razie ramki z nazwą.
      // Pliki warstw: PNG/WebP z przezroczystym tłem, każdy na CAŁYM artboardzie plakatu (1423 × 2000 px),
      // np. { title: 'Background', note: '…', file: 'layer-1-background.webp' }.
      poster: {
        file: 'poster-a3.webp',
        layers: [
          { title: 'Background', note: 'Navy with a warped grid, new this year.' },
          { title: 'Line art', note: 'Wireframe objects, kept from the 2025 T-shirt.' },
          { title: 'Key visual', note: 'The brain in the core cyan, pink and purple.' },
          { title: 'GUI', note: 'Chamfered frames in lime, a deliberate break from the three hues.' },
          { title: 'Icons', note: 'Four new categories, drawn from scratch.' },
          { title: 'Type', note: 'Original display fonts, plus JetBrains Mono for the terminal feel.' },
          { title: 'Patrons', note: 'Every logo signed off before anything went to print.' },
        ],
      },
    },
    {
      // bento: kafelki układają się same; size: wide = 2 kolumny, tall = 2 rzędy, big = 2 × 2.
      // Żeby nie było dziur, suma pól (zwykły 1, wide/tall 2, big 4) powinna dzielić się przez 4 (na telefonie przez 2).
      title: 'Gallery',
      lead: 'From file to the real world.',
      layout: 'bento',
      images: [
        { file: 'poster-a3.webp', caption: 'Poster A3', size: 'tall' },
        { file: 'social-save-the-date.webp', caption: 'Save the date', size: 'big' },
        { file: 'rollup.webp', caption: 'Roll-up', size: 'tall' },
        { file: 'social-post-1.webp', caption: 'Social post' },
        { file: 'badge.webp', caption: 'ID badge', size: 'tall' },
        { file: 'social-story.webp', caption: 'Story', size: 'tall' },
        { file: 'social-post-2.webp', caption: 'Social post' },
        { file: 'sticker-1.webp', caption: 'Sticker 1/4', size: 'wide', fit: 'contain' },
        { file: 'sticker-2.webp', caption: 'Sticker 2/4', fit: 'contain' },
        { file: 'sticker-3.webp', caption: 'Sticker 3/4', fit: 'contain' },
        { file: 'sticker-4.webp', caption: 'Sticker 4/4', size: 'wide', fit: 'contain' },
      ],
    },
    {
      title: 'Challenges & results',
      list: [
        'One brand, five designers — A shared Figma toolkit with assets and example graphics kept dozens of formats looking like they came from one hand.',
        'Screen to paper — Every colour got a CMYK version tuned for ink and DTF on black cotton. Prints were readable this time; only one sticker drifted slightly in colour.',
        'Worth keeping — The stickers had to be good enough to stick on a laptop. People actually did.',
        'Five patrons — Each one had to approve every piece with their logo. Everything still went to print on schedule.',
      ],
    },
    {
      title: 'My role',
      list: [
        'Direction — The look, palette and templates in one shared Figma project.',
        'Briefs — A brief for every piece in ClickUp and specific feedback on every draft.',
        'Approvals — Sign-off rounds with ministries, the university and the city.',
        'Production — Every file checked before print: vectors, CMYK, bleed and cut lines.',
      ],
    },
    {
      title: 'On site',
      lead: 'How did it look in the room?',
      layout: 'bento',
      images: [
        // 4 kolumny: big = 4 pola, tall i wide = po 2 → razem 12 pól = 3 pełne rzędy, bez dziur
        { file: 'onsite-rollup.jpg', caption: 'Roll-up at the venue', size: 'big' },
        { file: 'onsite-crew.jpg', caption: 'Crew in event T-shirts', size: 'tall' },
        { file: 'onsite-badges.jpg', caption: 'ID badges', size: 'tall' },
        { file: 'onsite-stickers.jpg', caption: 'Stickers on laptops', size: 'wide' },
        { file: 'onsite-presentation.jpg', caption: 'Opening presentation', size: 'wide' },
      ],
    },
    {
      title: 'Next time',
      list: [
        'Write team rules down early: one Figma file, file naming, where tasks live.',
        'List every graphic up front, so the scope is clear from day one.',
        'Ask every sponsor for a dark-background logo from the start.',
      ],
    },
  ],
} satisfies ProjectMeta
