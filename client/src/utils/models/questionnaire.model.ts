import type { QuestionItem } from './question.model'

// Cycle de vie d'un questionnaire.
export type QuestionnaireStatus = 'Draft' | 'Published' | 'Archived'

// Relation entre un questionnaire et une question.
// Elle porte des infos propres au questionnaire: ordre, poids, obligatoire.
export interface QuestionnaireQuestionItem {
  id:              number
  questionnaireId: number
  questionId:      number
  order:           number
  weight:          number
  isMandatory:     boolean
  poolGroup?:      number | null
  question?:       QuestionItem
}

// Questionnaire complet avec ses questions rattachees.
export interface QuestionnaireItem {
  id:                     number
  title:                  string
  description?:           string | null
  instructions?:          string | null
  coverImageUrl?:         string | null
  status:                 QuestionnaireStatus
  companyId:              number
  createdById:            number
  createdAt:              string
  updatedAt?:             string | null
  questionnaireQuestions: QuestionnaireQuestionItem[]
  isUsedInActiveCampaign?: boolean
}

// Payloads de creation/mise a jour.

// Donnees principales pour creer un questionnaire.
export interface CreateQuestionnairePayload {
  title:         string
  description?:  string | null
  instructions?: string | null
  coverImageUrl?: string | null
}

// La mise a jour ne permet ici que title et description.
export type UpdateQuestionnairePayload = Pick<CreateQuestionnairePayload, 'title' | 'description'>

// Payload pour ajouter une question existante dans un questionnaire.
export interface AddQuestionToQuestionnairePayload {
  questionId:   number
  order:        number
  weight?:      number
  isMandatory?: boolean
  poolGroup?:   number | null
}
