// Modeles lies au passage d'un test par un candidat.

// Choix minimal affiche pendant une tentative.
export interface AttemptChoice {
  id:   number
  text: string
}

// Question telle qu'elle est envoyee au candidat pendant le test.
export interface AttemptQuestion {
  questionId:        number
  title:             string
  explanation?:      string | null
  hint?:             string | null
  type:              'QCU' | 'QCM' | 'TrueFalse'
  complexity?:       string
  points?:           number
  weight?:           number
  order:             number
  choices:           AttemptChoice[]
  timeLimitSeconds?: number | null
}

// Reponse du backend quand une tentative demarre.
export interface StartAttemptResponse {
  attemptId:            number
  questions:            AttemptQuestion[]   // parsed from JSON snapshot
  questionnaireName?:   string
  durationMinutes?:     number | null
  allowNavigationBack:  boolean
  showTimer:            boolean
  showQuestionScore:    boolean
  allowTabSwitch:       boolean
  tabSwitchMaxCount:    number
  maxAttempts?:         number
  campaignCandidateId?: number
}

// Raison d'arret automatique ou manuel d'un test.
export type TerminationReason = 'TimerExpired' | 'TabSwitchLimit' | 'UserQuit'

// Resultat immediat apres soumission d'une tentative.
export interface SubmitAttemptResult {
  rawScore:         number
  maxPossibleScore: number
  percentage:       number
  passed:           boolean
  campaignPassed:   boolean
  campaignId:       number
}

// Rapport optionnel enrichi, parfois genere par IA.
export interface AttemptReport {
  themeScores?:       Record<string, number>
  aiRecommendations?: string | null
  aiStrengths?:       string | null
  campaignPercentile?: number | null
  groupAverageScore?:  number | null
}

// Resultat complet affiche sur l'ecran de resultat candidat.
export interface AttemptResultItem {
  id:                   number
  campaignId:           number
  questionnaireId?:     number | null
  questionnaireName?:   string | null
  campaignCandidateId?: number | null
  rawScore:             number
  maxPossibleScore:     number
  percentage:           number
  passed:               boolean
  startedAt:            string
  submittedAt?:         string | null
  status:               string
  tabSwitchCount?:      number
  report?:              AttemptReport | null
  remainingAttempts?:   number    // -1 = unlimited, 0 = no more, N = N left
  maxAttempts?:         number
}

// Donnees pour la liste des campagnes visibles par un candidat.

// Element court de campagne dans la page "mes tests".
export interface MyCampaignItem {
  campaignId:          number
  name:                string
  startDate:           string
  endDate:             string
  status:              string   // CampaignStatus
  candidateStatus:     string   // CampaignCandidateStatus
  testStatus:          string
  lastAttemptStatus?:  string | null
  passed:              boolean
  questionnairesCount: number
}

// Questionnaire d'une campagne cote candidat, avec l'etat de ses tentatives.
export interface CampaignQuestionnaireForCandidate {
  questionnaireId:   number
  title:             string
  label?:            string | null
  isRequired:        boolean
  order:             number
  questionCount:     number
  durationMinutes?:  number | null
  passingScore:      number
  attemptStatus:     string   // NotStarted | InProgress | Submitted | TimedOut | Abandoned
  attemptId?:        number | null
  score?:            number | null
  passed?:           boolean | null
  maxAttempts:       number   // -1 = unlimited
  attemptsUsed:      number
  remainingAttempts: number   // -1 = unlimited, 0 = none left
}

// Detail d'une campagne candidat, incluant les questionnaires a passer.
export interface MyCampaignDetail {
  campaignId:      number
  name:            string
  description:     string
  startDate:       string
  endDate:         string
  status:          string
  candidateStatus: string
  questionnaires:  CampaignQuestionnaireForCandidate[]
}

// Certificat obtenu apres reussite d'une campagne/test.

export interface CertificateItem {
  id:              number
  campaignId:      number
  campaignName:    string
  companyName:     string
  percentage:      number
  issuedAt:        string
  certificateCode: string
  candidateName:   string
}
