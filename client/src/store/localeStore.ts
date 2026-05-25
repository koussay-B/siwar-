import { ref } from 'vue'
import { defineStore } from 'pinia'
import en from '@/i18n/locales/en'
import fr from '@/i18n/locales/fr'
import ar from '@/i18n/locales/ar'

// Langues supportees par l'application.
export type SupportedLocale = 'en' | 'fr' | 'ar'

// Cle localStorage pour memoriser la langue choisie.
const STORAGE_KEY = 'app-lang'

// Liste de validation pour eviter d'accepter une langue inconnue.
const SUPPORTED: SupportedLocale[] = ['en', 'fr', 'ar']

// Dictionnaire complet des messages importes.
const allMessages = { en, fr, ar }

// Detecte la langue initiale:
// 1. preference sauvegardee
// 2. langue du navigateur
// 3. fallback anglais
function detectInitialLocale(): SupportedLocale {
  const saved = localStorage.getItem(STORAGE_KEY) as SupportedLocale | null
  if (saved && SUPPORTED.includes(saved)) return saved
  const browser = navigator.language.slice(0, 2) as SupportedLocale
  return SUPPORTED.includes(browser) ? browser : 'en'
}

// Store de traduction simple, sans librairie i18n externe.
export const useLocaleStore = defineStore('locale', () => {
  const locale = ref<SupportedLocale>(detectInitialLocale())
  const messages = ref<typeof en>(allMessages[locale.value])

  // Applique les attributs HTML des le chargement.
  // dir="rtl" est important pour l'arabe.
  document.documentElement.lang = locale.value
  document.documentElement.dir = locale.value === 'ar' ? 'rtl' : 'ltr'

  /** Change la langue active et persiste le choix. */
  function setLocale(lang: SupportedLocale) {
    locale.value = lang
    messages.value = allMessages[lang]
    localStorage.setItem(STORAGE_KEY, lang)
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }

  /**
   * Fonction de traduction.
   *
   * Exemple: t('nav.home')
   * La cle est separee par "." pour parcourir l'objet de messages.
   */
  function t(key: string, params?: Record<string, string | number>): string {
    const parts = key.split('.')
    let val: unknown = messages.value
    for (const p of parts) val = (val as Record<string, unknown>)?.[p]
    if (typeof val !== 'string') return key
    // Remplace les placeholders du type {name} par params.name.
    if (params) return val.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? `{${k}}`))
    return val
  }

  return { locale, setLocale, t }
})
