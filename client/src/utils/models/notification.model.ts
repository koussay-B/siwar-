// Types visuels/metier de notifications.
export type NotificationType = 'Info' | 'Success' | 'Warning' | 'Danger'

// Notification affichee dans la cloche et eventuellement dans le navigateur.
export interface Notification {
    id: number
    title: string
    body: string
    date: string
    received: boolean
    type: NotificationType

    // URL optionnelle ouverte quand l'utilisateur clique sur la notification.
    actionUrl?: string
}
