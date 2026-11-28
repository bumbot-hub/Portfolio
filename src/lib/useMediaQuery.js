import { useSyncExternalStore } from 'react'

// Czy media query pasuje (np. '(max-width: 860px)').
// Bezpieczne przy prerenderingu: na serwerze i przy hydratacji zwraca false (tak jak w statycznym HTML),
// a zaraz po hydratacji React podmienia wartość na prawdziwą — bez błędów „hydration mismatch”.
export default function useMediaQuery(query) {
    return useSyncExternalStore(
        (onChange) => {
            const mq = window.matchMedia(query)
            mq.addEventListener('change', onChange)
            return () => mq.removeEventListener('change', onChange)
        },
        () => window.matchMedia(query).matches,
        () => false,
    )
}
