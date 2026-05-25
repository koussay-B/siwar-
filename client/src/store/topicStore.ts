import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ThemeItem } from '@utils/models'
import {
  getRootThemesApi,
  createThemeApi,
  updateThemeApi,
  deleteThemeApi,
  type CreateThemePayload,
  type UpdateThemePayload,
} from '@utils/api'

/**
 * Store Pinia pour les themes metier, c'est-a-dire les categories de questions.
 *
 * Le nom "topic" evite la confusion avec themeStore, qui gere le theme visuel
 * clair/sombre de l'interface.
 */
export const useTopicStore = defineStore('topic', () => {
  // Etat principal du store.
  const themes = ref<ThemeItem[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  // Nombre total de sous-themes, calcule a partir des enfants de chaque theme.
  const totalSubthemes = computed(() =>
    themes.value.reduce((acc, t) => acc + (t.children?.length ?? 0), 0),
  )

  // Nombre total de questions rattachees aux themes racines charges.
  const totalQuestions = computed(() =>
    themes.value.reduce((acc, t) => acc + (t.questions?.length ?? 0), 0),
  )

  /** Charge tous les themes racines avec leurs enfants. */
  async function fetchThemes() {
    loading.value = true
    error.value = null
    const { data, error: err } = await getRootThemesApi()
    if (err || !data) {
      error.value = err ?? 'Failed to load themes'
    } else {
      themes.value = data
    }
    loading.value = false
  }

  /** Cree un theme racine. */
  async function createTheme(payload: CreateThemePayload) {
    // parentId: null force la creation au niveau racine.
    const { data, error: err } = await createThemeApi({ ...payload, parentId: null })
    if (err || !data) return { data: undefined, error: err ?? 'Failed to create theme' }
    // Mise a jour locale apres succes API.
    themes.value.push({ ...data, children: data.children ?? [] })
    return { data, error: undefined }
  }

  /** Met a jour un theme racine. */
  async function updateTheme(id: number, payload: UpdateThemePayload) {
    const { data, error: err } = await updateThemeApi(id, payload)
    if (err || !data) return { data: undefined, error: err ?? 'Failed to update theme' }
    const idx = themes.value.findIndex(t => t.id === id)
    if (idx !== -1) {
      // On conserve les enfants deja charges pour ne pas les perdre.
      themes.value[idx] = { ...themes.value[idx]!, ...data, children: themes.value[idx]!.children }
    }
    return { data, error: undefined }
  }

  /** Supprime/desactive un theme racine. */
  async function deleteTheme(id: number) {
    const { error: err } = await deleteThemeApi(id)
    if (err) return { error: err }
    themes.value = themes.value.filter(t => t.id !== id)
    return { error: undefined }
  }

  /** Cree un sous-theme sous un theme parent. */
  async function createSubTheme(parentId: number, payload: CreateThemePayload) {
    const { data, error: err } = await createThemeApi({ ...payload, parentId })
    if (err || !data) return { data: undefined, error: err ?? 'Failed to create subtheme' }
    const parent = themes.value.find(t => t.id === parentId)
    if (parent) {
      // Remplacement par un nouveau tableau pour garder une reactivite claire.
      parent.children = [...(parent.children ?? []), { ...data, children: [] }]
    }
    return { data, error: undefined }
  }

  /** Met a jour un sous-theme. */
  async function updateSubTheme(id: number, parentId: number, payload: UpdateThemePayload) {
    const { data, error: err } = await updateThemeApi(id, { ...payload, parentId })
    if (err || !data) return { data: undefined, error: err ?? 'Failed to update subtheme' }
    const parent = themes.value.find(t => t.id === parentId)
    if (parent) {
      const ci = parent.children.findIndex(c => c.id === id)
      if (ci !== -1) parent.children[ci] = { ...data, children: [] }
    }
    return { data, error: undefined }
  }

  /** Supprime/desactive un sous-theme. */
  async function deleteSubTheme(id: number, parentId: number) {
    const { error: err } = await deleteThemeApi(id)
    if (err) return { error: err }
    const parent = themes.value.find(t => t.id === parentId)
    if (parent) {
      parent.children = parent.children.filter(c => c.id !== id)
    }
    return { error: undefined }
  }

  /** Remet le store dans son etat initial. */
  function reset() {
    themes.value = []
    error.value = null
    loading.value = false
  }

  return {
    themes,
    loading,
    error,
    totalSubthemes,
    totalQuestions,
    fetchThemes,
    createTheme,
    updateTheme,
    deleteTheme,
    createSubTheme,
    updateSubTheme,
    deleteSubTheme,
    reset,
  }
})
