// Fournisseurs IA supportes par l'application.
export type AiProvider = 'OpenAI' | 'Anthropic' | 'Google' | 'OpenRouter' | 'NVIDIA' | 'Other'

// Modele IA tel qu'il est retourne par le backend.
// apiKeyMasked contient une version cachee de la cle, jamais la vraie cle.
export interface AiModelItem {
  id: number
  name: string
  provider: AiProvider
  modelIdentifier: string
  apiKeyMasked: string
  apiBaseUrl?: string | null
  isDefault: boolean
  isEnabled: boolean
  createdAt: string
  updatedAt?: string | null
}

// Payload envoye pour creer ou modifier un modele IA.
export interface AiModelPayload {
  name: string
  provider: AiProvider
  modelIdentifier: string
  apiKey: string
  apiBaseUrl?: string | null
  isDefault: boolean
  isEnabled: boolean
}

// Payload utilise pour tester une configuration IA.
// modelId est optionnel car on peut tester un modele deja sauvegarde ou un
// formulaire pas encore sauvegarde.
export interface TestAiModelPayload {
  provider: string
  modelIdentifier: string
  apiKey: string
  apiBaseUrl?: string | null
  modelId?: number
}

// Reponse simple du test de modele IA.
export interface TestAiModelResult {
  success: boolean
  message: string
}

// Donnees envoyees au backend pour generer automatiquement des questions.
export interface GenerateQuestionsPayload {
  modelId?: number | null
  count: number
  context: {
    // Contexte metier fourni au modele pour obtenir des questions pertinentes.
    questionnaireTitle: string
    questionnaireDescription?: string | null
    themeId?: number | null
    themeName?: string | null
    language?: string | null
    existingQuestions?: string[]
    difficulty?: string | null
    topics?: string[] | null
    customContext?: string | null
  }
}

// Choix genere par l'IA pour une question.
export interface GeneratedChoiceDto {
  text: string
  isCorrect: boolean
  order: number
}

// Question generee par l'IA avant validation/sauvegarde par l'utilisateur.
export interface GeneratedQuestionDto {
  title: string
  type: 'QCU' | 'QCM' | 'TrueFalse'
  complexity: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert'
  points: number
  timeLimitSeconds?: number | null
  explanation?: string | null
  choices: GeneratedChoiceDto[]
}
