import { request } from '../client'
import type {
  SupSubmissionsResponse,
  SupSubmissionDetailResponse,
  SupSubmissionActionResponse,
} from '../../types/supervisor'

const BASE = '/supervisor'

export const supSubmissionsApi = {
  index: (params: { status?: string; team_id?: number; deadline_id?: number } = {}) => {
    const qs = new URLSearchParams()
    if (params.status)      qs.set('status',      params.status)
    if (params.team_id)     qs.set('team_id',     String(params.team_id))
    if (params.deadline_id) qs.set('deadline_id', String(params.deadline_id))
    const q = qs.toString()
    return request<SupSubmissionsResponse>(`${BASE}/submissions${q ? `?${q}` : ''}`)
  },

  show: (id: number) =>
    request<SupSubmissionDetailResponse>(`${BASE}/submissions/${id}`),

  grade: (id: number, grade: number, feedback?: string) =>
    request<SupSubmissionActionResponse>(`${BASE}/submissions/${id}/grade`, {
      method: 'POST', body: { grade, feedback },
    }),

  returnForRevision: (id: number, reason: string) =>
    request<SupSubmissionActionResponse>(`${BASE}/submissions/${id}/return`, {
      method: 'POST', body: { reason },
    }),
}
