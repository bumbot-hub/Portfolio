// „03 · Visual system” — plakat A3 rozłożony na warstwy (komponent ExplodedPoster.jsx).
//
// JAK PRZYGOTOWAĆ PLIKI WARSTW
//   Każda warstwa = osobny PNG/WebP z PRZEZROCZYSTYM tłem, eksportowany na CAŁYM artboardzie plakatu
//   (1423 × 2000 px, ta sama pozycja co na plakacie). Wtedy warstwy złożą się idealnie bez ustawiania.
//   W Figmie: kopia ramki plakatu → ukryj wszystko poza jedną grupą → eksport → powtórz dla każdej warstwy.
//   Wrzuć do public/images/hotb/layers/ i wpisz ścieżkę w `image`. null = placeholder (przerywana ramka).
//
// Dopóki choć jedna warstwa jest placeholderem, w stanie „złożonym” na wierzchu leży cały plakat (`flat`),
// żeby na początku i na końcu animacji było widać prawdziwą grafikę.
//
// Kolejność w tablicy = od spodu do wierzchu. note = jedno zdanie przy warstwie (po angielsku, jak strona).

export const poster = {
    width: 1423,
    height: 2000,
    flat: 'images/hotb/plakat_A3.webp',
    alt: 'Heroes of the Brain 2026 — A3 poster',
}

export const posterLayers = [
    {
        id: 'background', title: 'Background',
        note: 'A navy base with a warped grid, one of the new elements built for this edition.',
        image: null,   // np. 'images/hotb/layers/01-background.webp'
    },
    {
        id: 'lineart', title: 'Line art',
        note: 'Wireframe line art kept from the 2025 T-shirt: objects built purely from lines.',
        image: null,
    },
    {
        id: 'keyvisual', title: 'Key visual',
        note: 'The brain in the core palette of cyan, pink and purple, carried over from earlier editions.',
        image: null,
    },
    {
        id: 'gui', title: 'GUI',
        note: 'Chamfered frames and GUI lines in lime, a deliberate break from three neighbouring hues.',
        image: null,
    },
    {
        id: 'icons', title: 'Icons',
        note: 'Four new categories this year, so the icons were designed from scratch.',
        image: null,
    },
    {
        id: 'type', title: 'Type',
        note: 'The logo and display fonts stayed; JetBrains Mono adds the terminal feel.',
        image: null,
    },
    {
        id: 'patrons', title: 'Patrons',
        note: 'Every logo in this strip had to be signed off by its patron before anything went to print.',
        image: null,
    },
]
