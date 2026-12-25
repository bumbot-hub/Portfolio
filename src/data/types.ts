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
  /** Tylko w galerii bento: wide = 2 kolumny, tall = 2 rzędy, big = 2 × 2. Bez tego zwykły kafelek. */
  size?: 'wide' | 'tall' | 'big'
  /** 'contain' = cały obrazek widoczny, bez przycinania (np. naklejki). Domyślnie wypełnia kafelek. */
  fit?: 'contain'
  /** Tylko w galerii bento: 'top' = przy przycinaniu zostaje góra zdjęcia (np. głowa osoby). Domyślnie środek. */
  focus?: 'top'
}

/** Warstwa plakatu w animacji „plakat rozłożony na warstwy”. */
export interface PosterLayer {
  title: string // np. 'Background'
  note?: string // jedno zdanie przy warstwie; bez niego sama nazwa
  /**
   * Plik warstwy: PNG/WebP z przezroczystym tłem, eksportowany na CAŁYM artboardzie plakatu
   * (w Figmie: kopia ramki plakatu → ukryj wszystko poza tą warstwą → eksport). Bez pliku: ramka z nazwą.
   */
  file?: string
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
 * Jedna sekcja case study, np. „01 · Context”. Numer dopisuje się sam.
 * Kolejność na stronie: lead → text → images → list → outro (każde pole opcjonalne).
 */
export interface Section {
  title: string // krótki nagłówek, np. 'Context'
  lead?: string // pytanie albo zdanie otwierające, większą czcionką
  text?: string[] // akapity
  images?: CaseImage[] // obrazki
  /** 'bento' = obrazki jako galeria-mozaika na całą szerokość (rozmiary kafelków: `size` przy obrazku). */
  layout?: 'bento'
  /** Plakat rozłożony na warstwy (zamiast obrazków); lista warstw pokazuje się przy tekście. */
  poster?: Poster
  /** Suwak „przed i po” na całą szerokość (zamiast obrazków); tekst sekcji idzie nad nim. */
  compare?: Compare
  /** Punkty. W „Nazwa — opis” część przed myślnikiem jest pogrubiona. */
  list?: string[]
  /** Duże liczby zamiast punktów, np. [['70', 'pieces across 9 types of material']]. */
  numbers?: [value: string, text: string][]
  /** Ludzie: mała lista „imię, rola”, np. [['Basia', 'Graphic Designer']]. */
  people?: [name: string, role: string][]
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
  /** Krótkie fakty w tabelce, np. [['Role', 'Art Director'], ['Team', '5 designers']]. */
  facts?: [label: string, value: string][]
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
