import { request } from './client'
import type {
  TasksResponse,
  TaskResponse,
  StoreTaskPayload,
  UpdateTaskPayload,
  UpdateTaskStatusPayload,
  MessageResponse,
} from '../types/api'

export const tasksApi = {
  /** GET /student/team/tasks */
  index: (params: { assignee_id?: number; status?: string } = {}) => {
    const qs = new URLSearchParams()
    if (params.assignee_id) qs.set('assignee_id', String(params.assignee_id))
    if (params.status)      qs.set('status', params.status)
    const q = qs.toString()
    return request<TasksResponse>(`/student/team/tasks${q ? `?${q}` : ''}`)
  },

  /** POST /student/team/tasks */
  store: (payload: StoreTaskPayload) =>
    request<TaskResponse>('/student/team/tasks', {
      method: 'POST',
      body:   payload,
    }),

  /** PATCH /student/team/tasks/{id} */
  update: (id: number, payload: UpdateTaskPayload) =>
    request<TaskResponse>(`/student/team/tasks/${id}`, {
      method: 'PATCH',
      body:   payload,
    }),

  /** PATCH /student/team/tasks/{id}/status */
  updateStatus: (id: number, payload: UpdateTaskStatusPayload) =>
    request<TaskResponse>(`/student/team/tasks/${id}/status`, {
      method: 'PATCH',
      body:   payload,
    }),

  /** DELETE /student/team/tasks/{id} */
  destroy: (id: number) =>
    request<MessageResponse>(`/student/team/tasks/${id}`, {
      method: 'DELETE',
    }),
}
