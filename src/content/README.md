# Treść strony

## Dodanie projektu

1. Utwórz folder w `projects/`, np. `projects/moj-projekt`. Nazwę pisz małymi literami, bez polskich znaków i spacji.
2. Wrzuć do niego:
   - `cover.jpg` (albo `.png` / `.webp`): okładka kafla. Proporcje ok. 6:7, np. 1200 × 1400 px.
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
  body: ['Akapit case study.', 'Kolejny akapit.'], // opcjonalnie
  order: 1, // opcjonalnie: ręczna kolejność
} satisfies ProjectMeta
```

Projekt sam pojawi się w siatce, w Indeksie i w panelu. Kodu nie trzeba ruszać.

## Przykładowe projekty

Foldery `pasmo`, `szum`, `now`… pochodzą z prototypu. Nie mają okładek, więc w siatce są jednolitymi kolorowymi kaflami. Usuń je, kiedy dodasz swoje prace. Każdy Twój projekt bez `cover.jpg` też dostanie kolorowy kafel.

## Zdjęcie w hero

Wrzuć `hero.jpg` (albo `.png` / `.webp`) do tego folderu (`src/content/`). Ekran startowy zamieni je w ASCII. Bez tego pliku rysuje się neutralny gradient.

## Teksty

Wszystkie teksty (imię, opis, menu) są w `index.html` w głównym folderze. Strona jest po angielsku. About i Contact są na razie wyłączone (`disabled`) w menu.
