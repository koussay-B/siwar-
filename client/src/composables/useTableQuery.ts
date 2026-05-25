import { ref, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

// Tailles de page autorisees par les tableaux.
export const VALID_SIZES = [5, 10, 20, 50] as const

/**
 * Synchronise l'etat d'un tableau avec l'URL.
 *
 * Exemple:
 * page, size, search et filter deviennent des query params.
 * Cela permet de partager/recharger une page en gardant le meme tableau.
 */
export function useTableQuery(defaults?: {
  page?: number
  size?: number
  search?: string
  filter?: string
}) {
  const route = useRoute()
  const router = useRouter()

  // Etat local du tableau.
  const page = ref(defaults?.page ?? 1)
  const size = ref<number>(defaults?.size ?? 10)
  const search = ref(defaults?.search ?? '')
  const filter = ref(defaults?.filter ?? 'All')

  // Lecture initiale depuis l'URL au montage.
  onMounted(() => {
    const qPage = parseInt(route.query.page as string)
    const qSize = parseInt(route.query.size as string)
    const qSearch = route.query.search as string | undefined
    const qFilter = route.query.filter as string | undefined

    if (!isNaN(qPage) && qPage > 0) page.value = qPage
    if ((VALID_SIZES as readonly number[]).includes(qSize)) size.value = qSize
    if (qSearch !== undefined) search.value = qSearch
    if (qFilter !== undefined) filter.value = qFilter
  })

  // Synchronise l'URL a chaque changement de page/taille/recherche/filtre.
  watch(
    [page, size, search, filter],
    ([p, s, q, f]) => {
      router.replace({
        query: {
          page: String(p),
          size: String(s),
          ...(q ? { search: q } : {}),
          ...(f && f !== 'All' ? { filter: f } : {}),
        },
      })
    },
    { flush: 'post' },
  )

  // Quand un filtre ou une recherche change, les composants peuvent revenir page 1.
  function resetPage() {
    page.value = 1
  }

  return { page, size, search, filter, resetPage }
}
