import http from '@utils/http'
import type { QuestionItem, CreateQuestionPayload, UpdateQuestionPayload } from '@utils/models'

// Helper commun pour transformer les erreurs backend en message affichable.
function extractError(err: unknown, fallback: string): string {
  const e   = err as { response?: { data?: unknown } }
  const raw = e.response?.data
  return typeof raw === 'string'
    ? raw
    : (raw as { message?: string })?.message ?? fallback
}

/** Charge toutes les questions de l'entreprise de l'utilisateur courant. */
export async function getQuestionsApi() {
  try {
    const res = await http.get<QuestionItem[]>('/question')
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to fetch questions') }
  }
}

/** Charge une question precise, avec ses choix et prerequis. */
export async function getQuestionByIdApi(id: number) {
  try {
    const res = await http.get<QuestionItem>(`/question/${id}`)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to fetch question') }
  }
}

/** Charge les questions filtrees par theme. */
export async function getQuestionsByThemeApi(themeId: number) {
  try {
    const res = await http.get<QuestionItem[]>(`/question/theme/${themeId}`)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to fetch questions') }
  }
}

/** Cree une nouvelle question. */
export async function createQuestionApi(payload: CreateQuestionPayload) {
  try {
    const res = await http.post<QuestionItem>('/question', payload)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to create question') }
  }
}

/** Met a jour une question existante. */
export async function updateQuestionApi(id: number, payload: UpdateQuestionPayload) {
  try {
    const res = await http.put<QuestionItem>(`/question/${id}`, payload)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'Failed to update question') }
  }
}

/**
 * Supprime une question.
 *
 * "Soft-delete" signifie souvent que le backend la desactive sans l'effacer
 * definitivement, pour garder l'historique des questionnaires/resultats.
 */
export async function deleteQuestionApi(id: number) {
  try {
    await http.delete(`/question/${id}`)
    return { error: undefined }
  } catch (err) {
    return { error: extractError(err, 'Failed to delete question') }
  }
}
