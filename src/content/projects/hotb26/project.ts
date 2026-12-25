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
  // same imiona, bez linków; Kamila tu nie ma, bo jego rola jest wyżej w `facts`
  credits: [
    ['Basia', 'Graphic Designer'],
    ['Filip', 'Graphic Designer'],
    ['Iza', 'Graphic Designer'],
    ['Marzena', 'Graphic Designer'],
    ['Patrycja', 'Graphic Designer'],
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
      title: 'Visual system',
      lead: 'The A3 poster, taken apart.',
      text: ['Every piece follows the same identity rules. The poster uses all of them at once, so here it is, taken apart.'],
      // focusFile = oryginalna plansza (tło + warstwa), widać ją, gdy warstwa jest aktywna.
      // file = ta sama warstwa bez tła; z nich składa się cały plakat.
      poster: {
        file: 'poster-a3.webp',
        layers: [
          {
            title: 'Background',
            note: 'The base is dark purple with a warped grid, in several purple, pink and white variants. On the poster I cut the grid out behind the sponsor logos to give them clear space.',
            file: 'Layer_1.png',
          },
          {
            title: 'Key visual',
            note: 'This year’s eye-catcher is a pink brain in negative, created by Basia. It wasn’t there from the start, so it only appears in print, not on the banner or the first posts. The wordmark works as a key visual too. The logo comes from previous editions.',
            images: [{ file: 'logo_board.png', caption: 'Logo and wordmark' }],
            file: 'layer-2-key-visual.webp',
            focusFile: 'Layer_3.png',
          },
          {
            title: 'Typography & color',
            note: 'Good Times is for hero headlines, Michroma for other headlines, JetBrains Mono for details. Last year’s colors stayed, but now each has a job: pink and purple for backgrounds, cyan for GUI, new neon lime for accents. A CMYK set keeps prints from coming out too dark.',
            images: [{ file: 'color_palette.png', caption: 'Color palette' }],
            file: 'layer-3-typography.webp',
            focusFile: 'Layer_2.png',
          },
          {
            title: 'GUI elements',
            note: 'They appeared in some of last year’s graphics but were never defined. I turned them into a set: grid lines, cut-corner frames, crosshairs and small terminal-style labels that add depth.',
            images: [{ file: 'assets.png', caption: 'Grids and GUI elements' }],
            file: 'layer-4-gui.webp',
            focusFile: 'Layer_4.png',
          },
          {
            title: 'Category icons',
            note: 'We started with five categories and ended up with four, some with long, difficult names. I gave each one an icon that explains it at a glance and keeps the tech style.',
            images: [{ file: 'icons.png', caption: 'Category icons' }],
            file: 'layer-5-icons.webp',
            focusFile: 'Layer_5.png',
          },
          {
            title: 'Logos',
            note: 'The whole system is dark, so I used white or monochrome logos wherever I could. As you can see, we didn’t always get them from sponsors.',
            file: 'layer-6-logos.webp',
            focusFile: 'Layer_6.png',
          },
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
        // rząd 1–2: roll-up, koszulka 2 × 2, identyfikatory; rząd 3–4: posty 2 × 2, naklejki, story. Razem 16 pól.
        { file: 'mockup-rollup.webp', caption: 'Roll-up · Basia', size: 'tall' },
        { file: 'mockup-tshirt.webp', caption: 'T-shirt', size: 'big' },
        { file: 'mockup-badge.webp', caption: 'ID badge · Marzena', size: 'tall' },
        {
          size: 'big',
          cycle: [
            { file: 'social-save-the-date.webp', caption: 'Save the date' },
            { file: 'social-2-months.webp', caption: 'Social post' },
          ],
        },
        {
          caption: 'Stickers',
          size: 'tall',
          stack: [
            { file: 'sticker-1.webp', caption: 'Sticker · Filip' },
            { file: 'sticker-2.webp', caption: 'Sticker · Patrycja' },
            { file: 'sticker-3.webp', caption: 'Sticker · Patrycja' },
            { file: 'sticker-4.webp', caption: 'Sticker · Marzena' },
          ],
        },
        { file: 'mockup-story.webp', caption: 'Story', size: 'tall', fit: 'bare' },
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
      text: ['Photos: Hanna Słobodzian and me'],
      layout: 'bento',
      images: [
        // 4 kolumny: big = 4 pola, tall i wide = 2 → razem 16 pól = 4 pełne rzędy, bez dziur
        { file: 'onsite-stage.webp', alt: 'Roll-up and opening slide', size: 'big' },
        { file: 'onsite-crew.webp', alt: 'The crew on stage', size: 'big' },
        { file: 'onsite-stickers.webp', alt: 'Stickers, fresh from print', size: 'tall' },
        { file: 'onsite-volunteers.webp', alt: 'Volunteer badges', size: 'tall' },
        { file: 'onsite-badges.webp', alt: 'Badges with the schedule', size: 'wide' },
        { file: 'onsite-registration.webp', alt: 'Registration desk', size: 'wide' },
      ],
    },
    {
      title: 'Next time',
      lead: 'Three things I’d do before the first brief.',
      list: [
        'Set the rules on day one — One Figma file, clear file names and one place for tasks, written down before anyone starts.',
        'List every graphic up front — We ended up with 70 pieces. The scope should be clear before the design work begins.',
        'Ask for dark-background logos early — Late sponsor logos kept eating into design time.',
      ],
    },
  ],
} satisfies ProjectMeta
