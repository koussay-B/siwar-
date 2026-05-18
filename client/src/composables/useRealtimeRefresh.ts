import { onMounted, onUnmounted, watch } from 'vue'
import { useNotificationStore, type DataChangedEvent } from '@/store/notificationStore'

interface RealtimeRefreshOptions {
  areas?: string[]
  intervalMs?: number
}

export function useRealtimeRefresh(
  refresh: (event: DataChangedEvent | null) => Promise<void> | void,
  options: RealtimeRefreshOptions = {}
) {
  const notificationStore = useNotificationStore()
  const areas = options.areas ?? []
  const intervalMs = options.intervalMs ?? 0
  let timer: ReturnType<typeof setInterval> | null = null
  let running = false

  const shouldRefresh = (event: DataChangedEvent | null) => {
    if (!event || areas.length === 0) return true
    return areas.includes(event.area) || event.area === 'all'
  }

  const run = async (event: DataChangedEvent | null = null) => {
    if (running) return
    running = true
    try {
      await refresh(event)
    } finally {
      running = false
    }
  }

  const stopWatch = watch(
    () => notificationStore.state.dataChangeVersion,
    () => {
      const event = notificationStore.state.lastDataChange
      if (shouldRefresh(event)) run(event)
    }
  )

  const handleVisibility = () => {
    if (!document.hidden) run(null)
  }

  onMounted(() => {
    document.addEventListener('visibilitychange', handleVisibility)
    if (intervalMs > 0) {
      timer = setInterval(() => run(null), intervalMs)
    }
  })

  onUnmounted(() => {
    stopWatch()
    document.removeEventListener('visibilitychange', handleVisibility)
    if (timer) clearInterval(timer)
  })
}