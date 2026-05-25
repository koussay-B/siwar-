// Theme = categorie de questions.
// Le modele est recursif: un ThemeItem peut contenir des enfants ThemeItem[].
export interface ThemeItem {
  id: number
  name: string
  description?: string | null
  icon?: string | null
  order: number
  parentId?: number | null
  companyId: number
  createdById: number

  // Sous-themes directement rattaches a ce theme.
  children: ThemeItem[]

  // Liste minimale des questions rattachees, souvent utilisee pour compter.
  questions?: { id: number }[]
  createdAt: string
  updatedAt?: string | null
  enable: boolean
}
