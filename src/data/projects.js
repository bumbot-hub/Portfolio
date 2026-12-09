// Projekty na stronie głównej (kafle) i dane dla podstron.
//
// tile:  'big' (2×2) | 'wide' (2×1) | 'small' (1×1) — rozmiar kafla w siatce
// tone:  kolor kafla z palety — 'forest' | 'olive' | 'green' | 'ink' | 'lime' | 'mint' | 'paper'
// media: zapętlone wideo/GIF na kaflu, ścieżka względem public/ (np. 'media/hotb.mp4' albo 'media/hotb.gif').
//        Najlepiej MP4/WebM — waży kilka razy mniej niż GIF. null = animowany placeholder.
// tileLine: jedno zdanie na kaflu (pod tytułem) — co to za projekt w 5 sekund. Tagi też są na kaflu.
// Pozostałe pola (heading, description, tags, image, imageLabel) czyta podstrona projektu.

export const projects = [
    {
        slug: 'hotb-26',
        heading: 'Heroes of the Brain 2026',
        tileTitle: 'Heroes of\nthe Brain',
        description: 'Third edition, first complete system. I art-directed a five-person team through everything a 24-hour brain–computer interface hackathon needs: from social templates to stickers, ID badges, roll-up and presentations.',
        tileLine: '70 pieces, five designers, one identity system for a 24-hour neurohackathon.',
        tags: ['ART DIRECTION', 'BRAND IDENTITY', 'PRINT'],
        tile: 'big',
        tone: 'forest',
        media: null,
        // prototyp kafla z gotowych grafik — zniknie, gdy wpiszesz `media` (KV / pętla wideo)
        collage: {
            layers: [
                { src: 'images/hotb/plakat_A3.webp', x: 14, y: 8, w: 40, rot: -5, hx: -4, hy: -2, hr: -8 },
                { src: 'images/hotb/ID_26.webp', x: 58, y: 14, w: 26, rot: 6, hx: 5, hy: -3, hr: 10 },
                { src: 'images/hotb/sticker_1.webp', x: 6, y: 64, w: 22, rot: -10, hx: -6, hy: 5, hr: -18 },
                { src: 'images/hotb/sticker_3.webp', x: 46, y: 66, w: 18, rot: 8, hx: 0, hy: 8, hr: 16 },
                { src: 'images/hotb/sticker_4.webp', x: 62, y: 60, w: 34, rot: -4, hx: 6, hy: 6, hr: 2 },
            ],
        },
        image: null,
        imageLabel: 'keyVisual'
    },
    {
        slug: 'neuron-ide',
        heading: 'Neuron IDE',
        description: 'A node-based visual pipeline editor for EEG and BCI signal processing, made with the KN Neuron student research group.',
        tileLine: 'A node-based editor for EEG and BCI signal processing.',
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
        tileLine: 'Concept brand and online clothing shop.',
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
        tileLine: 'Self-initiated rebrand of a nightlife group.',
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
        tileLine: 'Redesigning an AI-generated EEG matchmaking game.',
        tags: ['UI REDESIGN', 'LOGO'],
        tile: 'big',
        tone: 'lime',
        media: null,
        // prototyp kafla: rastrowe tło z gry + nowy ekran, logo, przycisk-serce i kot
        collage: {
            bg: 'images/neuro-randki/bg.png',
            layers: [
                { src: 'images/neuro-randki/cat.png', x: 68, y: 21.5, w: 14, hy: -6 },
                // samo okno gry ze zrzutu (bez tła i kota, które są już na kaflu)
                { src: 'images/neuro-randki/new_homepage.png', x: 36, y: 26, w: 58, frame: true, hy: 2,
                  crop: { x: 436, y: 126, w: 1048, h: 898, iw: 1920, ih: 1080 } },
                { src: 'images/neuro-randki/logo.png', x: 3, y: 6, w: 48, rot: -6, hx: -3, hy: -4, hr: -10 },
                { src: 'images/neuro-randki/heart_button.png', x: 6, y: 58, w: 26, rot: -8, hx: -4, hy: 4, hr: -16 },
            ],
        },
        image: null,
        imageLabel: 'app screens'
    },
    {
        slug: 'brain-palette',
        heading: 'Brain Palette',
        tileTitle: 'Brain\nPalette',
        description: 'An identity and UI for a KN Neuron desktop app that analyses brain waves (EEG) in response to colours shown on screen.',
        tileLine: 'A grey UI, so the only colour on screen is the one from the experiment.',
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
    { slug: 'neurohorror', name: 'Neurohorror', image: 'images/logos/neurohorror.webp', page: false },
    { slug: 'neuroscholar', name: 'NeuroScholar', image: 'images/logos/neuroscholar.webp', page: false },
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
