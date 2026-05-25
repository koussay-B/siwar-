import { defineStore } from 'pinia'
import { usePaginatedResource } from './usePaginatedResource'
import { useSingleResource }    from './useSingleResource'
import type { PagedParams, FetchResult } from './usePaginatedResource'
import type { SingleFetchResult }        from './useSingleResource'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ResourceStoreOptions<T, P extends object, Id = string | number> {
  /** Identifiant Pinia du store, par exemple 'company'. */
  id: string
  /** Fonction API qui charge une liste paginee. */
  fetchList: (params: PagedParams<P>) => Promise<FetchResult<T>>
  /** Fonction API qui charge un seul element par id. */
  fetchOne:  (id: Id) => Promise<SingleFetchResult<T>>
  /** Optionnel: transforme les filtres en cle de cache. */
  toFilterKey?: (params: P) => string
}

// ─── Factory ──────────────────────────────────────────────────────────────────

/**
 * Cree un store Pinia type qui possede a la fois:
 * - une liste paginee
 * - un detail d'entite unique
 *
 * Cette factory evite de repeter le meme code pour plusieurs ressources.
 *
 * @example
 * export const useCompanyStore = defineResourceStore<Company, CompanySearchParams, string>({
 *   id: 'company',
 *   fetchList: getCompaniesApi,
 *   fetchOne:  getCompanyByIdApi,
 * })
 */
export function defineResourceStore<T, P extends object, Id = string | number>({
  id,
  fetchList,
  fetchOne,
  toFilterKey,
}: ResourceStoreOptions<T, P, Id>) {
  return defineStore(id, () => {
    // Ressource liste paginee.
    const list = usePaginatedResource<T, P>(fetchList, toFilterKey)

    // Ressource detail par id.
    const single = useSingleResource<T, Id>(fetchOne)

    // Reset commun pour vider liste + detail.
    function resetAll() {
      list.reset()
      single.reset()
    }

    return {
      // Namespace liste.
      list: {
        state:        list.state,
        isLoading:    list.isLoading,
        isError:      list.isError,
        hasData:      list.hasData,
        currentItems: list.currentItems,
        meta:         list.meta,
        canGoNext:    list.canGoNext,
        canGoPrev:    list.canGoPrev,
        fetchPage:    list.fetchPage,
        nextPage:     list.nextPage,
        prevPage:     list.prevPage,
        goToPage:     list.goToPage,
        search:       list.search,
        reset:        list.reset,
      },

      // Namespace detail.
      single: {
        state:        single.state,
        currentId:    single.currentId,
        isLoading:    single.isLoading,
        isError:      single.isError,
        hasData:      single.hasData,
        item:         single.item,
        errorMessage: single.errorMessage,
        fetchById:    single.fetchById,
        invalidate:   single.invalidate,
        refresh:      single.refresh,
        reset:        single.reset,
      },

      resetAll,
    }
  })
}
