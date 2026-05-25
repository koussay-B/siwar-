import http from '@utils/http'
import type { ThemeItem } from '@utils/models'

// ─── Payloads ─────────────────────────────────────────────────────────────────

// Donnees necessaires pour creer un theme.
// parentId permet de creer un sous-theme; null/undefined signifie theme racine.
export interface CreateThemePayload {
  name: string
  description?: string | null
  icon?: string | null
  order?: number
  parentId?: number | null
}

// Donnees modifiables sur un theme existant.
export interface UpdateThemePayload {
  name: string
  description?: string | null
  icon?: string | null
  order?: number
  parentId?: number | null
}

// ─── Error helper ─────────────────────────────────────────────────────────────

// Helper pour sortir un message d'erreur lisible de la reponse backend.
function extractError(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: unknown } }
  const raw = e.response?.data
  return typeof raw === 'string'
    ? raw
    : (raw as { message?: string })?.message ?? fallback
}

// ─── API functions ────────────────────────────────────────────────────────────

/** Charge les themes racines avec leurs enfants pour l'entreprise courante. */
export async function getRootThemesApi() {
  try {
    const res = await http.get<ThemeItem[]>('/theme/roots')
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to fetch themes') }
  }
}

/** Charge un theme par son id. */
export async function getThemeByIdApi(id: number) {
  try {
    const res = await http.get<ThemeItem>(`/theme/${id}`)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to fetch theme') }
  }
}

/** Charge uniquement les enfants directs d'un theme. */
export async function getThemeChildrenApi(id: number) {
  try {
    const res = await http.get<ThemeItem[]>(`/theme/${id}/children`)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to fetch subthemes') }
  }
}

/** Cree un theme ou un sous-theme selon la presence de parentId. */
export async function createThemeApi(payload: CreateThemePayload) {
  try {
    const res = await http.post<ThemeItem>('/theme', payload)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to create theme') }
  }
}

/** Met a jour un theme existant. */
export async function updateThemeApi(id: number, payload: UpdateThemePayload) {
  try {
    const res = await http.put<ThemeItem>(`/theme/${id}`, payload)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to update theme') }
  }
}

/** Supprime/desactive un theme cote entreprise. */
export async function deleteThemeApi(id: number) {
  try {
    await http.delete(`/theme/${id}`)
    return { error: undefined }
  } catch (err) {
    return { error: extractError(err, 'Failed to delete theme') }
  }
}

// ─── Admin-only API (cross-company, Admin role) ───────────────────────────────

// Payload admin: contrairement au payload entreprise, companyId est obligatoire
// car l'admin peut creer un theme pour n'importe quelle entreprise.
export interface AdminCreateThemePayload {
  name: string
  description?: string | null
  icon?: string | null
  order?: number
  companyId: number
  parentId?: number | null
}

// Pour l'update admin, on reprend les champs de creation sauf companyId.
export type AdminUpdateThemePayload = Omit<AdminCreateThemePayload, 'companyId'>

/** Charge tous les themes racines de toutes les entreprises. */
export async function getAdminThemesApi() {
  try {
    const res = await http.get<ThemeItem[]>('/theme/admin/all')
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to fetch themes') }
  }
}

/** Permet a l'admin global de creer un theme pour une entreprise precise. */
export async function adminCreateThemeApi(payload: AdminCreateThemePayload) {
  try {
    const res = await http.post<ThemeItem>('/theme/admin', payload)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to create theme') }
  }
}

/** Permet a l'admin global de modifier n'importe quel theme. */
export async function adminUpdateThemeApi(id: number, payload: AdminUpdateThemePayload) {
  try {
    const res = await http.put<ThemeItem>(`/theme/admin/${id}`, payload)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to update theme') }
  }
}

/** Permet a l'admin global de supprimer/desactiver n'importe quel theme. */
export async function adminDeleteThemeApi(id: number) {
  try {
    await http.delete(`/theme/admin/${id}`)
    return { error: undefined }
  } catch (err) {
    return { error: extractError(err, 'Failed to delete theme') }
  }
}
