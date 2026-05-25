// Objet constant qui centralise les roles utilises dans le frontend.
// "as const" force TypeScript a garder les valeurs exactes ('Admin', etc.)
// au lieu de les generaliser en simple string.
export const UserRole = {
    Admin: 'Admin',
    CompanyAdmin: 'CompanyAdmin',
    Formateur: 'Formateur',
    Condidat: 'Condidat',
} as const

// Type derive automatiquement depuis l'objet UserRole.
// Avantage: si on ajoute un role dans UserRole, le type se met a jour aussi.
export type UserRole = typeof UserRole[keyof typeof UserRole]

/**
 * Retourne les classes Tailwind pour colorer un avatar selon le role.
 *
 * Technique:
 * le switch permet d'associer chaque role a une palette precise.
 * Le default protege l'interface si le backend renvoie un role inconnu.
 */
export function getRoleAvatarStyles(role: string | UserRole) {
    switch (role) {
        case UserRole.Admin:
            return 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300'
        case UserRole.CompanyAdmin:
            return 'bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300'
        case UserRole.Formateur:
            return 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300'
        case UserRole.Condidat:
            return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
        default:
            return 'bg-muted text-muted-foreground'
    }
}

/**
 * Retourne les classes Tailwind pour un badge/chip de role.
 *
 * Meme logique que l'avatar, mais avec des couleurs plus legeres pour un petit
 * element d'interface.
 */
export function getRoleChipStyles(role: string | UserRole) {
    switch (role) {
        case UserRole.Admin:
            return 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'
        case UserRole.CompanyAdmin:
            return 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-400'
        case UserRole.Formateur:
            return 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-400'
        case UserRole.Condidat:
            return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
        default:
            return 'bg-muted text-muted-foreground'
    }
}

/**
 * Retourne seulement la couleur du point indicateur.
 *
 * Cette fonction est utile quand le composant affiche deja sa propre forme
 * et a uniquement besoin de la couleur.
 */
export function getRoleDotClass(role: string | UserRole) {
    switch (role) {
        case UserRole.Admin:
            return 'bg-red-500'
        case UserRole.CompanyAdmin:
            return 'bg-sky-500'
        case UserRole.Formateur:
            return 'bg-violet-500'
        case UserRole.Condidat:
            return 'bg-emerald-500'
        default:
            return 'bg-muted-foreground'
    }
}
