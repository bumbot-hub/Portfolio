// Better Meow: projekt koncepcyjny z wygenerowanego briefu. Case study idzie: brief → moja interpretacja → marka → sklep → nośniki.
// Tekst opisuje wersję PO poprawkach (dropy, materiały, minimalizm z pazurem). Jak coś zrobisz inaczej w Figmie, popraw tu.
//
// Obrazki wrzuć do tego folderu pod nazwami z `file:` poniżej (cover.* to kafel w siatce, 2400 × 1350).
// Dopóki pliku nie ma, podczas pracy (npm run dev) w pop-upie widać przerywaną ramkę z jego nazwą; na stronie znika.
import type { ProjectMeta } from '../../../data/types'

export const project = {
  title: 'Better Meow',
  category: 'Brand identity',
  year: 2025,
  client: 'Concept project', // nie było prawdziwego klienta: tak to podpisujemy w pasku pop-upu
  tags: ['Brand identity', 'Logo', 'UI'],
  summary:
    'A concept for an online streetwear shop for Gen Z. I turned a vague “sustainable” brief into one clear idea: small, numbered drops made only from organic and recycled materials.',
  facts: [
    ['Scope', 'Logo, identity, e-commerce UI'],
    ['Timeline', '2024 – 2025'],
    // TODO: ['Role', '…'] i ['Tools', '…'], jeśli chcesz je pokazać (np. 'Solo project', 'Figma')
  ],
  sections: [
    {
      title: 'Brief',
      lead: 'Trendy, sustainable, for Gen Z.',
      text: [
        'The brief, from a brief generator, described an online clothing shop for young people: trendy and fashion-forward, with a strong commitment to the environment and a mostly white palette.',
      ],
    },
    {
      title: 'My take',
      lead: 'Make “sustainable” concrete.',
      text: [
        '“Sustainable” and “eco-friendly” mean very little on their own. So Better Meow releases clothes in small, numbered drops, made only from organic and recycled materials. No overproduction, so no −70% sales.',
        'Every piece carries its drop and number on a kraft hang tag, and every product page says what it’s made of.',
      ],
    },
    {
      title: 'Identity',
      lead: 'A cat with attitude.',
      text: [
        'A streetwise cat in a beanie and sunglasses carries the brand, from the shop’s icon to the hang tags. The wordmark is set in Tomorrow Black, and the drop numbers use the same heavy type.',
        'The base is white and black, as the brief asked. Lime is the one loud colour, with purple only in the patterns.',
      ],
      images: [
        { file: 'logo.png', caption: 'Logo' },
        { file: 'symbol.png', caption: 'Symbol' },
        { file: 'brand-board.png', caption: 'Colours, type and patterns' },
      ],
    },
    {
      title: 'The shop',
      lead: 'Quiet layout, one loud thing per screen.',
      text: [
        'A calm, mostly white layout with black-and-white photos, so the products and the drop stay in focus. Each screen gets one loud move: giant type, a lime block or the wireframe mesh from the T-shirts.',
      ],
      list: [
        'Drop counter — Every product shows how many pieces are left, e.g. 87 / 200.',
        'Made of — Material badges on every card, and the full story on the product page.',
        'Next drop — A countdown on the home page instead of a sale banner.',
      ],
      images: [
        { file: 'home.png', caption: 'Home' },
        { file: 'product.png', caption: 'Product page' },
        { file: 'shop.png', caption: 'Shop' },
        { file: 'mobile.png', caption: 'Mobile' },
      ],
    },
    {
      // bento: big = 2 × 2, wide = 2 kolumny, tall = 2 rzędy, zwykły = 1. Suma pól: 4 + 4 + 2 + 2 + 2 + 1 + 1 = 16 (bez dziur)
      title: 'Out in the world',
      lead: 'From the billboard to the parcel.',
      layout: 'bento',
      images: [
        { file: 'billboard.jpg', caption: 'Summer Drop billboard', size: 'big' },
        { file: 'unboxing.jpg', caption: 'Unboxing: mailer, tag, tote', size: 'big' },
        { file: 'tote.jpg', caption: 'Tote bag', size: 'tall' },
        { file: 'tee.jpg', caption: 'T-shirt', size: 'tall' },
        { file: 'phone.jpg', caption: 'Shop on mobile', size: 'wide' },
        { file: 'hang-tag.jpg', caption: 'Hang tag, Drop 04 · No. 087/200' },
        { file: 'sticker.jpg', caption: 'Sticker' },
      ],
    },
  ],
} satisfies ProjectMeta
