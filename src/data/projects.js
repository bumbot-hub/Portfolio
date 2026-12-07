// Projekty na stronie głównej (kafle) i dane dla podstron.
//
// tile:  'big' (2×2) | 'wide' (2×1) | 'small' (1×1) — rozmiar kafla w siatce
// tone:  kolor kafla z palety — 'forest' | 'olive' | 'green' | 'ink' | 'lime' | 'mint' | 'paper'
// media: zapętlone wideo/GIF na kaflu, ścieżka względem public/ (np. 'media/hotb.mp4' albo 'media/hotb.gif').
//        Najlepiej MP4/WebM — waży kilka razy mniej niż GIF. null = animowany placeholder.
// Pozostałe pola (heading, description, tags, image, imageLabel) czyta podstrona projektu.

export const projects = [
    {
        slug: 'hotb-26',
        heading: 'Heroes of the Brain 2026',
        tileTitle: 'Heroes of\nthe Brain',
        description: 'Third edition, first complete system. I art-directed a five-person team through everything a 24-hour brain–computer interface hackathon needs: from social templates to stickers, ID badges, roll-up and presentations.',
        tags: ['ART DIRECTION', 'BRAND IDENTITY', 'PRINT'],
        tile: 'big',
        tone: 'forest',
        media: null,
        image: null,
        imageLabel: 'keyVisual'
    },
    {
        slug: 'neuron-ide',
        heading: 'Neuron IDE',
        description: 'A node-based visual pipeline editor for EEG and BCI signal processing, made with the KN Neuron student research group.',
        tags: ['UI/UX', 'PRODUCT'],
        tile: 'big',
        tone: 'olive',
        media: null,
        image: null,
        imageLabel: 'UI screens'
    },
    {
        slug: 'better-meow',
        heading: 'Better Meow',
        tileTitle: 'Better\nMeow',
        description: 'Concept branding and an online clothing shop, built from a practice brief.',
        tags: ['BRAND IDENTITY', 'E-COMMERCE'],
        tile: 'wide',
        tone: 'green',
        media: null,
        image: null,
        imageLabel: 'brand + shop'
    },
    {
        slug: 'nocturne',
        heading: 'Nocturne',
        description: 'A self-initiated rebrand of a nightlife group, with an event page to match.',
        tags: ['REBRAND', 'WEB'],
        tile: 'small',
        tone: 'ink',
        media: null,
        image: null,
        imageLabel: 'event page'
    },
    {
        slug: 'neuro-randki',
        heading: 'Neuro Randki',
        description: 'A UI redesign and a new logo for a web app used at events, done at the development team’s request.',
        tags: ['UI REDESIGN', 'LOGO'],
        tile: 'big',
        tone: 'lime',
        media: null,
        image: null,
        imageLabel: 'app screens'
    },
    {
        slug: 'brain-palette',
        heading: 'Brain Palette',
        tileTitle: 'Brain\nPalette',
        description: 'An identity and UI for a KN Neuron desktop app that analyses brain waves (EEG) in response to colours shown on screen.',
        tags: ['IDENTITY', 'UI'],
        tile: 'wide',
        tone: 'paper',
        media: null,
        image: null,
        imageLabel: 'menu screens'
    },
]

// Logotypy — wszystkie razem w jednym podłużnym kaflu „Logofolio” (2×1, jeden rząd).
// image: ścieżka względem public/ (np. 'images/logos/neuron-ide.webp'); null = logo nie pokazuje się na kaflu.
// page: true = logo w kaflu staje się linkiem do /logos/<slug> (gdy podstrona będzie gotowa).
export const logofolio = [
    { slug: 'neuron-ide', name: 'Neuron IDE', image: 'images/logos/neuron-ide.webp', page: false },
    { slug: 'logo-2', name: '[LOGO 2]', image: null, page: false },
    { slug: 'neurohororr', name: '[LOGO 3]', image: 'images/logos/neurohorror.webp', page: false },
    { slug: 'neuroscholar', name: '[LOGO 4]', image: 'images/logos/neuroscholar.webp', page: false },
    { slug: 'logo-5', name: '[LOGO 5]', image: null, page: false },
    { slug: 'logo-6', name: '[LOGO 6]', image: null, page: false },
    { slug: 'logo-7', name: '[LOGO 7]', image: null, page: false },
    { slug: 'logo-8', name: '[LOGO 8]', image: null, page: false },
]

// Kolejność kafli na stronie głównej. Galeria ma 2 rzędy i rośnie w prawo
// (kolumna po kolumnie, luki wypełniają się same; na telefonie 4 rzędy).
// 'slug' = projekt, 'logofolio' = kafel z logotypami. Czego tu nie ma, trafia na koniec.
// Aktualny układ (desktop):
//   HOTB HOTB  BMeow  NIDE NIDE  LOGO LOGO  NRan NRan
//   HOTB HOTB  Noct   NIDE NIDE  BPal BPal  NRan NRan
export const homeGrid = [
    'hotb-26', 'better-meow', 'nocturne', 'neuron-ide',
    'logofolio', 'brain-palette', 'neuro-randki'
]
