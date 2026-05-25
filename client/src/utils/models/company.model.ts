// Cycle de validation d'une entreprise.
export type CompanyStatus = 'Pending' | 'Approved' | 'Rejected'

// Entreprise telle qu'elle est manipulee cote frontend.
export interface Company {
    id: number
    name: string
    logo?: string | null
    description?: string | null
    email?: string | null
    phone?: string | null
    website?: string | null
    address?: string | null
    requesterName?: string | null
    requesterEmail?: string | null

    // Champs de workflow admin: validation/rejet de la demande.
    status: CompanyStatus
    rejectionReason?: string | null
    reviewedAt?: string | null
    reviewedByUserId?: number | null

    // Parametres d'execution des tests par defaut pour l'entreprise.
    isActive: boolean
    allowTabSwitch: boolean
    defaultMaxAttempts: number
    inviteEmails: boolean
    createdAt: string
    updatedAt?: string | null
}
