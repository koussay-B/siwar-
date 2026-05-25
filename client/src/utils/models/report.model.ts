// Ligne de tentative dans un rapport de campagne.
export interface CampaignReportAttempt {
  id: number
  candidateId: number
  candidateName: string
  candidateEmail?: string | null
  questionnaireId?: number | null
  questionnaireTitle?: string | null
  attemptNumber: number
  percentage: number
  passed: boolean
  status: string
  startedAt: string
  submittedAt?: string | null
  aiStrengths?: string | null
  aiRecommendations?: string | null
  hasAiReport?: boolean
  hasSubmission?: boolean
  hasAttempt?: boolean
  tabSwitchCount?: number
  blockedByTabSwitch?: boolean
}

// Donnees globales du rapport de campagne.
// attempts detaille chaque tentative; les deux autres champs servent aux KPI.
export interface CampaignReportData {
  attempts: CampaignReportAttempt[]
  groupAverageScore: number
  passRate: number
}
