import http from '@utils/http'

function extractError(err: unknown, fallback: string): string {
  const e   = err as { response?: { data?: unknown } }
  const raw = e.response?.data
  return typeof raw === 'string' ? raw : fallback
}

export interface PlatformSettingsPayload {
  platformName: string
  lang: string
  maintenance: boolean
  publicRegistration: boolean
  emailVerification: boolean
  defaultRole: string
  maxAttempts: number
  sessionTimeout: string
  jwtExpiry: string
  forceHttps: boolean
  allowTabSwitch: boolean
  inviteEmails: boolean
  resultEmails: boolean
  reminderEmails: boolean
  adminDigest: boolean
}

export async function getPlatformSettingsApi(): Promise<{ data?: PlatformSettingsPayload; error?: string }> {
  try {
    const res = await http.get<PlatformSettingsPayload>('/admin/settings')
    return { data: res.data }
  } catch (err) {
    return { error: extractError(err, 'Failed to load settings') }
  }
}

export async function updatePlatformSettingsApi(payload: PlatformSettingsPayload): Promise<{ data?: PlatformSettingsPayload; error?: string }> {
  try {
    const res = await http.put<PlatformSettingsPayload>('/admin/settings', payload)
    return { data: res.data }
  } catch (err) {
    return { error: extractError(err, 'Failed to save settings') }
  }
}

export async function resetAttemptsApi(): Promise<{ affected?: number; error?: string }> {
  try {
    const res = await http.post<{ affected: number }>('/admin/reset-attempts')
    return { affected: res.data.affected }
  } catch (err) {
    return { error: extractError(err, 'Failed to reset attempts') }
  }
}

export async function archiveCampaignsApi(): Promise<{ affected?: number; error?: string }> {
  try {
    const res = await http.post<{ affected: number }>('/admin/archive-campaigns')
    return { affected: res.data.affected }
  } catch (err) {
    return { error: extractError(err, 'Failed to archive campaigns') }
  }
}

export async function wipeAllApi(): Promise<{ error?: string }> {
  try {
    await http.post('/admin/wipe')
    return {}
  } catch (err) {
    return { error: extractError(err, 'Failed to wipe data') }
  }
}
