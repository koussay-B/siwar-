// Barrel file:
// ce fichier re-exporte toutes les APIs pour permettre des imports plus courts.
// Exemple:
// import { loginApi, getCompaniesApi } from '@utils/api'
// au lieu d'importer chaque fichier API separement.
export * from './auth.api'
export * from './company.api'
export * from './user.api'
export * from './theme.api'
export * from './question.api'
export * from './questionnaire.api'
export * from './campaign.api'
export * from './aiModel.api'
export * from './ai.api'
export * from './attempt.api'
export * from './certificate.api'
export * from './stats.api'
export * from './report.api'
export * from './admin.api'
