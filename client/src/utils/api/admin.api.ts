import http from '@utils/http'

// Normalise les erreurs venant du backend pour que les composants affichent
// toujours une chaine simple au lieu de manipuler l'objet Axios complet.
function extractError(err: unknown, fallback: string): string {
  const e   = err as { response?: { data?: unknown } }
  const raw = e.response?.data
  return typeof raw === 'string' ? raw : fallback
}

// Payload des parametres globaux de la plateforme.
// Ce type sert a la fois pour lire les settings et pour les sauvegarder.
export interface PlatformSettingsPayload {
  platformName: string
  lang: string
  maintenance: boolean
  publicRegistration: boolean
  emailVerification: boolean
  defaultRole: string
  maxAttempts: number
  sessionTimeout: string
  jwtExpiry: string
  forceHttps: boolean
  allowTabSwitch: boolean
  inviteEmails: boolean
  resultEmails: boolean
  reminderEmails: boolean
  adminDigest: boolean
}

/**
 * Charge la configuration globale de la plateforme.
 * Reserve en general a l'admin.
 */
export async function getPlatformSettingsApi(): Promise<{ data?: PlatformSettingsPayload; error?: string }> {
  try {
    const res = await http.get<PlatformSettingsPayload>('/admin/settings')
    return { data: res.data }
  } catch (err) {
    return { error: extractError(err, 'Failed to load settings') }
  }
}

/**
 * Sauvegarde la configuration globale.
 *
 * PUT est utilise car on remplace l'ensemble des settings avec le payload recu.
 */
export async function updatePlatformSettingsApi(payload: PlatformSettingsPayload): Promise<{ data?: PlatformSettingsPayload; error?: string }> {
  try {
    const res = await http.put<PlatformSettingsPayload>('/admin/settings', payload)
    return { data: res.data }
  } catch (err) {
    return { error: extractError(err, 'Failed to save settings') }
  }
}

/**
 * Reinitialise les tentatives.
 *
 * affected indique combien de lignes/elements le backend a modifies.
 */
export async function resetAttemptsApi(): Promise<{ affected?: number; error?: string }> {
  try {
    const res = await http.post<{ affected: number }>('/admin/reset-attempts')
    return { affected: res.data.affected }
  } catch (err) {
    return { error: extractError(err, 'Failed to reset attempts') }
  }
}

/**
 * Archive les campagnes selon la logique definie cote backend.
 */
export async function archiveCampaignsApi(): Promise<{ affected?: number; error?: string }> {
  try {
    const res = await http.post<{ affected: number }>('/admin/archive-campaigns')
    return { affected: res.data.affected }
  } catch (err) {
    return { error: extractError(err, 'Failed to archive campaigns') }
  }
}

/**
 * Action dangereuse: demande au backend d'effacer les donnees.
 *
 * Le frontend ne fait ici qu'appeler la route; les vraies protections doivent
 * etre dans le backend (authentification, role admin, confirmations, etc.).
 */
export async function wipeAllApi(): Promise<{ error?: string }> {
  try {
    await http.post('/admin/wipe')
    return {}
  } catch (err) {
    return { error: extractError(err, 'Failed to wipe data') }
  }
}
