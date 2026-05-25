import { defineStore } from 'pinia'
import { reactive, computed } from 'vue'
import * as signalR from '@microsoft/signalr'
import type { Notification } from '@utils/models/notification.model'
import { getNotificationsApi, markNotificationReadApi, markAllNotificationsReadApi } from '@utils/api/notification.api'
import { useAuthStore } from './authStore'
import router from '@/router'

// Evenement envoye par SignalR quand une donnee change cote backend.
// Les pages peuvent l'utiliser pour rafraichir seulement les zones concernees.
export interface DataChangedEvent {
  area: string
  action: string
  companyId?: number | null
  campaignId?: number | null
  userId?: number | null
  at?: string
}

// Store responsable des notifications, de la presence en ligne et des signaux
// temps reel envoyes par SignalR.
export const useNotificationStore = defineStore('notification', () => {
  // reactive est pratique ici car l'etat contient plusieurs collections/objets.
  const state = reactive({
    notifications: [] as Notification[],
    onlineUsers: [] as number[],
    dataChangeVersion: 0,
    lastDataChange: null as DataChangedEvent | null,
    loading: false,
    connection: null as signalR.HubConnection | null,
    permissionGranted: false,
  })

  // Nombre de notifications non lues.
  const unreadCount = computed(() =>
    state.notifications.filter(n => !n.received).length
  )

  /** Demande l'autorisation navigateur pour les notifications desktop. */
  async function requestNotificationPermission() {
    if (!('Notification' in window)) return
    if (Notification.permission === 'granted') {
      state.permissionGranted = true
      return
    }
    if (Notification.permission !== 'denied') {
      const result = await Notification.requestPermission()
      state.permissionGranted = result === 'granted'
    }
  }

  /** Affiche une notification native du navigateur si l'autorisation existe. */
  function showBrowserNotification(notification: Notification) {
    if (!state.permissionGranted || !('Notification' in window)) return
    try {
      const n = new globalThis.Notification(notification.title, {
        body: notification.body,
        icon: '/favicon.ico',
      })
      if (notification.actionUrl) {
        n.onclick = () => {
          // Au clic, on ramene l'onglet au premier plan puis on navigue.
          window.focus()
          router.push(notification.actionUrl!)
        }
      }
    } catch {
      // silently ignore
    }
  }

  /** Charge les notifications depuis l'API REST. */
  async function fetchNotifications() {
    state.loading = true
    const { data } = await getNotificationsApi()
    if (data) state.notifications = data
    state.loading = false
  }

  /** Marque une notification comme lue cote serveur puis localement. */
  async function markRead(id: number) {
    await markNotificationReadApi(id)
    const n = state.notifications.find(n => n.id === id)
    if (n) n.received = true
  }

  /** Marque toutes les notifications comme lues. */
  async function markAllRead() {
    await markAllNotificationsReadApi()
    state.notifications.forEach(n => (n.received = true))
  }

  /**
   * Demarre la connexion SignalR.
   *
   * SignalR permet au backend de pousser des notifications en temps reel sans
   * que le frontend fasse du polling permanent.
   */
  async function startSignalR() {
    if (state.connection) return // already connected

    const authStore = useAuthStore()
    const token = authStore.state.token
    if (!token) return

    const baseUrl = (import.meta.env.VITE_API_URL as string)?.replace('/api', '') ?? ''

    // Construction de la connexion au hub presence.
    const connection = new signalR.HubConnectionBuilder()
      .withUrl(`${baseUrl}/hubs/presence`, {
        accessTokenFactory: () => token,
      })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build()

    // Notification directe recue depuis le backend.
    connection.on('ReceiveNotification', (notification: Notification) => {
      state.notifications.unshift(notification)
      showBrowserNotification(notification)
    })
    
    // Liste des utilisateurs actuellement en ligne.
    connection.on('GetOnlineUsers', (userIds: number[]) => {
      state.onlineUsers = userIds
      state.lastDataChange = {
        area: 'presence',
        action: 'online-users-updated',
        at: new Date().toISOString(),
      }
      state.dataChangeVersion += 1
    })

    // Evenement generique: une zone de donnees a change.
    connection.on('DataChanged', (event: DataChangedEvent) => {
      state.lastDataChange = event
      state.dataChangeVersion += 1
    })

    try {
      await connection.start()
      state.connection = connection
      await requestNotificationPermission()
    } catch (err) {
      console.error('[SignalR] Connection error:', err)
    }
  }

  /** Arrete proprement la connexion SignalR. */
  async function stopSignalR() {
    if (state.connection) {
      await state.connection.stop()
      state.connection = null
    }
  }

  return {
    state,
    unreadCount,
    fetchNotifications,
    markRead,
    markAllRead,
    startSignalR,
    stopSignalR,
    requestNotificationPermission,
  }
})
