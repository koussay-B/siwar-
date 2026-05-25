import { defineStore } from 'pinia'
import type { Company } from '@utils/models'

// Ces fonctions viennent de la couche API. Le store ne construit pas les
// requetes HTTP lui-meme: il appelle ces helpers, puis organise l'etat pour Vue.
import {
  getCompaniesApi,
  getCompanyByIdApi,
  createCompanyApi,
  updateCompanyApi,
  deleteCompanyApi,
  updateCompanyLogoApi,
  submitCompanyRequestApi,
  getCompanyRequestsApi,
  approveCompanyRequestApi,
  rejectCompanyRequestApi,
  type CompanySearchParams,
  type CreateCompanyPayload,
  type UpdateCompanyPayload,
  type CompanyRequestPayload,
} from '@utils/api'

// ref cree une variable reactive Vue. Quand sa valeur change, les composants
// qui l'utilisent sont automatiquement mis a jour.
import { ref } from 'vue'

// Helpers generiques reutilisables dans plusieurs stores:
// - usePaginatedResource gere une liste paginee avec cache par page.
// - useSingleResource gere le chargement/cache d'un seul element par id.
import { usePaginatedResource } from './core/usePaginatedResource'
import { useSingleResource }    from './core/useSingleResource'

// defineStore declare un store Pinia nomme "company".
// Avec la syntaxe "setup store", on declare l'etat et les actions comme dans
// la fonction setup() d'un composant Vue.
export const useCompanyStore = defineStore('company', () => {
  // ── Liste paginee des entreprises ────────────────────────────────────────
  // Le type Company indique le type des elements retournes.
  // Le type CompanySearchParams indique le type des filtres possibles
  // (pageNumber, search, status, etc.).
  // getCompaniesApi est la fonction appelee pour recuperer les donnees serveur.
  const list = usePaginatedResource<Company, CompanySearchParams>(getCompaniesApi)

  // ── Entreprise unique ────────────────────────────────────────────────────
  // Cette ressource sert aux ecrans detail/edit: on charge une seule entreprise
  // grace a son id. L'id est converti en string car getCompanyByIdApi attend
  // un parametre de type string.
  const single = useSingleResource<Company, string>(getCompanyByIdApi)

  // ── Demandes d'inscription d'entreprises ─────────────────────────────────
  // requests contient une liste reactive separee de la liste principale.
  // Exemple: une page admin peut afficher les demandes en attente a approuver.
  const requests = ref<Company[]>([])

  /**
   * Cree une nouvelle entreprise.
   *
   * Technique importante:
   * apres une creation reussie, on appelle list.reset().
   * Cela vide le cache de la liste, donc le prochain chargement recuperera
   * une liste fraiche depuis le serveur avec la nouvelle entreprise.
   */
  async function createCompany(payload: CreateCompanyPayload) {
    // Appel HTTP via la couche API. Le store attend un objet du type:
    // { data: Company | undefined, error: string | undefined }
    const result = await createCompanyApi(payload)

    // Si error est absent, l'operation a reussi.
    if (!result.error) {
      list.reset()   // force list to reload
    }

    // On retourne toujours le resultat pour que le composant puisse afficher
    // un message de succes ou d'erreur.
    return result
  }

  /**
   * Envoie une demande de creation d'entreprise.
   *
   * Ici, le store ne garde pas de nouvel etat local. Il transmet simplement
   * la demande a l'API, puis retourne le resultat au composant appelant.
   */
  async function submitCompanyRequest(payload: CompanyRequestPayload) {
    return await submitCompanyRequestApi(payload)
  }

  /**
   * Charge les demandes d'entreprises.
   *
   * status est optionnel: si on le fournit, l'API peut filtrer les demandes
   * (par exemple "pending", "approved" ou "rejected", selon le backend).
   */
  async function fetchRequests(status?: string) {
    const result = await getCompanyRequestsApi(status)

    // On met a jour l'etat local seulement si l'appel a reussi.
    // "?? []" garantit que requests reste toujours un tableau.
    if (!result.error) {
      requests.value = result.data ?? []
    }
    return result
  }

  /**
   * Approuve une demande d'entreprise.
   *
   * Apres l'approbation, l'entreprise peut apparaitre dans la liste principale.
   * On vide donc le cache de list, puis on remplace aussi l'element modifie
   * dans requests pour que l'interface admin se mette a jour sans recharger.
   */
  async function approveRequest(id: number) {
    const result = await approveCompanyRequestApi(id)
    if (!result.error) {
      list.reset()

      // map retourne un nouveau tableau:
      // - si l'id correspond, on remplace par la version retournee par l'API;
      // - sinon, on garde l'element tel quel.
      requests.value = requests.value.map(item => item.id === id ? result.data! : item)
    }
    return result
  }

  /**
   * Rejette une demande d'entreprise avec une raison.
   *
   * Meme logique que approveRequest: on synchronise le cache de liste et la
   * liste locale des demandes apres la reponse du serveur.
   */
  async function rejectRequest(id: number, reason: string) {
    const result = await rejectCompanyRequestApi(id, reason)
    if (!result.error) {
      list.reset()
      requests.value = requests.value.map(item => item.id === id ? result.data! : item)
    }
    return result
  }

  /**
   * Met a jour une entreprise existante.
   *
   * Technique de cache:
   * - single.invalidate(String(id)) supprime du cache l'entreprise modifiee.
   * - list.reset() vide le cache de la liste paginee.
   *
   * Sans cette invalidation, l'interface pourrait afficher une ancienne version
   * de l'entreprise apres modification.
   */
  async function updateCompany(id: number, payload: UpdateCompanyPayload) {
    const result = await updateCompanyApi(id, payload)
    if (!result.error) {
      single.invalidate(String(id))
      list.reset()
    }
    return result
  }

  /**
   * Envoie un nouveau logo pour une entreprise.
   *
   * file est un objet File venant d'un input HTML de type file.
   * L'API se charge ensuite de construire le FormData et d'envoyer le fichier
   * au backend, qui peut le stocker sur Cloudinary ou un service equivalent.
   *
   * Apres succes, on invalide le detail et la liste pour afficher le nouveau
   * logo partout dans l'application.
   */
  async function updateCompanyLogo(id: number, file: File) {
    const result = await updateCompanyLogoApi(id, file)
    if (!result.error) {
      single.invalidate(String(id))
      list.reset()
    }
    return result
  }

  /**
   * Supprime une entreprise.
   *
   * Le commentaire "soft-delete" signifie souvent que le backend marque
   * l'entreprise comme inactive au lieu de la supprimer physiquement.
   *
   * Le store ne decide pas cette strategie: il appelle seulement l'API, puis
   * nettoie ses caches si la suppression a reussi.
   */
  async function deleteCompany(id: number) {
    const result = await deleteCompanyApi(id)
    if (!result.error) {
      single.invalidate(String(id))
      list.reset()
    }
    return result
  }

  // ── Reset global ─────────────────────────────────────────────────────────
  // Cette action remet tout l'etat du store a zero.
  // Utile par exemple apres une deconnexion, un changement de contexte admin,
  // ou quand on veut forcer un rechargement complet.
  function resetAll() {
    list.reset()
    single.reset()
    requests.value = []
  }

  // Tout ce qui est retourne ici devient accessible dans les composants:
  // const companyStore = useCompanyStore()
  //
  // On expose list et single comme deux "namespaces" pour clarifier l'usage:
  // companyStore.list.fetchPage(...)
  // companyStore.single.fetchById(...)
  return {
    // ── Namespace list: etat et actions pour la liste paginee ────────────
    list: {
      // Etat brut de la ressource: idle, loading, data ou error.
      state:        list.state,

      // Computed helpers pour simplifier les conditions dans les composants.
      isLoading:    list.isLoading,
      isError:      list.isError,
      hasData:      list.hasData,

      // Donnees de la page courante et meta-informations de pagination.
      currentItems: list.currentItems,
      meta:         list.meta,
      canGoNext:    list.canGoNext,
      canGoPrev:    list.canGoPrev,

      // Actions de navigation/recherche dans la liste.
      fetchPage:    list.fetchPage,
      nextPage:     list.nextPage,
      prevPage:     list.prevPage,
      goToPage:     list.goToPage,
      search:       list.search,
      reset:        list.reset,
    },

    // ── Namespace single: etat et actions pour une entreprise precise ────
    single: {
      // Etat brut et id actuellement charge.
      state:        single.state,
      currentId:    single.currentId,

      // Computed helpers pour l'affichage.
      isLoading:    single.isLoading,
      isError:      single.isError,
      hasData:      single.hasData,
      item:         single.item,
      errorMessage: single.errorMessage,

      // Actions pour charger, invalider, rafraichir ou vider le detail.
      fetchById:    single.fetchById,
      invalidate:   single.invalidate,
      refresh:      single.refresh,
      reset:        single.reset,
    },

    // ── Actions metier exposees aux composants ───────────────────────────
    // Ces fonctions modifient les donnees cote serveur, puis synchronisent
    // l'etat local du store quand c'est necessaire.
    createCompany,
    updateCompany,
    updateCompanyLogo,
    deleteCompany,
    submitCompanyRequest,

    // Etat et actions specifiques aux demandes d'entreprise.
    requests,
    fetchRequests,
    approveRequest,
    rejectRequest,

    // Remise a zero complete du store.
    resetAll,
  }
})
