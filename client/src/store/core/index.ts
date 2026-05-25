// Barrel des helpers de store.
// Il centralise les exports pour importer depuis './core' si besoin.
export type { AsyncState, PaginationMeta, PaginatedData, PaginatedState } from './asyncState'
export type { PagedParams, FetchResult, PaginatedResource } from './usePaginatedResource'
export type { SingleFetchResult } from './useSingleResource'
export type { ResourceStoreOptions } from './defineResourceStore'

export { usePaginatedResource } from './usePaginatedResource'
export { useSingleResource } from './useSingleResource'
export { defineResourceStore } from './defineResourceStore'
