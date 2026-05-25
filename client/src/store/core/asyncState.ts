// Etat generique d'une operation asynchrone.
//
// Union discriminee = TypeScript peut comprendre le type exact selon status.
// Exemple: si status === 'data', alors data existe.

export type AsyncState<T> =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'data'; data: T }
    | { status: 'error'; message: string }

// Meta-informations de pagination communes aux listes.

export interface PaginationMeta {
    currentPage: number
    totalPages: number
    totalCount: number
    pageSize: number
}

// Donnees paginees stockees en cache par numero de page.
export interface PaginatedData<T> {
    /** Pages fetched so far, keyed by page number */
    pages: Record<number, T[]>
    meta: PaginationMeta
}

// Etat asynchrone specialise pour une ressource paginee.
// params garde les derniers filtres utilises pour refaire next/prev/search.
export type PaginatedState<T, P> = AsyncState<PaginatedData<T>> & { params?: P }
