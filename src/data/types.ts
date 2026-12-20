/** Kategorie projektów. Dopisz tu nową, a TypeScript od razu podpowie ją w project.ts. */
export const CATEGORIES = [
  'Visual system',
  'Brand identity',
  'Logo',
  'Poster',
  'Key visual',
  'Interface',
  'Editorial',
  '3D illustration',
  'Cover art',
] as const

export type Category = (typeof CATEGORIES)[number]

/** To, co piszesz w src/content/projects/<folder>/project.ts */
export interface ProjectMeta {
  title: string
  category: Category
  year: number
  client?: string
  /** 1–2 zdania: problem i rozwiązanie. Widać je w panelu projektu. */
  summary: string
  /** Dłuższy opis case study; każdy element tablicy to osobny akapit. */
  body?: string[]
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
}
