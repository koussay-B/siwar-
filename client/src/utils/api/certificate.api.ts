import http from '@utils/http'
import type { CertificateItem } from '@utils/models'

// Re-export du type pour permettre aux autres fichiers de l'importer depuis
// cette API si besoin, sans connaitre directement le fichier models.
export type { CertificateItem }

// Les certificats peuvent renvoyer des erreurs sous plusieurs formes:
// string, tableau de messages, ou objet { message }.
function extractError(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: unknown } }
  const raw = e.response?.data
  if (typeof raw === 'string') return raw
  if (Array.isArray(raw)) return raw.join(' ')
  return (raw as { message?: string })?.message ?? fallback
}

/** Charge les certificats de l'utilisateur connecte. */
export async function getMyCertificatesApi() {
  try {
    const res = await http.get<CertificateItem[]>('/certificate/my')
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to load certificates') }
  }
}

/**
 * Verifie un certificat public grace a son code.
 *
 * Cette methode peut etre utilisee sur une page publique de verification.
 */
export async function getCertificateByCodeApi(code: string) {
  try {
    const res = await http.get<CertificateItem>(`/certificate/verify/${code}`)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Certificate not found') }
  }
}
