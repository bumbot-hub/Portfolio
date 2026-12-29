# Treść strony

## Dodanie projektu

1. Utwórz folder w `projects/`, np. `projects/moj-projekt`. Nazwę pisz małymi literami, bez polskich znaków i spacji.
2. Wrzuć do niego:
   - `cover.jpg` (albo `.png` / `.webp`): key visual projektu, 16:9, najlepiej 2400 × 1350 px. Ta sama grafika jest kaflem w siatce i dużym obrazkiem na górze pop-upu (kafel „rozjeżdża się” w baner). Kafel pokazuje ją całą; baner na telefonie ucina boki, a na szerokim monitorze trochę góry i dołu, więc ważne rzeczy trzymaj w środku: x 200–2200, y 60–1290.
   - `01.jpg`, `02.jpg`… (opcjonalnie): obrazki do panelu projektu, w kolejności nazw. Dłuższy bok ok. 2000 px.
3. Dodaj `project.ts`:

```ts
import type { ProjectMeta } from '../../../data/types'

export const project = {
  title: 'Nazwa projektu',
  category: 'Brand identity', // lista kategorii: src/data/types.ts
  year: 2026,
  client: 'Klient', // opcjonalnie
  summary: '1–2 zdania po angielsku: jaki był problem i co zrobiłeś.',
  order: 1, // opcjonalnie: ręczna kolejność (1 = środek siatki)
} satisfies ProjectMeta
```

Projekt sam pojawi się w sekcji Work (w siatce i na liście) i jako pop-up po kliknięciu. Kolejność: najpierw `order` (1, 2, 3…), potem od najnowszego. Projekt 01 stoi na środku siatki i od niego startuje kamera, a kolejne układają się wokół niego, coraz dalej od środka. Kodu nie trzeba ruszać. Każdy projekt ma też własny link: adres strony + nazwa folderu, np. `…/hotb26/` (stary zapis `…/#hotb26` dalej działa). Podstrona z całym tekstem powstaje sama przy `npm run build` (`pages.ts`), więc projekt mogą przeczytać też wyszukiwarki i AI. Nie zmieniaj nazwy folderu po publikacji, bo zmieni się link. Projekt bez `cover.jpg` dostaje szary kafel (kolor zmienisz tokenem `--tile` w `src/style.css`).

## Pełne case study

Pełny przykład jest w `projects/hotb26/project.ts`. Wszystkie pola poniżej są opcjonalne:

```ts
  tags: ['Brand identity', 'Print'], // etykiety pod tytułem
  hero: { file: 'key-visual.jpg' }, // tylko jeśli baner ma być inny niż cover.* (zwykle niepotrzebne)
  facts: [['Role', 'Art Director'], ['Team', '5 designers']], // tabelka z faktami
  sections: [
    {
      title: 'Context', // numer (01, 02…) dopisuje się sam
      lead: 'Pytanie albo zdanie otwierające.',
      text: ['Akapit.', 'Kolejny akapit.'],
      images: [{ file: 'poster.jpg', caption: 'Poster A3' }], // plik z folderu projektu
      list: ['Nazwa — opis punktu', 'Punkt bez nazwy'], // przed „ — ” jest pogrubione
      outro: ['Akapit na końcu sekcji.'],
    },
  ],
```

W pop-upie tekst sekcji jest po lewej, a jej `images` po prawej. Sekcja bez obrazków, ale z `list`, pokazuje punkty jako kafelki w jednym rzędzie na całą szerokość (na telefonie jeden pod drugim). Sekcja z samym tekstem ma tytuł i `lead` po lewej, a akapity po prawej. Obrazki z folderu, których nie użyjesz nigdzie, pokażą się na końcu w sekcji „More”, w kolejności nazw. Jeśli wpiszesz plik, którego jeszcze nie ma, podczas pracy (`npm run dev`) zobaczysz w tym miejscu przerywaną ramkę z jego nazwą. Na opublikowanej stronie po prostu go nie będzie.

Zamiast `sections` możesz dać samo `body: ['Akapit.', 'Kolejny akapit.']` – wtedy pop-up pokaże akapity po lewej i wszystkie obrazki z folderu po prawej.

### Duże liczby

Zamiast `list` sekcja może mieć `numbers`: kafelki z dużą liczbą i krótkim opisem.

```ts
numbers: [
  ['70', 'pieces across 9 types of material'],
  ['5', 'designers, one shared Figma toolkit'],
],
```

### Powiększanie grafik

Klik w baner albo grafikę otwiera ją całą na pełnym ekranie (`src/ui/lightbox.ts`). Działa samo we wszystkich projektach, nic nie trzeba dopisywać. Wyjątki: suwak „przed i po” i plakat z warstwami.

### Galeria bento

Dopisz do sekcji `layout: 'bento'`: tekst pójdzie na górę, a obrazki pod nim jako mozaika na całą szerokość (4 kolumny, na telefonie 2). Rozmiar kafelka ustawiasz przy obrazku:

```ts
images: [
  { file: 'poster.webp', caption: 'Poster A3', size: 'tall' }, // 1 kolumna × 2 rzędy
  { file: 'post.webp', size: 'big' }, //                            2 × 2
  { file: 'banner.webp', size: 'wide' }, //                         2 kolumny × 1 rząd
  { file: 'sticker.webp', fit: 'contain' }, // cały obrazek, bez przycinania (np. naklejki)
  { file: 'phone.webp', fit: 'bare' }, // cały obrazek bez tła kafelka (plik z przezroczystym tłem)
  { file: 'zwykly.webp' }, //                                       1 × 1
  { size: 'big', cycle: [{ file: 'post-1.webp' }, { file: 'post-2.webp' }] }, // kilka grafik w jednym kafelku, po najechaniu zmieniają się w pętli
],
```

