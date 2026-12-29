// Adresy strony: strona główna to …/, …/#work, …/#about, …/#contact, a projekt ma własną podstronę: …/hotb26/.
// Podstrony powstają przy budowaniu (pages.ts). Dawne linki z krzyżykiem (…/#hotb26) dalej otwierają projekt.

const SITE_TITLE = document.querySelector<HTMLMetaElement>('meta[name="site-title"]')?.content ?? document.title

export function createAddress(slugs: string[]) {
  /** Nazwa projektu z końca ścieżki, np. '/Portfolio/hotb26/' → 'hotb26'. */
  const inPath = () => {
    const last = location.pathname.replace(/\/(index\.html)?$/, '').split('/').at(-1) ?? ''
    return slugs.includes(last) ? last : ''
  }
  // adres strony głównej, np. '/Portfolio/' (działa też w głównym folderze domeny)
  const slug = inPath()
  const path = location.pathname.replace(/index\.html$/, '')
  const root = slug ? path.replace(/\/$/, '').slice(0, -slug.length) : path

  return {
    /** Numer projektu z adresu (-1 = to nie jest link do projektu). */
    project: () => slugs.indexOf(inPath() || location.hash.slice(1)),
    /** Adres podstrony projektu. */
    of: (i: number) => `${root}${slugs[i]}/${location.search}`,
    /** Adres strony głównej; hash np. '#work' albo ''. */
    home: (hash: string) => `${root}${location.search}${hash}`,
    /** Tytuł karty w przeglądarce: projekt albo (null) cała strona. Taki sam wpisuje pages.ts. */
    title(name: string | null) {
      document.title = name ? `${name} — Kamil Kula` : SITE_TITLE
    },
  }
}
