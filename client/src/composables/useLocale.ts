import { computed } from 'vue'
import { useLocaleStore } from '@/store/localeStore'

/**
 * Composable de confort autour de localeStore.
 *
 * Les composants peuvent importer useLocale() au lieu d'appeler directement
 * useLocaleStore(), ce qui donne une API plus petite: t, locale, isRtl, setLocale.
 */
export function useLocale() {
  const store = useLocaleStore()
  return {
    // Fonction de traduction.
    t: store.t,

    // Computed pour garder la reactivite dans les composants.
    locale: computed(() => store.locale),

    // Utile pour adapter les layouts aux langues de droite a gauche.
    isRtl: computed(() => store.locale === 'ar'),
    setLocale: store.setLocale,
  }
}
