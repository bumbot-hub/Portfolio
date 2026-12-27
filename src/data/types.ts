/** Kategorie projektów. Dopisz tu nową, a TypeScript od razu podpowie ją w project.ts. */
export const CATEGORIES = [
  'Art direction',
  'Visual system',
  'Brand identity',
  'Logo',
  'Poster',
  'Key visual',
  'Interface',
  'UI · Logo',
  'Editorial',
  '3D illustration',
  'Cover art',
] as const

export type Category = (typeof CATEGORIES)[number]

/** Obrazek w case study: plik z folderu projektu i opcjonalny podpis pod nim. */
export interface CaseImage {
  file: string // np. '02.jpg'
  caption?: string // np. 'Poster A3'
  /** Opis dla czytników ekranu, gdy grafika ma nie mieć widocznego podpisu. */
  alt?: string
  /** Tylko w galerii bento: wide = 2 kolumny, tall = 2 rzędy, big = 2 × 2. Bez tego zwykły kafelek. */
  size?: 'wide' | 'tall' | 'big'
  /** 'contain' = cały obrazek widoczny, bez przycinania (np. naklejki). 'bare' = to samo, ale bez marginesu i bez tła kafelka
   *  (grafika z przezroczystym tłem leży prosto na stronie). Domyślnie obrazek wypełnia kafelek. */
  fit?: 'contain' | 'bare'
  /** Tylko w galerii bento: 'top' = przy przycinaniu zostaje góra zdjęcia (np. głowa osoby). Domyślnie środek. */
  focus?: 'top'
}

/** Tylko w galerii bento: kilka grafik z przezroczystym tłem w jednym kafelku na całą szerokość,
 *  lekko obrócone i nałożone na siebie (np. naklejki). Każdą można kliknąć i obejrzeć osobno. */
export interface ImageStack {
  stack: CaseImage[]
  /** 'tall' = 1 kolumna × 2 rzędy; 'wide' = 2 kolumny zamiast całego rzędu. Gdyby obok została dziura (brak pliku), stos i tak zajmie cały rząd. */
  size?: 'wide' | 'tall'
  caption?: string // podpis całego kafelka, np. 'Stickers'
}

/** Tylko w galerii bento: kilka grafik w tych samych proporcjach w jednym kafelku. Po najechaniu zmieniają się w pętli
 *  (src/ui/cycle.ts), a na dotyku same. */
export interface ImageCycle {
  cycle: CaseImage[]
  size?: CaseImage['size']
}

/** Warstwa plakatu w animacji „plakat rozłożony na warstwy”. */
export interface PosterLayer {
  title: string // np. 'Background'
  note?: string | string[] // opis przy warstwie (tablica = akapity); bez niego sama nazwa
  /** Grafiki pod opisem, np. paleta albo ikony. Dopóki pliku nie ma, widać ramkę tylko w `npm run dev`. */
  images?: CaseImage[]
  /**
   * Plik warstwy: PNG/WebP z przezroczystym tłem, eksportowany na CAŁYM artboardzie plakatu
   * (w Figmie: kopia ramki plakatu → ukryj wszystko poza tą warstwą → eksport). Bez pliku: ramka z nazwą.
   */
  file?: string
  /** Grafika pokazywana zamiast `file`, gdy warstwa jest podświetlona, np. ikony razem z podpisami z innej warstwy. */
  focusFile?: string
}

/** Plakat, który przy przewijaniu obraca się, rozkłada na warstwy i składa z powrotem. */
export interface Poster {
  file: string // cały, złożony plakat (widać go na początku i na końcu animacji)
  layers: PosterLayer[] // od spodu do wierzchu
}

/**
 * Porównanie „przed i po”: dwa obrazki nałożone na siebie, suwak odsłania jeden albo drugi.
 * Oba pliki najlepiej w tym samym rozmiarze (ten sam ekran przed i po redesignie).
 */
export interface Compare {
  before: CaseImage // np. { file: 'before.png', caption: 'Before' }
  after: CaseImage
}

/**
 * „Przed i po” z animacją: stary ekran z uwagami składa się przy przewijaniu w kształt (np. serce z logo),
 * a z niego wyskakuje nowy ekran z rozwiązaniami (src/ui/morph.ts). Potrzebne są wszystkie trzy pliki.
 */
export interface Morph {
  before: CaseImage
  after: CaseImage
  shape: string // plik SVG z kształtem, np. 'heart.svg'
  color: string // kolor kształtu, np. '#ff47c8'
  /** „Nazwa — opis”, najlepiej po trzy: uwagi do starego ekranu i odpowiadające im rozwiązania. */
  problems: string[]
  /** Miejsce każdej uwagi na starym ekranie: [lewo, góra, szerokość, wysokość] w % obrazka. */
  spots?: [number, number, number, number][]
  solutions: string[]
}

