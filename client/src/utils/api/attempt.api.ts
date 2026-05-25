import http from '@utils/http'
import type {
  StartAttemptResponse,
  SubmitAttemptResult,
  AttemptResultItem,
  MyCampaignItem,
  MyCampaignDetail,
  AttemptQuestion,
} from '@utils/models'

// Helper commun du fichier: transforme une erreur technique Axios en message
// simple utilisable par les composants Vue.
function extractError(err: unknown, fallback: string): string {
  const e   = err as { response?: { data?: unknown } }
  const raw = e.response?.data

  // On evite d'afficher une enorme reponse HTML/JSON comme message utilisateur.
  // Si la chaine est courte, elle est probablement deja un message lisible.
  if (typeof raw === 'string' && raw.length < 300) return raw
  return fallback
}

// ── GET /api/campaign/my ─────────────────────────────────────────────────────

/**
 * Charge les campagnes visibles par le candidat connecte.
 *
 * Retour standard du projet:
 * { data: valeur | null, error: string | null }
 */
export async function getMyCampaignsApi(): Promise<{ data: MyCampaignItem[] | null; error: string | null }> {
  try {
    const res = await http.get<MyCampaignItem[]>('/campaign/my')
    return { data: res.data, error: null }
  } catch (err) {
    return { data: null, error: extractError(err, 'Failed to load campaigns') }
  }
}

// ── GET /api/campaign/{id}/my-detail ─────────────────────────────────────────

/**
 * Charge le detail candidat d'une campagne precise.
 *
 * campaignId est place dans l'URL avec un template string.
 */
export async function getCampaignDetailApi(
  campaignId: number
): Promise<{ data: MyCampaignDetail | null; error: string | null }> {
  try {
    const res = await http.get<MyCampaignDetail>(`/campaign/${campaignId}/my-detail`)
    return { data: res.data, error: null }
  } catch (err) {
    return { data: null, error: extractError(err, 'Failed to load campaign detail') }
  }
}

// ── POST /api/attempt/start ──────────────────────────────────────────────────

/**
 * Demarre une tentative de questionnaire.
 *
 * Le backend retourne les questions sous forme de string JSON ou de tableau.
 * Le code normalise ce format pour que le reste du frontend recoive toujours
 * AttemptQuestion[].
 */
export async function startAttemptApi(
  campaignId: number,
  questionnaireId?: number
): Promise<{ data: StartAttemptResponse | null; error: string | null }> {
  try {
    // Le type inline de http.post decrit exactement la reponse brute backend.
    // Ensuite, on la transforme en StartAttemptResponse plus pratique.
    const res = await http.post<{
      attemptId:            number
      questions:            string
      questionnaireName:    string
      showTimer:            boolean
      showQuestionScore:    boolean
      durationMinutes:      number | null
      allowNavigationBack:  boolean
      allowTabSwitch:       boolean
      tabSwitchMaxCount:    number
      maxAttempts:          number
      campaignCandidateId:  number
    }>('/attempt/start', {
      campaignId,
      questionnaireId: questionnaireId ?? null,
    })

    // Normalisation: si questions est une chaine JSON, on la parse;
    // sinon on la considere deja comme un tableau.
    const questions: AttemptQuestion[] = typeof res.data.questions === 'string'
      ? JSON.parse(res.data.questions)
      : res.data.questions as unknown as AttemptQuestion[]

    // On reconstruit explicitement l'objet retourne pour controler sa forme.
    return {
      data: {
        attemptId:            res.data.attemptId,
        questions,
        questionnaireName:    res.data.questionnaireName,
        durationMinutes:      res.data.durationMinutes,
        allowNavigationBack:  res.data.allowNavigationBack,
        showTimer:            res.data.showTimer,
        showQuestionScore:    res.data.showQuestionScore,
        allowTabSwitch:       res.data.allowTabSwitch,
        tabSwitchMaxCount:    res.data.tabSwitchMaxCount,
        maxAttempts:          res.data.maxAttempts,
        campaignCandidateId:  res.data.campaignCandidateId,
      },
      error: null,
    }
  } catch (err) {
    return { data: null, error: extractError(err, 'Failed to start attempt') }
  }
}

// ── POST /api/attempt/:id/answer ─────────────────────────────────────────────

/**
 * Sauvegarde la reponse d'une question pendant une tentative.
 *
 * selectedChoiceIds est un tableau car une question peut accepter plusieurs
 * choix selon son type.
 */
export async function submitAnswerApi(
  attemptId:        number,
  questionId:       number,
  selectedChoiceIds: number[],
  timeSpentSeconds: number
): Promise<{ error: string | null }> {
  try {
    await http.post(`/attempt/${attemptId}/answer`, { questionId, selectedChoiceIds, timeSpentSeconds })
    return { error: null }
  } catch (err) {
    return { error: extractError(err, 'Failed to save answer') }
  }
}

// ── POST /api/attempt/:id/submit ─────────────────────────────────────────────

/**
 * Termine officiellement une tentative.
 *
 * Le backend calcule ensuite le score/resultat et retourne SubmitAttemptResult.
 */
export async function submitAttemptApi(
  attemptId: number
): Promise<{ data: SubmitAttemptResult | null; error: string | null }> {
  try {
    const res = await http.post<SubmitAttemptResult>(`/attempt/${attemptId}/submit`)
    return { data: res.data, error: null }
  } catch (err) {
    return { data: null, error: extractError(err, 'Failed to submit attempt') }
  }
}

// ── POST /api/attempt/:id/tab-switch ─────────────────────────────────────────

/**
 * Informe le backend que le candidat a change d'onglet.
 *
 * Particularite: en cas d'erreur on retourne null au lieu d'un message.
 * Cela evite de bloquer l'examen pour une erreur de tracking.
 */
export async function reportTabSwitchApi(attemptId: number): Promise<{ limitReached?: boolean } | null> {
  try {
    const res = await http.post<{ limitReached?: boolean }>(`/attempt/${attemptId}/tab-switch`)
    return res.data
  } catch {
    return null
  }
}

// ── GET /api/attempt/:id/result ──────────────────────────────────────────────

/**
 * Charge le resultat d'une tentative deja soumise.
 */
export async function getAttemptResultApi(
  attemptId: number
): Promise<{ data: AttemptResultItem | null; error: string | null }> {
  try {
    const res = await http.get<AttemptResultItem>(`/attempt/${attemptId}/result`)
    return { data: res.data, error: null }
  } catch (err) {
    return { data: null, error: extractError(err, 'Failed to load results') }
  }
}

// ── POST /api/attempt/:id/generate-report ─────────────────────────────────────

/**
 * Demande au backend de generer un rapport IA pour une tentative.
 *
 * Le resultat contient deux textes optionnels: forces et recommandations.
 */
export async function generateReportApi(
  attemptId: number
): Promise<{ data: { aiStrengths: string | null; aiRecommendations: string | null } | null; error: string | null }> {
  try {
    const res = await http.post<{ aiStrengths: string | null; aiRecommendations: string | null }>(`/attempt/${attemptId}/generate-report`)
    return { data: res.data, error: null }
  } catch (err) {
    return { data: null, error: extractError(err, 'Failed to generate report') }
  }
}
