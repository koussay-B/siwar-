import { shallowRef, computed, ref } from 'vue'
import type { PaginatedState, PaginationMeta } from './asyncState'

// ─── Types ────────────────────────────────────────────────────────────────────

/** Objet de parametres qui peut contenir un numero de page. */
export type PagedParams<P> = P & { pageNumber?: number }

/** Format minimal que chaque fonction API paginee doit retourner. */
export interface FetchResult<T> {
    data?: T[]
    meta?: PaginationMeta
    error?: string
}

/** Forme complete retournee par usePaginatedResource. */
export interface PaginatedResource<T, P> {
    // State
    state: ReturnType<typeof ref<PaginatedState<T, P>>>
    isLoading: ReturnType<typeof computed<boolean>>
    isError: ReturnType<typeof computed<boolean>>
    hasData: ReturnType<typeof computed<boolean>>
    currentItems: ReturnType<typeof computed<T[]>>
    meta: ReturnType<typeof computed<PaginationMeta | null>>
    canGoNext: ReturnType<typeof computed<boolean>>
    canGoPrev: ReturnType<typeof computed<boolean>>
    // Actions
    fetchPage: (params: PagedParams<P>) => Promise<void>
    nextPage: () => Promise<void>
    prevPage: () => Promise<void>
    goToPage: (page: number) => Promise<void>
    search: (filters: P) => Promise<void>
    reset: () => void
}

// ─── Factory ──────────────────────────────────────────────────────────────────

/**
 * Cree une ressource paginee autonome avec cache memoire par page.
 *
 * fetcher est la fonction API.
 * toFilterKey fabrique une cle de cache a partir des filtres hors page.
 *
 * @example
 * const companies = usePaginatedResource<Company, CompanySearchParams>(
 *   (params) => getCompaniesApi(params),
 * )
 */
export function usePaginatedResource<T, P extends object>(
    fetcher: (params: PagedParams<P>) => Promise<FetchResult<T>>,
    toFilterKey: (params: P) => string = defaultFilterKey,
) {
    // Etat interne: idle/loading/data/error.
    const state = shallowRef<PaginatedState<T, P>>({ status: 'idle' })

    // Cache local: page 1 -> items, page 2 -> items, etc.
    let _cache: Record<number, T[]> = {}

    // Cle des filtres courants. Si elle change, on vide le cache.
    let _filterKey: string = ''

    // Retourne l'etat data si disponible, sinon null.
    function _getDataState() {
        return state.value.status === 'data'
            ? (state.value as Extract<PaginatedState<T, P>, { status: 'data' }>)
            : null
    }

    // Computed helpers pour simplifier les composants.
    const isLoading = computed(() => state.value.status === 'loading')
    const isError = computed(() => state.value.status === 'error')
    const hasData = computed(() => state.value.status === 'data')

    const currentItems = computed<T[]>(() => {
        const s = _getDataState()
        if (!s) return []
        return s.data.pages[s.data.meta.currentPage] ?? []
    })

    const meta = computed<PaginationMeta | null>(() => {
        const s = _getDataState()
        return s ? s.data.meta : null
    })

    const canGoNext = computed(() => {
        const s = _getDataState()
        return s ? s.data.meta.currentPage < s.data.meta.totalPages : false
    })

    const canGoPrev = computed(() => {
        const s = _getDataState()
        return s ? s.data.meta.currentPage > 1 : false
    })

    /**
     * Charge une page.
     *
     * Si la page existe deja dans le cache avec les memes filtres, aucun appel
     * API n'est effectue.
     */
    async function fetchPage(params: PagedParams<P>) {
        const page = params.pageNumber ?? 1
        const key = toFilterKey(params as P)

        // Si les filtres changent, les anciennes pages ne sont plus valides.
        if (key !== _filterKey) {
            _cache = {}
            _filterKey = key
        }

        // Cache hit: on change seulement la page courante, sans API.
        if (_cache[page]) {
            const s = _getDataState()
            state.value = {
                status: 'data',
                data: {
                    pages: { ..._cache },
                    meta: s ? { ...s.data.meta, currentPage: page } : buildFallbackMeta(page, _cache),
                },
                params,
            } as PaginatedState<T, P>
            return
        }

        // Cache miss: on appelle l'API.
        state.value = { status: 'loading' }

        const { data, meta: fetchedMeta, error } = await fetcher(params)

        if (error || !data || !fetchedMeta) {
            state.value = { status: 'error', message: error ?? 'Failed to load data' }
            return
        }

        _cache[page] = data

        state.value = {
            status: 'data',
            data: { pages: { ..._cache }, meta: fetchedMeta },
            params,
        } as PaginatedState<T, P>
    }

    /** Va a la page suivante si elle existe. */
    async function nextPage() {
        const s = _getDataState()
        if (!s) return
        const currentData = s.data
        if (currentData.meta.currentPage >= currentData.meta.totalPages) return
        await fetchPage({ ...(s as any).params, pageNumber: currentData.meta.currentPage + 1 })
    }

    /** Va a la page precedente si elle existe. */
    async function prevPage() {
        const s = _getDataState()
        if (!s) return
        const currentData = s.data
        if (currentData.meta.currentPage <= 1) return
        await fetchPage({ ...(s as any).params, pageNumber: currentData.meta.currentPage - 1 })
    }

    /** Va directement a une page precise. */
    async function goToPage(page: number) {
        const s = _getDataState()
        if (!s) return
        await fetchPage({ ...(s as any).params, pageNumber: page })
    }

    /** Applique de nouveaux filtres et revient toujours a la page 1. */
    async function search(filters: P) {
        await fetchPage({ ...filters, pageNumber: 1 })
    }

    /** Vide le cache et revient a l'etat initial. */
    function reset() {
        _cache = {}
        _filterKey = ''
        state.value = { status: 'idle' }
    }

    return {
        state,
        isLoading,
        isError,
        hasData,
        currentItems,
        meta,
        canGoNext,
        canGoPrev,
        fetchPage,
        nextPage,
        prevPage,
        goToPage,
        search,
        reset,
    }
}

// Construit une cle de cache a partir des filtres, sans pageNumber.
function defaultFilterKey<P extends object>(params: P): string {
    const { pageNumber: _, ...rest } = params as P & { pageNumber?: number }
    return JSON.stringify(rest)
}

// Meta de secours utilisee quand on navigue dans un cache sans meta fraiche.
function buildFallbackMeta(currentPage: number, cache: Record<number, unknown[]>): PaginationMeta {
    const knownPages = Object.keys(cache).map(Number)
    return {
        currentPage,
        totalPages: Math.max(...knownPages, currentPage),
        totalCount: 0,
        pageSize: 0,
    }
}
