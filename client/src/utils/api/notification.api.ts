import http from '@utils/http'
import type { Notification } from '@utils/models/notification.model'

/**
 * Charge toutes les notifications de l'utilisateur connecte.
 */
export async function getNotificationsApi() {
  try {
    const res = await http.get<Notification[]>('/notification')
    return { data: res.data, error: undefined }
  } catch (err: unknown) {
    // Extraction locale de l'erreur: meme idee que extractError, ecrite ici
    // directement car le fichier est tres court.
    const e = err as { response?: { data?: unknown } }
    const raw = e.response?.data
    const error =
      typeof raw === 'string'
        ? raw
        : (raw as { message?: string })?.message ?? 'Failed to fetch notifications'
    return { data: undefined, error }
  }
}

/**
 * Marque une notification comme lue.
 *
 * Pas besoin de data en retour: le succes est represente par error undefined.
 */
export async function markNotificationReadApi(id: number) {
  try {
    await http.patch(`/notification/${id}/read`)
    return { error: undefined }
  } catch (err: unknown) {
    const e = err as { response?: { data?: unknown } }
    const raw = e.response?.data
    const error =
      typeof raw === 'string'
        ? raw
        : (raw as { message?: string })?.message ?? 'Failed to mark notification as read'
    return { error }
  }
}

/** Marque toutes les notifications de l'utilisateur comme lues. */
export async function markAllNotificationsReadApi() {
  try {
    await http.patch('/notification/read-all')
    return { error: undefined }
  } catch (err: unknown) {
    const e = err as { response?: { data?: unknown } }
    const raw = e.response?.data
    const error =
      typeof raw === 'string'
        ? raw
        : (raw as { message?: string })?.message ?? 'Failed to mark all as read'
    return { error }
  }
}
