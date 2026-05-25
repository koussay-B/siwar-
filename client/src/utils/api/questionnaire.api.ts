import http from '@utils/http'
import type {
  QuestionnaireItem,
  CreateQuestionnairePayload,
  UpdateQuestionnairePayload,
  AddQuestionToQuestionnairePayload,
} from '@utils/models'

// Normalise les erreurs backend pour les composants.
function extractError(err: unknown, fallback: string): string {
  const e   = err as { response?: { data?: unknown } }
  const raw = e.response?.data
  return typeof raw === 'string'
    ? raw
    : (raw as { message?: string })?.message ?? fallback
}

/** Charge tous les questionnaires de l'entreprise courante. */
export async function getQuestionnairesApi() {
  try {
    const res = await http.get<QuestionnaireItem[]>('/questionnaire')
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to fetch questionnaires') }
  }
}

/** Charge un questionnaire avec toute sa hierarchie de questions. */
export async function getQuestionnaireByIdApi(id: number) {
  try {
    const res = await http.get<QuestionnaireItem>(`/questionnaire/${id}`)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to fetch questionnaire') }
  }
}

/** Cree un nouveau questionnaire. */
export async function createQuestionnaireApi(payload: CreateQuestionnairePayload) {
  try {
    const res = await http.post<QuestionnaireItem>('/questionnaire', payload)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to create questionnaire') }
  }
}

/** Met a jour les parametres principaux d'un questionnaire. */
export async function updateQuestionnaireApi(id: number, payload: UpdateQuestionnairePayload) {
  try {
    const res = await http.put<QuestionnaireItem>(`/questionnaire/${id}`, payload)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to update questionnaire') }
  }
}

/** Publie un questionnaire pour le rendre utilisable dans les campagnes. */
export async function publishQuestionnaireApi(id: number) {
  try {
    const res = await http.put<QuestionnaireItem>(`/questionnaire/${id}/publish`, {})
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to publish questionnaire') }
  }
}

/**
 * Ajoute une ou plusieurs questions existantes a un questionnaire.
 *
 * Technique:
 * le parametre accepte soit un objet, soit un tableau.
 * Array.isArray normalise toujours en tableau avant l'envoi au backend.
 */
export async function addQuestionToQuestionnaireApi(
  questionnaireId: number,
  payload: AddQuestionToQuestionnairePayload | AddQuestionToQuestionnairePayload[],
) {
  try {
    const body = Array.isArray(payload) ? payload : [payload]
    const res = await http.post<QuestionnaireItem>(
      `/questionnaire/${questionnaireId}/questions`,
      body,
    )
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to add question') }
  }
}

/** Retire une question d'un questionnaire. */
export async function removeQuestionFromQuestionnaireApi(questionnaireId: number, questionId: number) {
  try {
    const res = await http.delete<QuestionnaireItem>(`/questionnaire/${questionnaireId}/questions/${questionId}`)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to remove question') }
  }
}

/**
 * Supprime un questionnaire.
 *
 * Le backend peut refuser si le questionnaire est utilise par une campagne active.
 */
export async function deleteQuestionnaireApi(id: number) {
  try {
    await http.delete(`/questionnaire/${id}`)
    return { error: undefined }
  } catch (err) {
    return { error: extractError(err, 'Failed to delete questionnaire') }
  }
}
