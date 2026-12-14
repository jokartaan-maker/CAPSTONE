import { request } from '../client'
import type { SupTasksResponse, SupTaskActionResponse } from '../../types/supervisor'
import type { MessageResponse } from '../../types/api'

const BASE = '/supervisor'

export const supTasksApi = {
  index: (teamId: number, params: { status?: string; assignee?: string; created?: string } = {}) => {
    const qs = new URLSearchParams()
    if (params.status)   qs.set('status',   params.status)
    if (params.assignee) qs.set('assignee', params.assignee)
    if (params.created)  qs.set('created',  params.created)
    const q = qs.toString()
    return request<SupTasksResponse>(`${BASE}/teams/${teamId}/tasks${q ? `?${q}` : ''}`)
  },

  store: (teamId: number, payload: {
    title: string; description?: string
    assigned_to?: number; priority?: string; due_date?: string
  }) =>
    request<SupTaskActionResponse>(`${BASE}/teams/${teamId}/tasks`, {
      method: 'POST', body: payload,
    }),

  update: (id: number, payload: Partial<{
    title: string; description: string | null
    assigned_to: number | null; priority: string; due_date: string | null
  }>) =>
    request<SupTaskActionResponse>(`${BASE}/tasks/${id}`, {
      method: 'PATCH', body: payload,
    }),

  destroy: (id: number) =>
    request<MessageResponse>(`${BASE}/tasks/${id}`, { method: 'DELETE' }),
}