/** Film odtwarzany w ramce urządzenia, np. na MacBooku (src/ui/device.ts). */
export interface Device {
  frame: string // grafika urządzenia z przezroczystym ekranem, np. 'macbook.webp'
  video: string // MP4 bez dźwięku, gra w pętli
  poster?: string // pierwsza klatka, widoczna przed startem filmu
  /** Gdzie jest ekran na grafice urządzenia: [lewo, góra, szerokość, wysokość] w %. */
  screen: [number, number, number, number]
  alt: string // co widać na filmie
}

/**
 * Jedna sekcja case study, np. „01 · Context”. Numer dopisuje się sam.
 * Kolejność na stronie: lead → text → images → list → outro (każde pole opcjonalne).
 */
export interface Section {
  title: string // krótki nagłówek, np. 'Context'
  lead?: string // pytanie albo zdanie otwierające, większą czcionką
  text?: string[] // akapity
  images?: (CaseImage | ImageStack | ImageCycle)[] // obrazki (stos i pętla tylko w bento)
  /** 'bento' = obrazki jako galeria-mozaika na całą szerokość (rozmiary kafelków: `size` przy obrazku).
   *  'pair' = obrazki obok siebie na całą szerokość, równej wysokości i bez przycinania (na telefonie jeden pod drugim). */
  layout?: 'bento' | 'pair'
  /** Plakat rozłożony na warstwy (zamiast obrazków); lista warstw pokazuje się przy tekście. */
  poster?: Poster
  /** Suwak „przed i po” na całą szerokość (zamiast obrazków); tekst sekcji idzie nad nim. */
  compare?: Compare
  /** „Przed i po” z animacją zamiast suwaka. */
  morph?: Morph
  /** Film w ramce urządzenia na całą szerokość ; tekst sekcji idzie nad nim, a `images` pod nim jako przesuwany pasek. */
  device?: Device
  /** Punkty. W „Nazwa — opis” część przed myślnikiem jest pogrubiona. */
  list?: string[]
  /** Duże liczby zamiast punktów, np. [['70', 'pieces across 9 types of material']]. */
  numbers?: [value: string, text: string][]
  outro?: string[] // akapity na końcu sekcji, po liście
}

/** To, co piszesz w src/content/projects/<folder>/project.ts */
export interface ProjectMeta {
  title: string
  category: Category
  year: number
  client?: string
  /** 1–2 zdania: problem i rozwiązanie. Widać je w pop-upie projektu obok tytułu. */
  summary: string
  /** Dodatkowe etykiety pod tytułem, np. ['Brand identity', 'Print']. */
  tags?: string[]
  /** Duży obrazek na samej górze pop-upu (bez niego pokazuje się cover.jpg). Grafika pierwsza, tekst po niej. */
  hero?: CaseImage
  /** Kolor boków banera, gdy okładka się na nim nie rozciąga. Bez tego boki przedłużają krawędź okładki. */
  coverEdge?: string
  /** Krótkie fakty w tabelce, np. [['Role', 'Art Director'], ['Team', '5 designers']]. */
  facts?: [label: string, value: string][]
  /** Ludzie: mała tabelka pod faktami, np. [['Basia', 'Graphic Designer']]. */
  credits?: [name: string, role: string][]
  /** Linki pod faktami, w tym samym stylu co `credits`, np. [['GitHub', 'Repository', 'https://…']]. */
  links?: [name: string, note: string, url: string][]
  /** Proste case study: każdy element tablicy to osobny akapit. */
  body?: string[]
  /** Case study w sekcjach (z obrazkami w tekście). Obrazki z folderu, których nie użyjesz w sekcjach, pokażą się na końcu. */
  sections?: Section[]
  /** Ręczna kolejność (1, 2, 3…). Bez niej projekty idą od najnowszego. */
  order?: number
}

/** Projekt gotowy do użycia na stronie: dane z project.ts + pliki z folderu. */
export interface Project extends ProjectMeta {
  /** Nazwa folderu, np. "pasmo". */
  slug: string
  /** Adres okładki (cover.jpg/png/webp) albo null, gdy jej nie ma. */
  cover: string | null
  /** Pozostałe obrazki z folderu, posortowane po nazwie (01.jpg, 02.jpg…). */
  gallery: string[]
  /** Nazwa pliku → adres, żeby sekcje mogły wstawiać obrazki po nazwie. */
  files: Record<string, string>
}
