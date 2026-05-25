// Statuts possibles d'une campagne.
export type CampaignStatus = 'Draft' | 'Scheduled' | 'Active' | 'Closed' | 'Archived'

// Strategie de calcul du score global.
export type ScoringMode    = 'SumWeighted' | 'Average' | 'Percentage'

// Questionnaire rattache a une campagne, avec ordre et obligation.
export interface CampaignQuestionnaireItem {
  id:                 number
  questionnaireId:    number
  questionnaireTitle: string
  order:              number
  label?:             string | null
  isRequired:         boolean
}

// Campagne complete affichee dans les listes/detail.
export interface CampaignItem {
  id:                      number
  name:                    string
  description?:            string | null
  status:                  CampaignStatus
  availableFrom:           string
  availableUntil:          string
  allowedTimeSlots?:       string | null
  sendInviteEmail:         boolean
  reminderHoursBefore?:    number | null
  companyId:               number
  createdById:             number
  themeId?:                number | null
  questionnairesCount:     number
  createdAt:               string
  updatedAt?:              string | null

  // Parametres d'execution du test.
  passingScorePercent:         number
  scoringMode:                 ScoringMode
  allowPartialScore:           boolean
  globalDurationMinutes?:      number | null
  showTimer:                   boolean
  allowNavigationBack:         boolean
  randomizeQuestions:          boolean
  randomizeChoices:            boolean
  showQuestionScore:           boolean
  showCorrectAfterEach:        boolean
  showResultsImmediately:      boolean
  allowTabSwitch:              boolean
  tabSwitchMaxCount?:          number | null
  maxAttempts:                 number
  cooldownBetweenAttemptsMinutes?: number | null

  // Compteurs denormalises pour afficher rapidement des statistiques.
  invitedCount:   number
  completedCount: number
  passedCount:    number
}

// Donnees envoyees a la creation d'une campagne.
export interface CreateCampaignPayload {
  name:                           string
  description?:                   string | null
  status?:                        CampaignStatus
  availableFrom:                  string
  availableUntil:                 string
  themeId?:                       number | null
  sendInviteEmail?:               boolean
  reminderHoursBefore?:           number | null

  // Parametres optionnels du test.
  passingScorePercent?:               number
  scoringMode?:                       ScoringMode
  allowPartialScore?:                 boolean
  globalDurationMinutes?:             number | null
  showTimer?:                         boolean
  allowNavigationBack?:               boolean
  randomizeQuestions?:                boolean
  randomizeChoices?:                  boolean
  showQuestionScore?:                 boolean
  showCorrectAfterEach?:              boolean
  showResultsImmediately?:            boolean
  allowTabSwitch?:                    boolean
  tabSwitchMaxCount?:                 number | null
  maxAttempts?:                       number
  cooldownBetweenAttemptsMinutes?:    number | null

  campaignQuestionnaires?: {
    questionnaireId: number
    label?:          string | null
    isRequired?:     boolean
    order?:          number
  }[]
}

// En update, tous les champs de creation deviennent optionnels.
export type UpdateCampaignPayload = Partial<CreateCampaignPayload>

// Payload pour ajouter un questionnaire a une campagne.
export interface AddCampaignQuestionnairePayload {
  questionnaireId: number
  label?:          string | null
  isRequired?:     boolean
}

// Payload pour reordonner les questionnaires d'une campagne.
export interface ReorderCampaignQuestionnairesPayload {
  items: { questionnaireId: number; order: number }[]
}

// Statut d'un candidat dans une campagne.
export type CampaignCandidateStatus = 'Invited' | 'InProgress' | 'Completed' | 'Expired' | 'Withdrawn'

// Candidat deja invite a une campagne.
export interface CampaignCandidateItem {
  campaignCandidateId: number
  candidateId:         number
  candidateName:       string
  candidateEmail:      string
  candidateImageUrl?:  string | null
  status:              CampaignCandidateStatus
  invitedAt:           string
}

// Candidat disponible pour invitation.
export interface AvailableCandidateItem {
  id:         number
  userName:   string
  email:      string
  imageUrl?:  string | null
}
