import { request } from './client'
import type {
  NotesResponse,
  NoteDetailResponse,
  NoteReplyResponse,
  NoteResolveResponse,
} from '../types/api'

export const notesApi = {
  /** GET /student/team/notes?status=open|resolved&priority= */
  index: (params: { status?: 'open' | 'resolved'; priority?: string } = {}) => {
    const qs = new URLSearchParams()
    if (params.status)   qs.set('status',   params.status)
    if (params.priority) qs.set('priority', params.priority)
    const q = qs.toString()
    return request<NotesResponse>(`/student/team/notes${q ? `?${q}` : ''}`)
  },

  /** GET /student/team/notes/{id} */
  show: (id: number) =>
    request<NoteDetailResponse>(`/student/team/notes/${id}`),

  /** POST /student/team/notes/{id}/replies */
  reply: (id: number, body: string) =>
    request<NoteReplyResponse>(`/student/team/notes/${id}/replies`, {
      method: 'POST',
      body:   { body },
    }),

  /** PATCH /student/team/notes/{id}/resolve */
  resolve: (id: number) =>
    request<NoteResolveResponse>(`/student/team/notes/${id}/resolve`, {
      method: 'PATCH',
    }),
}