Kafelki układają się same. Żeby nie było dziur, zlicz pola (zwykły 1, `wide`/`tall` 2, `big` 4): suma powinna dzielić się przez 4. Na stronie (nie w dev) sekcja, w której nie ma żadnego wgranego obrazka ani tekstu, w ogóle się nie pokazuje.

### Plakat rozłożony na warstwy

Zamiast obrazków sekcja może mieć `poster`: gdy sekcja się przyklei, plakat sam się obraca i rozkłada na warstwy, przewijanie podświetla je po kolei razem z opisem, a za ostatnią plakat sam się składa. Na telefonie od razu widać go rozłożonego.

```ts
poster: {
  file: 'poster-a3.webp', // cały plakat
  layers: [ // od spodu do wierzchu
    { title: 'Background', note: 'Jedno zdanie o warstwie.', file: 'layer-1.webp' },
    { title: 'Type', note: ['Akapit 1.', 'Akapit 2.'], images: [{ file: 'palette.webp' }] }, // images: grafiki pod opisem
    { title: 'Logos' }, // note jest opcjonalne; bez file: ramka z nazwą
  ],
},
```

Pliki warstw eksportuj jako PNG/WebP z przezroczystym tłem, każdy na całym artboardzie plakatu (ten sam rozmiar co plakat), żeby warstwy idealnie na siebie nachodziły. W Figmie: duplikat ramki → ukryj wszystko poza jedną warstwą → eksport. Tempo rozkładania, długość przewijania, kąty i przygaszenie zmienisz w `src/ui/poster.ts`.

### Przed i po (suwak)

Zamiast obrazków sekcja może mieć `compare`: dwa obrazki nałożone na siebie i suwak, który odsłania jeden albo drugi. Działa myszą, palcem i strzałkami na klawiaturze. Gdy suwak pierwszy raz pojawi się na ekranie, sam przejeżdża w obie strony, żeby było widać, że da się go przesuwać. Tekst sekcji idzie nad nim.

```ts
compare: {
  before: { file: 'before.png', caption: 'Before' }, // podpisy są opcjonalne
  after: { file: 'after.png', caption: 'After' },
},
```

Oba pliki eksportuj w tym samym rozmiarze (ten sam ekran przed i po), inaczej „po” zostanie przycięte do proporcji „przed”. Wygląd suwaka zmienisz w `.cmp` w `src/styles/app.css`, a przejazd na start w `src/ui/compare.ts`.

## Teksty i kontakt

Wszystkie teksty strony są w `index.html` w głównym folderze: główne zdanie i linijka pod nim w hero (`id="hn"` i `class="hr"`), imię w pasku, menu, About, Contact i stopka. Strona jest po angielsku.

- **Mail** występuje w trzech miejscach: w pasku u góry (`class="mail"`), w sekcji Contact (link i `data-copy` przycisku Copy). Zmieniając go, popraw wszystkie trzy.
- **LinkedIn i GitHub:** wpisz adres w `href` linku w sekcji Contact. Link z pustym `href=""` jest ukryty.
- **Zdjęcie w About:** w `index.html` przy sekcji About jest komentarz, gdzie je wstawić (plik do folderu `public/`).

## Jak działa strona (hero → Work → About)

Strona to trzy warstwy jedna na drugiej, a nie jeden długi dokument:

1. **Hero** z głównym zdaniem (kim jestem i dla kogo). Imię jest tylko w pasku u góry. Kółko w dół, przycisk View work albo przesunięcie palcem w górę przesuwa stronę jak slider: hero odjeżdża w górę, siatka wjeżdża od dołu, a kamera dojeżdża na środek, do projektu 01. Długość przesunięcia: `900` w `slideHero` w `src/app.ts`.
2. **Work** na cały ekran. Kółko i przeciąganie przesuwają kamerę po projektach. Kiedy kamera stoi już przy górnym brzegu, a kółko dalej pcha w górę, pojawia się podpowiedź „↑ Home” z paskiem postępu i po chwili wracamy do hero. Tak samo na dole: „↓ About”.
3. **Reszta** (About, Contact, stopka) przewija się zwyczajnie. Kółko w górę na samej górze About wraca do Work.

Przełącznik ▦ / ☰ zmienia siatkę na listę i z powrotem. Lista leży na tej samej siatce: kafle kurczą się do miniatur i układają w wiersze. Work zawsze startuje od siatki (też na telefonie). Bez WebGL (stara przeglądarka) zostaje zwykła lista z miniaturami.

Co łatwo zmienić (w `src/grid/grid.ts`, na górze pliku):

- `PUSH`: ile trzeba „przepchnąć” kółkiem za brzeg, żeby przejść dalej (`PULL` to samo dla przeciągania palcem),
- `LIST_LENS`: siła soczewki na liście (`BASE_LENS` na siatce),
- `MORPH_MS`: długość przejścia siatka ↔ lista.

Wygląd wierszy listy (rozmiar tytułu, miniatury) jest w `buildRows` w `src/grid/atlas.ts`.
