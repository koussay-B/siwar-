import http from '@utils/http'
import type { User, Company } from '@utils/models'

// Payload = donnees envoyees au backend.
// Ici, le formulaire de connexion doit fournir un identifiant et un mot de passe.
export interface LoginPayload {
  username: string
  password: string
}

// Reponse attendue apres une connexion reussie.
// Le token sert a authentifier les prochains appels API.
// redirectTo permet au backend d'indiquer vers quelle page rediriger l'utilisateur.
export interface LoginResponse {
  token: string
  redirectTo: string
  user: User
  currentCompany: Company | null
}

// Type utilise seulement pour l'environnement de developpement.
// Il permet probablement de lister des comptes de test pour se connecter vite.
export interface DevUser {
  id: number
  userName: string
  email: string
  imageUrl?: string | null
  roles: string[]
}

/**
 * Connecte un utilisateur.
 *
 * Technique:
 * - http.post<LoginResponse> indique a TypeScript le format attendu de res.data.
 * - en cas de succes, on retourne { data, error: null }.
 * - en cas d'echec, on extrait un message lisible depuis la reponse backend.
 */
export async function loginApi(payload: LoginPayload) {
  try {
    const res = await http.post<LoginResponse>('/auth/login', payload)
    return { data: res.data, error: null }
  } catch (err: unknown) {
    // Axios place souvent les erreurs serveur dans err.response.data.
    // Comme err est unknown, on fait un cast prudent vers la forme minimale utile.
    const e = err as { response?: { data?: unknown } }
    const raw = e.response?.data

    // Le backend peut renvoyer soit une chaine directe, soit un objet { message }.
    // Si aucun format connu n'est trouve, on utilise le message par defaut.
    const error = typeof raw === 'string' ? raw : (raw as { message?: string })?.message ?? 'Login failed'
    return { data: null, error }
  }
}

/**
 * Recupere les utilisateurs de developpement.
 *
 * Cette route est separee de la connexion normale: elle sert surtout aux outils
 * internes ou aux environnements de demo/test.
 */
export async function getDevUsersApi() {
  try {
    const res = await http.get<DevUser[]>('/auth/dev/users')
    return { data: res.data, error: null }
  } catch (err: unknown) {
    // Meme strategie d'erreur que loginApi pour garder un format de retour stable.
    const e = err as { response?: { data?: unknown } }
    const raw = e.response?.data
    const error = typeof raw === 'string' ? raw : (raw as { message?: string })?.message ?? 'Failed to fetch users'
    return { data: null, error }
  }
}
