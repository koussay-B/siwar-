import http from '@utils/http'
import type { PaginationMeta, UserListItem, UpdateManagedUserPayload, ManagedUserStats } from '@utils/models'

// Filtres acceptes par la liste paginee des utilisateurs.
export interface UserSearchParams {
  pageNumber?: number
  pageSize?: number
  search?: string
  role?: string
  includeCompany?: boolean
  orderBy?: string
}

// Donnees envoyees pour inviter/creer un utilisateur.
export interface InviteUserPayload {
  userName: string
  email: string
  role: string
  companyId?: number
}

// Payload specifique a la modification d'un candidat dans une entreprise.
export interface UpdateCompanyCandidatePayload {
  userName: string
  email: string
  isActive: boolean
}

// ─── Error helper ─────────────────────────────────────────────────────────────

// Les APIs utilisateurs peuvent renvoyer un message string, un tableau de
// validations, ou un objet { message }. Ce helper couvre ces trois cas.
function extractError(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: unknown } }
  const raw = e.response?.data
  if (typeof raw === 'string') return raw
  if (Array.isArray(raw)) return raw.join(' ')
  return (raw as { message?: string })?.message ?? fallback
}

// ─── API functions ────────────────────────────────────────────────────────────

/**
 * Charge une page d'utilisateurs.
 *
 * Les meta de pagination ne viennent pas du body mais des headers HTTP
 * x-pagination-*. On les convertit en nombres pour le store pagine.
 */
export async function getUsersApi(params: UserSearchParams) {
  try {
    const res = await http.get<UserListItem[]>('/users', { params })
    const meta: PaginationMeta = {
      currentPage: Number(res.headers['x-pagination-page']),
      totalPages:  Number(res.headers['x-pagination-total-pages']),
      pageSize:    Number(res.headers['x-pagination-page-size']),
      totalCount:  Number(res.headers['x-pagination-total-count']),
    }
    return { data: res.data, meta, error: undefined }
  } catch (err) {
    return { data: undefined, meta: undefined, error: extractError(err, 'Failed to fetch users') }
  }
}

/** Charge un utilisateur precis par son id. */
export async function getUserByIdApi(id: string) {
  try {
    const res = await http.get<UserListItem>(`/users/${id}`)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to fetch user') }
  }
}

/** Invite un nouvel utilisateur. */
export async function inviteUserApi(payload: InviteUserPayload) {
  try {
    const res = await http.post<UserListItem>('/users/invite', payload)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to invite user') }
  }
}

// ── My-account mutations ───────────────────────────────────────────────────

/** Met a jour le profil du compte connecte. */
export async function updateMyProfileApi(payload: { userName: string; email: string }) {
  try {
    const res = await http.patch<UserListItem>('/users/me/profile', payload)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to update profile') }
  }
}

/** Met a jour l'avatar du compte connecte. */
export async function updateMyAvatarApi(imageUrl: string) {
  try {
    const res = await http.patch<{ imageUrl: string }>('/users/me/avatar', { imageUrl })
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to update avatar') }
  }
}

/** Change le mot de passe du compte connecte. */
export async function changeMyPasswordApi(payload: { currentPassword: string; newPassword: string }) {
  try {
    const res = await http.patch<{ message: string }>('/users/me/password', payload)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to change password') }
  }
}

/** Charge les statistiques d'un utilisateur gere par un admin/formateur. */
export async function getUserStatsApi(id: number) {
  try {
    const res = await http.get<ManagedUserStats>(`/users/${id}/stats`)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to fetch user stats') }
  }
}

/** Met a jour un utilisateur gere depuis l'administration. */
export async function updateManagedUserApi(id: number, payload: UpdateManagedUserPayload) {
  try {
    const res = await http.patch<UserListItem>(`/users/${id}`, payload)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to update user') }
  }
}

/** Met a jour un candidat rattache a l'entreprise courante. */
export async function updateCompanyCandidateApi(id: number, payload: UpdateCompanyCandidatePayload) {
  try {
    const res = await http.patch<UserListItem>(`/users/company-candidates/${id}`, payload)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to update candidate') }
  }
}

/** Reinitialise le mot de passe d'un utilisateur gere. */
export async function resetManagedUserPasswordApi(id: number) {
  try {
    const res = await http.post<{ message: string }>(`/users/${id}/reset-password`)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to reset password') }
  }
}

/** Supprime/desactive un utilisateur gere. */
export async function deleteManagedUserApi(id: number) {
  try {
    await http.delete(`/users/${id}`)
    return { error: undefined }
  } catch (err) {
    return { error: extractError(err, 'Failed to delete user') }
  }
}
