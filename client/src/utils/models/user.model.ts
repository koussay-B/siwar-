// Utilisateur minimal stocke dans l'authStore apres connexion.
export interface User {
    id?: number
    userName: string
    email: string
    role: string
    isActive?: boolean
    imageUrl?: string | null
    phoneNumber?: string | null
    companyId?: number | null
}

// Ligne utilisateur affichee dans les listes d'administration.
export interface UserListItem {
    id: number
    userName: string
    email: string
    phoneNumber?: string | null
    imageUrl?: string | null
    role: string
    isActive: boolean
    companyId?: number | null
    companyName?: string | null
    companyLogo?: string | null
}

// Payload de modification d'un utilisateur gere par l'admin.
export interface UpdateManagedUserPayload {
    userName: string
    email: string
    role: string
    isActive: boolean
}

// Statistiques associees a un utilisateur.
// Beaucoup de champs sont optionnels car leur presence depend du role consulte.
export interface ManagedUserStats {
    totalAttempts?: number
    passedAttempts?: number
    activeCampaigns?: number
    certificatesEarned?: number
    campaignsCreated?: number
    questionnairesCreated?: number
    totalCandidatesManaged?: number
    employeesCount?: number
    activeUsers?: number
    questionnairesCount?: number
    formateursCount?: number
    totalUsers?: number
    companiesCount?: number
    managementAccounts?: number
}
