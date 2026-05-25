import { shallowRef, computed } from 'vue'
import type { AsyncState } from './asyncState'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SingleFetchResult<T> {
    data?: T
    error?: string
}

// ─── Factory ──────────────────────────────────────────────────────────────────

/**
 * Cree une ressource autonome pour charger un seul element par id.
 *
 * Le cache memoire evite de rappeler l'API si le meme id a deja ete charge.
 *
 * @example
 * const company = useSingleResource<Company, string>(
 *   (id) => getCompanyByIdApi(id),
 * )
 */
export function useSingleResource<T, Id = string | number>(
    fetcher: (id: Id) => Promise<SingleFetchResult<T>>,
) {
    // Etat asynchrone de l'element courant.
    const state = shallowRef<AsyncState<T>>({ status: 'idle' })

    // Id actuellement affiche/charge.
    const currentId = shallowRef<Id | null>(null)

    // Cache par id, Map est pratique pour ajouter/supprimer une cle precise.
    const _cache = new Map<string, T>()

    // Computed helpers exposes au store/composants.
    const isLoading = computed(() => state.value.status === 'loading')
    const isError = computed(() => state.value.status === 'error')
    const hasData = computed(() => state.value.status === 'data')

    const item = computed<T | null>(() =>
        state.value.status === 'data' ? state.value.data : null,
    )

    const errorMessage = computed<string | null>(() =>
        state.value.status === 'error' ? state.value.message : null,
    )

    /** Charge un element par id, avec cache. */
    async function fetchById(id: Id) {
        const cacheKey = String(id)

        // Cache hit: donnees deja disponibles, pas d'appel API.
        if (_cache.has(cacheKey)) {
            currentId.value = id
            state.value = { status: 'data', data: _cache.get(cacheKey)! }
            return
        }

        // Cache miss: on passe en loading puis on appelle le fetcher.
        currentId.value = id
        state.value = { status: 'loading' }

        const { data, error } = await fetcher(id)

        if (error || !data) {
            state.value = { status: 'error', message: error ?? 'Failed to load item' }
            return
        }

        _cache.set(cacheKey, data)
        state.value = { status: 'data', data }
    }

    /** Invalide un id precis du cache pour forcer un refetch plus tard. */
    function invalidate(id: Id) {
        _cache.delete(String(id))
    }

    /** Recharge de force l'id courant. */
    async function refresh() {
        if (currentId.value === null) return
        invalidate(currentId.value)
        await fetchById(currentId.value)
    }

    /** Vide tout l'etat et tout le cache. */
    function reset() {
        _cache.clear()
        currentId.value = null
        state.value = { status: 'idle' }
    }

    return {
        state,
        currentId,
        isLoading,
        isError,
        hasData,
        item,
        errorMessage,
        fetchById,
        invalidate,
        refresh,
        reset,
    }
}
