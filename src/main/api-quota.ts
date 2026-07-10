import type { ApiQuotaInfo, LiveProviderId } from '../shared/types'
import { createJsonStore } from './json-store'

const store = createJsonStore<ApiQuotaInfo | null>('api-quota.json', null)
export const API_QUOTA_STORE_PATH = store.filePath

export function getApiQuota(): ApiQuotaInfo | null {
  return store.load()
}

export function setApiQuota(provider: LiveProviderId, limit: number, remaining: number): void {
  store.save({ provider, limit, remaining, updatedAt: new Date().toISOString() })
}
