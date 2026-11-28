// „04 · Gallery” na podstronie HOTB 2026 — scena z mockupami nośników (komponent Stage.jsx).
//
// JAK PODMIENIAĆ PLIKI
//   image — mockup na scenie: PNG/WebP z PRZEZROCZYSTYM tłem, ścieżka względem public/,
//           np. 'images/hotb/stage/rollup.webp'. null = placeholder w proporcjach `ratio`.
//   flat  — sam projekt bez mockupu (otwiera się w powiększeniu po „View file”). null = placeholder.
//   Gdy wrzucisz obrazek, ustaw `ratio` na jego szerokość / wysokość — wtedy nic nie „skacze”.
//
// JAK USTAWIAĆ POZYCJE (scena ma proporcje 16:9)
//   x, y — lewy górny róg obiektu w % szerokości / wysokości sceny
//   w    — szerokość w % szerokości sceny (wysokość wynika z `ratio`)
//   z    — kolejność warstw: większe = bliżej widza (przykrywa mniejsze i mocniej rusza się z myszką)
//   rot  — obrót w stopniach (np. naklejki „rzucone na stół”)
//
// TYPY
//   'static' — sam obrazek
//   'flip'   — karta obracana na dwie strony: front (= image) i back
//   'laptop' — laptop z animacją na ekranie. Mockup ma ekran WYCIĘTY (przezroczysty),
//              a GIF / wideo leży POD nim — nic nie trzeba montować w programie do wideo.
//              screen = { x, y, w, h } — gdzie leży ekran, w % obrazka LAPTOPA (nie sceny)
//              tabs   = [{ label, media }] — media względem public/: GIF/WebP ('media/hotb-deck.gif')
//                       albo wideo MP4/WebM ('media/hotb-deck.mp4', lżejsze niż GIF); null = placeholder.
//                       Proporcje animacji najlepiej 16:10 (jak ekran), inaczej brzegi zostaną przycięte.
//
// credit — kto co zrobił; [?] = do uzupełnienia.

// Tło sceny: ścieżka względem public/ (np. 'images/hotb/stage/bg.webp'); null = granat z miękkim światłem z góry.
export const stageBg = null

export const stage = [
    {
        id: 'rollup', type: 'static', title: 'Roll-up',
        caption: 'Signed off by every patron, readable from across the hall.',
        credit: 'design: [?] · art direction: me',
        x: -4, y: 3, w: 35, z: 2, ratio: 0.786,   // obrazek z cieniem po lewej, sam baner to prawa połowa
        image: 'images/hotb/stage/rollup.webp', flat: 'images/hotb/rollup_26.webp',
    },
    {
        id: 'poster', type: 'static', title: 'Poster A3',
        caption: 'A3 poster, screen version and Facebook covers.',
        credit: 'design: [?] · art direction: me',
        x: 31, y: 8, w: 13, z: 1, ratio: 0.71, rot: -2,
        image: null, flat: 'images/hotb/plakat_A3.webp',
    },
    {
        id: 'laptop', type: 'laptop', title: 'Presentations & social media',
        caption: 'Opening and closing decks, plus templates that let the whole team post fast and on-brand.',
        credit: 'design: [?] · art direction: me',
        x: 35, y: 30, w: 37, z: 3, ratio: 1.494,
        image: 'images/hotb/stage/laptop.webp', flat: null,
        // ekran w % obrazka laptopa — wyliczone z wyciętego green screenu, nie ruszaj przy tym mockupie
        screen: { x: 10.56, y: 3.84, w: 78.93, h: 78.62 },
        tabs: [
            { label: 'Presentation', media: null },   // np. 'media/hotb-deck.gif' albo .mp4
            { label: 'Social media', media: null },   // np. 'media/hotb-social.gif' albo .mp4
        ],
    },
    {
        id: 'badge', type: 'flip', title: 'ID badge',
        caption: 'A colour per role, readable from across the room.',
        credit: 'design: [?] · art direction: me',
        x: 72, y: 3, w: 10, z: 3, ratio: 0.396, rot: 3,   // mockup razem ze smyczą
        image: 'images/hotb/stage/badge.webp', back: null, flat: 'images/hotb/ID_26.webp',
    },
    {
        id: 'tshirt', type: 'static', title: 'Crew T-shirt',
        caption: 'A team design, vectorised for DTF print on black cotton.',
        credit: 'design: [?] · art direction: me',
        x: 83, y: 40, w: 15, z: 2, ratio: 0.95,
        image: null, flat: null,
    },
    // naklejki: małe, z przodu, lekko obrócone — jak rzucone na stół
    {
        id: 'sticker1', type: 'static', title: 'Sticker 1/4',
        caption: 'One of four, picked from team proposals and made print-ready.',
        credit: 'design: [?] · art direction: me',
        x: 25, y: 79, w: 8, z: 5, ratio: 1, rot: -12,
        image: 'images/hotb/sticker_1.webp', flat: 'images/hotb/sticker_1.webp',
    },
    {
        id: 'sticker2', type: 'static', title: 'Sticker 2/4',
        caption: 'One of four, picked from team proposals and made print-ready.',
        credit: 'design: [?] · art direction: me',
        x: 35, y: 83, w: 7, z: 5, ratio: 1, rot: 8,
        image: 'images/hotb/sticker_2.webp', flat: 'images/hotb/sticker_2.webp',
    },
    {
        id: 'sticker3', type: 'static', title: 'Sticker 3/4',
        caption: 'One of four, picked from team proposals and made print-ready.',
        credit: 'design: [?] · art direction: me',
        x: 62, y: 76, w: 7, z: 5, ratio: 1, rot: -6,
        image: 'images/hotb/sticker_3.webp', flat: 'images/hotb/sticker_3.webp',
    },
    {
        id: 'sticker4', type: 'static', title: 'Sticker 4/4',
        caption: 'One of four, picked from team proposals and made print-ready.',
        credit: 'design: [?] · art direction: me',
        x: 72, y: 78, w: 12, z: 5, ratio: 1.83, rot: 10,
        image: 'images/hotb/sticker_4.webp', flat: 'images/hotb/sticker_4.webp',
    },
]
