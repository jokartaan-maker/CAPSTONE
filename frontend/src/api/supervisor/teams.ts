import { request } from '../client'
import type {
  SupTeamsResponse,
  SupTeamDetailResponse,
  SupTeamActionResponse,
} from '../../types/supervisor'

const BASE = '/supervisor'

export const supTeamsApi = {
  index: (params: { status?: string; search?: string } = {}) => {
    const qs = new URLSearchParams()
    if (params.status) qs.set('status', params.status)
    if (params.search) qs.set('search', params.search)
    const q = qs.toString()
    return request<SupTeamsResponse>(`${BASE}/teams${q ? `?${q}` : ''}`)
  },

  show: (id: number) =>
    request<SupTeamDetailResponse>(`${BASE}/teams/${id}`),

  approve: (id: number) =>
    request<SupTeamActionResponse>(`${BASE}/teams/${id}/approve`, { method: 'POST' }),

  reject: (id: number, reason: string) =>
    request<SupTeamActionResponse>(`${BASE}/teams/${id}/reject`, {
      method: 'POST', body: { reason },
    }),
}
