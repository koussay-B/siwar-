import http from '@utils/http'
import type { GenerateQuestionsPayload, GeneratedQuestionDto } from '@utils/models'

// Transforme l'erreur backend en message simple.
// Beaucoup de fichiers API du projet suivent cette meme convention.
function extractError(err: unknown, fallback: string): string {
  const e   = err as { response?: { data?: unknown } }
  const raw = e.response?.data
  return typeof raw === 'string'
    ? raw
    : (raw as { message?: string })?.message ?? fallback
}

/**
 * Demande au backend/IA de generer des questions.
 *
 * GenerateQuestionsPayload contient les consignes envoyees au modele.
 * GeneratedQuestionDto[] est la liste de questions proposees en retour.
 */
export async function generateQuestionsApi(payload: GenerateQuestionsPayload) {
  try {
    const res = await http.post<GeneratedQuestionDto[]>('/ai/generate-questions', payload)
    return { data: res.data, error: undefined }
  } catch (err) {
    return { data: undefined, error: extractError(err, 'AI generation failed') }
  }
}
