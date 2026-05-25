// Type de question:
// QCU = une seule bonne reponse, QCM = plusieurs, TrueFalse = vrai/faux.
export type QuestionType     = 'QCU' | 'QCM' | 'TrueFalse'

// Niveau de difficulte utilise pour filtrer/organiser les questions.
export type ComplexityLevel  = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert'

// Choix possible pour une question.
export interface QuestionChoice {
  id:           number
  text:         string
  isCorrect:    boolean
  order:        number
  explanation?: string | null
}

// Question complete telle qu'elle est affichee dans la banque de questions.
export interface QuestionItem {
  id:               number
  title:            string
  explanation?:     string | null
  hint?:            string | null
  type:             QuestionType
  complexity:       ComplexityLevel
  timeLimitSeconds?: number | null
  points:           number
  themeId:          number
  companyId:        number
  createdById:      number
  createdAt:        string
  updatedAt?:       string | null
  enable:           boolean
  choices:          QuestionChoice[]
}

// Payloads de creation/mise a jour.

// Choix envoye au backend lors de la creation/update d'une question.
export interface ChoicePayload {
  text:         string
  isCorrect:    boolean
  order:        number
  explanation?: string | null
}

// Donnees necessaires pour creer une question.
export interface CreateQuestionPayload {
  title:            string
  explanation?:     string | null
  hint?:            string | null
  type:             QuestionType
  complexity:       ComplexityLevel
  timeLimitSeconds?: number | null
  points:           number
  themeId:          number
  choices?:         ChoicePayload[]
}

// Pour l'instant, l'update utilise la meme forme que la creation.
export type UpdateQuestionPayload = CreateQuestionPayload
