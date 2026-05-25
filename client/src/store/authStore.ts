import { defineStore } from 'pinia'
import { reactive, computed } from 'vue'
import type { User, Company } from '@utils/models'
import http from '@utils/http'
import { loginApi } from '@utils/api'

// Forme de l'etat interne du store d'authentification.
interface AuthState {
  user: User | null
  company: Company | null
  token: string | null
  loading: boolean
  error: string | null
}

// Message metier affiche si le backend indique que le compte est desactive.
const ACCOUNT_DISABLED_MESSAGE = 'Votre compte est désactivé, veuillez contacter notre customer service !'

// Recharge la session depuis localStorage au demarrage de l'application.
// Cela permet de rester connecte apres un refresh navigateur.
function loadFromStorage(): Pick<AuthState, 'user' | 'company' | 'token'> {
  return {
    user: JSON.parse(localStorage.getItem('user') || 'null'),
    company: JSON.parse(localStorage.getItem('company') || 'null'),
    token: localStorage.getItem('token'),
  }
}

// Recupere un message d'erreur stocke temporairement par l'intercepteur HTTP
// quand la session expire, puis le supprime pour ne pas l'afficher deux fois.
function loadSessionError() {
  const message = sessionStorage.getItem('auth:error')
  sessionStorage.removeItem('auth:error')
  return message
}

// Store Pinia responsable de la session utilisateur.
export const useAuthStore = defineStore('auth', () => {
  // reactive est utilise ici car l'etat contient plusieurs proprietes liees.
  const state = reactive<AuthState>({
    ...loadFromStorage(),
    loading: false,
    error: loadSessionError(),
  })

  // Computed helpers: ils simplifient les guards, layouts et composants.
  const isAuthenticated = computed(() => !!state.token)
  const isAdmin        = computed(() => state.user?.role === 'Admin')
  const isCompanyAdmin = computed(() => state.user?.role === 'CompanyAdmin')
  const isFormateur    = computed(() => state.user?.role === 'Formateur')
  const isCondidat     = computed(() => state.user?.role === 'Condidat')

  /**
   * Connecte l'utilisateur.
   *
   * Le store appelle loginApi, valide le resultat, puis synchronise l'etat
   * reactive et localStorage.
   */
  async function login(credentials: { username: string; password: string }) {
    state.loading = true
    state.error = null

    const { data, error } = await loginApi(credentials)

    if (error || !data) {
      state.error = error
      state.loading = false
      return { success: false }
    }

    // Protection cote frontend: meme si un token arrive, on bloque un compte inactif.
    if (data.user?.isActive === false) {
      state.error = ACCOUNT_DISABLED_MESSAGE
      state.loading = false
      return { success: false }
    }

    // Mise a jour de l'etat en memoire.
    state.token   = data.token
    state.user    = data.user
    state.company = data.currentCompany

    // Persistance pour survivre au refresh navigateur.
    localStorage.setItem('token',   data.token)
    localStorage.setItem('user',    JSON.stringify(data.user))
    localStorage.setItem('company', JSON.stringify(data.currentCompany))

    state.loading = false
    return { success: true, redirectUrl: data.redirectTo }
  }

  /** Deconnecte l'utilisateur et vide la session locale. */
  function logout() {
    state.user    = null
    state.company = null
    state.token   = null
    state.error   = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    localStorage.removeItem('company')
  }

  /**
   * Recharge l'utilisateur courant depuis le backend (cas de refresh).
   *
   * Utile quand on a encore un token mais pas encore l'objet user en memoire.
   */
  async function getUser() {
    if (!state.token) return null
    try {
      const res = await http.get('/auth/user')
      state.user = res.data
      localStorage.setItem('user', JSON.stringify(res.data))
      return state.user
    } catch {
      logout()
      return null
    }
  }

  /** Efface l'erreur d'authentification affichee dans l'UI. */
  function clearError() {
    state.error = null
  }

  /**
   * Met a jour localement une partie du user(yraja3 juste lhaja eli tbadlt).
   *
   * Exemple: apres modification du profil, on evite de refaire un fetch complet.
   */
  function patchUser(updates: Partial<User>) {
    if (!state.user) return
    Object.assign(state.user, updates)
    localStorage.setItem('user', JSON.stringify(state.user))
  }

  /** Meme principe que patchUser, mais pour l'entreprise courante. */
  function patchCompany(updates: Partial<Company>) {
    if (!state.company) return
    Object.assign(state.company, updates)
    localStorage.setItem('company', JSON.stringify(state.company))
  }

  return {
    state,
    isAuthenticated,
    isAdmin,
    isCompanyAdmin,
    isFormateur,
    isCondidat,
    login,
    logout,
    getUser,
    clearError,
    patchUser,
    patchCompany,
  }
})
