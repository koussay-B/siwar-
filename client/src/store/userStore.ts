import { defineStore } from 'pinia'
import type { UserListItem } from '@utils/models'
import {
  getUsersApi,
  getUserByIdApi,
  inviteUserApi,
  type UserSearchParams,
  type InviteUserPayload,
} from '@utils/api'
import { usePaginatedResource } from './core/usePaginatedResource'
import { useSingleResource }    from './core/useSingleResource'

// Store Pinia qui gere les utilisateurs: liste paginee + detail d'un utilisateur.
export const useUserStore = defineStore('users', () => {
  // Liste paginee des utilisateurs, avec filtres UserSearchParams.
  const list = usePaginatedResource<UserListItem, UserSearchParams>(getUsersApi)

  // Detail d'un utilisateur unique charge par id.
  const single = useSingleResource<UserListItem, string>(getUserByIdApi)

  /**
   * Invite un nouvel utilisateur.
   *
   * Apres succes, list.reset() vide le cache pour que la prochaine liste
   * contienne l'utilisateur nouvellement invite.
   */
  async function inviteUser(payload: InviteUserPayload) {
    const result = await inviteUserApi(payload)
    if (!result.error) {
      list.reset()
    }
    return result
  }

  /**
   * Retire un utilisateur de la page courante sans refaire un appel API.
   *
   * Cette technique est utile apres une suppression: l'interface se met a jour
   * immediatement, et totalCount est ajuste localement.
   */
  function removeFromCurrentPage(id: number) {
    const current = list.state.value
    if (current.status !== 'data') return

    const page = current.data.meta.currentPage
    const currentPageItems = current.data.pages[page] ?? []
    const nextPageItems = currentPageItems.filter(user => user.id !== id)

    if (nextPageItems.length === currentPageItems.length) return

    list.state.value = {
      ...current,
      data: {
        pages: {
          ...current.data.pages,
          [page]: nextPageItems,
        },
        meta: {
          ...current.data.meta,
          totalCount: Math.max(0, current.data.meta.totalCount - 1),
        },
      },
    }
  }

  /** Remet a zero la liste et le detail utilisateur. */
  function resetAll() {
    list.reset()
    single.reset()
  }

  return {
    // Namespace de liste paginee.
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
      removeFromCurrentPage,
      reset:        list.reset,
    },

    // Namespace de detail utilisateur.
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

    // Actions metier exposees aux composants.
    inviteUser,
    resetAll,
  }
})
