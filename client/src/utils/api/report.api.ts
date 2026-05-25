import http from '@utils/http'
import type { CampaignReportData } from '@utils/models'

// Convertit une erreur technique en message utilisable par l'UI.
function extractError(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: unknown } }
  const raw = e.response?.data
  return typeof raw === 'string'
    ? raw
    : (raw as { message?: string })?.message ?? fallback
}

/**
 * Charge le rapport complet d'une campagne.
 *
 * Le rapport sert generalement aux pages d'analyse: scores, candidats,
 * statistiques et donnees agreges autour d'une campagne.
 */
export async function getCampaignReportApi(campaignId: number) {
  try {
    const res = await http.get<CampaignReportData>(`/report/campaign/${campaignId}`)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to load campaign report') }
  }
}
