// Heroes of the Brain 2026: skrócona wersja case study z hotb26_opis.txt (pełny tekst zostaje w tamtym pliku).
// Grafiki (.webp) i animacja plakatu pochodzą ze starej strony (branche old-version i feat/fullscreen-home).
// cover.webp to key visual 16:9 (mockup plakatu w gablocie): ta sama grafika jest kaflem w siatce i banerem pop-upu.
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
  summary:
    'The third edition of a 24-hour brain–computer interface hackathon, and the first with a complete, documented identity. I led five designers through every piece, from social templates to stickers, badges and print.',
  facts: [
    ['Role', 'Art Director & Design Lead'],
    ['Team', '5 designers'],
    ['Timeline', 'Mar – Dec 2026'],
    ['Tools', 'Figma, Affinity'],
  ],
  sections: [
    {
      title: 'Context',
      lead: 'Every edition started almost from scratch.',
      text: [
        'Nobody had written the identity down, so every year the layouts, graphics and type were reinvented, and last year’s prints came out too dark to read. I knew where things broke, partly because I’d broken some of them myself.',
        'I kept the logo, palette and display fonts, merged the best of 2024 and 2025, and documented it all in a brand book for the next team.',
      ],
    },
    {
      // same imiona, bez linków
      title: 'Credits',
      people: [
        ['Kamil', 'Art Director & Design Lead'],
        ['Basia', 'Graphic Designer'],
        ['Filip', 'Graphic Designer'],
        ['Iza', 'Graphic Designer'],
        ['Marzena', 'Graphic Designer'],
        ['Patrycja', 'Graphic Designer'],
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
          { title: 'Background' },
          { title: 'Line art' },
          { title: 'Key visual' },
          { title: 'GUI' },
          { title: 'Icons' },
          { title: 'Type' },
          { title: 'Patrons' },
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
        // bez plakatu: on jest już w banerze i w sekcji wyżej. 4 + 2 + 2 + 2 + 6 × 1 = 16 pól = dwa pełne bloki
        { file: 'social-save-the-date.webp', caption: 'Save the date', size: 'big' },
        { file: 'mockup-rollup.webp', caption: 'Roll-up · Basia', size: 'tall' },
        { file: 'mockup-badge.webp', caption: 'ID badge · Marzena', size: 'tall' },
        { file: 'social-story.webp', caption: 'Story', size: 'tall' },
        { file: 'social-post-1.webp', caption: 'Social post' },
        { file: 'social-post-2.webp', caption: 'Social post' },
        { file: 'sticker-1.webp', caption: 'Sticker · Filip', fit: 'contain' },
        { file: 'sticker-2.webp', caption: 'Sticker · Patrycja', fit: 'contain' },
        { file: 'sticker-3.webp', caption: 'Sticker · Patrycja', fit: 'contain' },
        { file: 'sticker-4.webp', caption: 'Sticker · Marzena', fit: 'contain' },
      ],
    },
    {
      title: 'Challenges & results',
      numbers: [
        ['70', 'pieces across 9 types of material'],
        ['5', 'designers, one shared Figma toolkit'],
        ['5', 'patrons, 2–5 approval rounds each, everything printed on schedule'],
        ['1', 'sticker drifted slightly in colour. Everything else printed readable, thanks to a separate CMYK palette.'],
      ],
    },
    {
      title: 'On site',
      lead: 'How did it look in the room?',
      text: ['Photos: Hanna Slobodzian'],
      layout: 'bento',
      images: [
        // 4 kolumny: big = 4 pola, wide = 2, zwykły = 1 → razem 12 pól = 3 pełne rzędy, bez dziur
        { file: 'onsite-crew.webp', caption: 'The crew on stage', size: 'big' },
        { file: 'onsite-opening.webp', caption: 'Event opening', size: 'wide', focus: 'top' },
        { file: 'onsite-registration.webp', caption: 'Registration desk', size: 'wide' },
        { file: 'onsite-badges.webp', caption: 'ID badges', size: 'wide' },
        { file: 'onsite-tshirt.jpg', caption: 'T-shirt' },
        { file: 'onsite-stickers.jpg', caption: 'Stickers' },
      ],
    },
    {
      title: 'Next time',
      text: ['I’d write down the team rules and list every graphic before the first brief.'],
    },
  ],
} satisfies ProjectMeta
