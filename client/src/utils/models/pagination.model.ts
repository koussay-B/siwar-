// Cache de pages: chaque numero de page pointe vers les items deja charges.
export type PageCache<T> = Record<number, T[]>

// Meta-informations de pagination renvoyees par le backend.
export interface PaginationMeta {
  currentPage: number
  totalPages:  number
  pageSize:    number
  totalCount:  number
}

// Union discriminee generique pour une ressource paginee.
// T = type des items, P = type des filtres/recherche.
// Le champ status permet aux composants de savoir quoi afficher.
export type PaginatedState<T, P = Record<string, unknown>> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error';  message: string }
  | { status: 'data';   pages: PageCache<T>; meta: PaginationMeta; params: P }
