// Fichier de compatibilite.
//
// Deprecated = ancien point d'import garde pour ne pas casser les vieux fichiers.
// Nouveau code recommande:
// import type { User, Company } from '@utils/models'
// ou
// import type { User, Company } from '@utils'
export type { User, Company, ApiResponse, NotificationType, Notification } from './models'
