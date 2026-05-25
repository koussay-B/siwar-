import { onMounted, onUnmounted, watch } from 'vue'
import { useNotificationStore, type DataChangedEvent } from '@/store/notificationStore'

// Options du composable:
// - areas limite le refresh a certaines zones metier.
// - intervalMs ajoute un refresh periodique en plus du temps reel.
interface RealtimeRefreshOptions {
  areas?: string[]
  intervalMs?: number
}

/**
 * Rafraichit une page quand SignalR signale un changement de donnees.
 *
 * Ce composable combine trois sources:
 * - evenement temps reel depuis notificationStore.dataChangeVersion
 * - retour de l'onglet au premier plan
 * - intervalle optionnel
 */
export function useRealtimeRefresh(
  refresh: (event: DataChangedEvent | null) => Promise<void> | void,
  options: RealtimeRefreshOptions = {}
) {
  const notificationStore = useNotificationStore()
  const areas = options.areas ?? []
  const intervalMs = options.intervalMs ?? 0
  let timer: ReturnType<typeof setInterval> | null = null

  // Verrou simple pour eviter deux refresh simultanes.
  let running = false

  // Decide si l'evenement concerne cette page.
  const shouldRefresh = (event: DataChangedEvent | null) => {
    if (!event || areas.length === 0) return true
    return areas.includes(event.area) || event.area === 'all'
  }

  // Execute le refresh en protegeant contre les appels concurrents.
  const run = async (event: DataChangedEvent | null = null) => {
    if (running) return
    running = true
    try {
      await refresh(event)
    } finally {
      running = false
    }
  }

  // Watch sur un compteur version: chaque increment signifie "des donnees ont change".
  const stopWatch = watch(
    () => notificationStore.state.dataChangeVersion,
    () => {
      const event = notificationStore.state.lastDataChange
      if (shouldRefresh(event)) run(event)
    }
  )

  // Quand l'utilisateur revient sur l'onglet, on rafraichit pour eviter une page stale.
  const handleVisibility = () => {
    if (!document.hidden) run(null)
  }

  // Branche les listeners au montage du composant.
  onMounted(() => {
    document.addEventListener('visibilitychange', handleVisibility)
    if (intervalMs > 0) {
      timer = setInterval(() => run(null), intervalMs)
    }
  })

  // Nettoie les listeners/timers pour eviter les fuites memoire.
  onUnmounted(() => {
    stopWatch()
    document.removeEventListener('visibilitychange', handleVisibility)
    if (timer) clearInterval(timer)
  })
}
