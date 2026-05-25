import http from '@utils/http'

// Petit type reutilise pour les graphiques par jour.
export interface DailyCount { date: string; count: number }

// Statistiques visibles par l'admin global.
export interface AdminStats {
  totalUsers: number
  totalCompanies: number
  totalCampaigns: number
  totalQuestionnaires: number
  totalAttempts: number
  avgPassRate: number
  avgScore: number
  attemptStatusCounts: { submitted: number; inProgress: number; timedOut: number; abandoned: number }
  roleDistribution: Record<string, number>
  passRates: { companyName: string; passRate: number }[]
  companyMembers: { companyName: string; condidat: number; formateur: number; companyAdmin: number; total: number }[]
  recentActivity: { type: string; description: string; at: string }[]
  attemptTrend: DailyCount[]
  memberTrend: DailyCount[]
  campaignsPerCompany: { companyName: string; count: number }[] //******* */
  onlineUsersCount: number
}

// Statistiques personnelles du candidat connecte.
export interface CandidatStats {
  totalCampaigns: number
  completedAttempts: number
  certificatesEarned: number
  passRate: number
  avgScore: number
  attemptTrend: DailyCount[]
  scoresByCampaign: { campaignName: string; score: number; passed: boolean; submittedAt: string }[]
  passFailRatio: { passed: number; failed: number }
}

// Statistiques visibles par un formateur.
export interface FormateurStats {
  totalCampaigns: number
  activeCampaigns: number
  totalQuestionnaires: number
  totalCandidates: number
  passRate: number
  avgScore: number
  attemptTrend: DailyCount[]
  attemptStatusCounts: { submitted: number; inProgress: number; timedOut: number; abandoned: number }
  passRateByCampaign: { campaignName: string; passRate: number; invitedCount: number; status: string }[]
  passFailRatio: { passed: number; failed: number }
  onlineUsersCount: number
}

// Statistiques visibles par l'admin d'une entreprise.
export interface CompanyStats {
  totalMembers: number
  totalFormateurs: number
  activeCampaigns: number
  passRate: number
  avgScore: number
  attemptTrend: DailyCount[]
  attemptStatusCounts: { submitted: number; inProgress: number; timedOut: number; abandoned: number }
  passRateByCampaign: { campaignName: string; passRate: number; invitedCount: number; status: string }[]
  roleDistribution: Record<string, number>
  passFailRatio: { passed: number; failed: number }
  onlineUsersCount: number
}

// Periode de filtrage pour l'activite des createurs.
export type CreatorActivityPeriod = 'all' | '30d' | '90d' | '12m'

// Une ligne d'activite: combien de questions/campagnes un utilisateur a creees.
export interface CreatorActivityItem {
  userId: number
  userName: string
  role: 'CompanyAdmin' | 'Formateur' | string
  questionsCount: number
  campaignsCount: number
  totalCount: number
}

// Reponse complete pour le tableau d'activite des createurs.
export interface CompanyCreatorActivityStats {
  period: CreatorActivityPeriod
  items: CreatorActivityItem[]
}

// Gestion d'erreur commune aux endpoints stats.
function extractError(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: unknown } }
  const raw = e.response?.data
  if (typeof raw === 'string') return raw
  return (raw as { message?: string })?.message ?? fallback
}

/** Charge les statistiques du candidat connecte. */
export async function getCandidatStatsApi() {
  try {
    const res = await http.get<CandidatStats>('/stats/candidat')
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to load stats') }
  }
}

/** Charge les statistiques du formateur connecte. */
export async function getFormateurStatsApi() {
  try {
    const res = await http.get<FormateurStats>('/stats/formateur')
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to load stats') }
  }
}

/** Charge les statistiques globales de l'administrateur plateforme. */
export async function getAdminStatsApi() {
  try {
    const res = await http.get<AdminStats>('/stats/admin')
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to load stats') }
  }
}

/** Charge les statistiques de l'entreprise courante. */
export async function getCompanyStatsApi() {
  try {
    const res = await http.get<CompanyStats>('/stats/company')
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to load stats') }
  }
}

/**
 * Charge l'activite des createurs de contenu d'une entreprise.
 *
 * period est envoye en query string: /stats/company/creator-activity?period=30d
 */
export async function getCompanyCreatorActivityStatsApi(period: CreatorActivityPeriod = 'all') {
  try {
    const res = await http.get<CompanyCreatorActivityStats>('/stats/company/creator-activity', {
      params: { period },
    })
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to load creator activity stats') }
  }
}
