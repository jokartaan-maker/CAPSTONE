import { request } from '../client'
import type {
  SupNotesResponse,
  SupNoteDetailResponse,
  SupNoteActionResponse,
  SupNoteReplyResponse,
} from '../../types/supervisor'
import type { MessageResponse } from '../../types/api'

const BASE = '/supervisor'

export const supNotesApi = {
  index: (params: { team_id?: number; status?: string; priority?: string } = {}) => {
    const qs = new URLSearchParams()
    if (params.team_id)  qs.set('team_id',  String(params.team_id))
    if (params.status)   qs.set('status',   params.status)
    if (params.priority) qs.set('priority', params.priority)
    const q = qs.toString()
    return request<SupNotesResponse>(`${BASE}/notes${q ? `?${q}` : ''}`)
  },

  store: (teamId: number, payload: {
    title: string; body: string; priority?: string
    submission_id?: number | null; task_id?: number | null
  }) =>
    request<SupNoteActionResponse>(`${BASE}/teams/${teamId}/notes`, {
      method: 'POST', body: payload,
    }),

  show: (id: number) =>
    request<SupNoteDetailResponse>(`${BASE}/notes/${id}`),

  update: (id: number, payload: Partial<{
    title: string; body: string; priority: string
    submission_id: number | null; task_id: number | null
  }>) =>
    request<SupNoteActionResponse>(`${BASE}/notes/${id}`, {
      method: 'PATCH', body: payload,
    }),

  destroy: (id: number) =>
    request<MessageResponse>(`${BASE}/notes/${id}`, { method: 'DELETE' }),

  reply: (id: number, body: string) =>
    request<SupNoteReplyResponse>(`${BASE}/notes/${id}/replies`, {
      method: 'POST', body: { body },
    }),

  resolve: (id: number) =>
    request<SupNoteActionResponse>(`${BASE}/notes/${id}/resolve`, { method: 'PATCH' }),

  reopen: (id: number) =>
    request<SupNoteActionResponse>(`${BASE}/notes/${id}/reopen`, { method: 'PATCH' }),
}
