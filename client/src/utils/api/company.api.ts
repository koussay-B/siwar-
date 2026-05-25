import http from '@utils/http'
import type { Company } from '@utils/models'
import type { PaginationMeta } from '@utils/models'

// ─── Search params ────────────────────────────────────────────────────────────

// Filtres/envoyes en query string pour la liste paginee des entreprises.
// Exemple: /company?pageNumber=1&pageSize=10&search=test
export interface CompanySearchParams {
  pageNumber?: number
  pageSize?: number
  search?: string
  orderBy?: string
  isActive?: boolean
  status?: string
}

// ─── Payloads ─────────────────────────────────────────────────────────────────

// Donnees envoyees pour creer une entreprise directement depuis l'admin.
export interface CreateCompanyPayload {
  name: string
  description?: string
  email?: string
  phone?: string
  website?: string
  address?: string
  logo?: string
  requesterName?: string
  requesterEmail?: string
}

// Donnees envoyees pour modifier une entreprise.
// extends CreateCompanyPayload = on reprend les champs de creation,
// puis on ajoute des options propres a la modification/configuration.
export interface UpdateCompanyPayload extends CreateCompanyPayload {
  allowTabSwitch?: boolean
  defaultMaxAttempts?: number
  inviteEmails?: boolean
}

// Donnees envoyees par une personne qui demande l'inscription de son entreprise.
export interface CompanyRequestPayload {
  name: string
  requesterName: string
  requesterEmail: string
  description?: string
  phone?: string
  website?: string
  address?: string
}

// ─── Error helper ─────────────────────────────────────────────────────────────

// Helper commun du fichier: transforme une erreur Axios/backend en string.
function extractError(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: unknown } }
  const raw = e.response?.data
  return typeof raw === 'string'
    ? raw
    : (raw as { message?: string })?.message ?? fallback
}

// ─── API functions ────────────────────────────────────────────────────────────

/**
 * Charge une page d'entreprises.
 *
 * Les donnees sont dans res.data, mais la pagination est stockee dans les
 * headers x-pagination-*. Le store pagine a besoin de ces meta pour next/prev.
 */
export async function getCompaniesApi(params: CompanySearchParams) {
  try {
    const res = await http.get<Company[]>('/company', { params })
    const meta: PaginationMeta = {
      currentPage: Number(res.headers['x-pagination-page']),
      totalPages:  Number(res.headers['x-pagination-total-pages']),
      pageSize:    Number(res.headers['x-pagination-page-size']),
      totalCount:  Number(res.headers['x-pagination-total-count']),
    }
    return { data: res.data, meta, error: undefined }
  } catch (err) {
    return { data: undefined, meta: undefined, error: extractError(err, 'Failed to fetch companies') }
  }
}

/** Charge une entreprise par son id. */
export async function getCompanyByIdApi(id: string) {
  try {
    const res = await http.get<Company>(`/company/${id}`)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to fetch company') }
  }
}

/** Cree une entreprise directement. */
export async function createCompanyApi(payload: CreateCompanyPayload) {
  try {
    const res = await http.post<Company>('/company', payload)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to create company') }
  }
}

/** Soumet une demande de creation d'entreprise. */
export async function submitCompanyRequestApi(payload: CompanyRequestPayload) {
  try {
    const res = await http.post<Company>('/company/request', payload)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to submit company request') }
  }
}

/**
 * Charge les demandes d'entreprise.
 *
 * Si status est fourni, il est envoye en query string; sinon aucun filtre.
 */
export async function getCompanyRequestsApi(status?: string) {
  try {
    const res = await http.get<Company[]>('/company/requests', {
      params: status ? { status } : undefined,
    })
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to fetch company requests') }
  }
}

/** Approuve une demande d'entreprise. */
export async function approveCompanyRequestApi(id: number) {
  try {
    const res = await http.patch<Company>(`/company/${id}/approve`, {})
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to approve company request') }
  }
}

/** Rejette une demande d'entreprise avec une raison. */
export async function rejectCompanyRequestApi(id: number, reason: string) {
  try {
    const res = await http.patch<Company>(`/company/${id}/reject`, { reason })
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to reject company request') }
  }
}

/** Met a jour une entreprise existante. */
export async function updateCompanyApi(id: number, payload: UpdateCompanyPayload) {
  try {
    const res = await http.put<Company>(`/company/${id}`, payload)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to update company') }
  }
}

/** Supprime/desactive une entreprise. */
export async function deleteCompanyApi(id: number) {
  try {
    await http.delete(`/company/${id}`)
    return { error: undefined }
  } catch (err) {
    return { error: extractError(err, 'Failed to delete company') }
  }
}

// ─── Upload helpers ───────────────────────────────────────────────────────────

/**
 * Envoie une image via l'endpoint upload generique.
 *
 * Technique:
 * FormData est obligatoire pour envoyer un fichier avec multipart/form-data.
 * Le backend retourne ensuite une URL securisee utilisable dans l'interface.
 */
export async function uploadImageApi(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  try {
    const res = await http.post<{ url: string }>('/upload/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return { url: res.data.url, error: undefined }
  } catch (err) {
    return { url: undefined, error: extractError(err, 'Failed to upload image') }
  }
}

/**
 * Met a jour uniquement le logo d'une entreprise.
 *
 * Difference avec uploadImageApi:
 * ici le fichier est envoye directement a la route metier company/:id/logo,
 * donc le backend sait quelle entreprise modifier.
 */
export async function updateCompanyLogoApi(id: number, file: File) {
  const formData = new FormData()
  formData.append('logo', file)
  try {
    const res = await http.patch<{ logoUrl: string }>(`/company/${id}/logo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return { logoUrl: res.data.logoUrl, error: undefined }
  } catch (err) {
    return { logoUrl: undefined, error: extractError(err, 'Failed to update logo') }
  }
}

/** Charge l'entreprise associee a l'utilisateur connecte. */
export async function getMyCompanyApi() {
  try {
    const res = await http.get<Company>('/company/my')
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to load company') }
  }
}
