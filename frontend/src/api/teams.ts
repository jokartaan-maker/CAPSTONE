import { request } from './client'
import type {
  TeamsResponse,
  TeamResponse,
  StoreTeamPayload,
  MyTeamResponse,
  MessageResponse,
  TransferLeadershipPayload,
  AvailableStudentsResponse,
} from '../types/api'

export const teamsApi = {
  /** GET /student/teams/explore */
  explore: (params: { search?: string; field?: string } = {}) => {
    const qs = new URLSearchParams()
    if (params.search) qs.set('search', params.search)
    if (params.field)  qs.set('field',  params.field)
    const q = qs.toString()
    return request<TeamsResponse>(`/student/teams/explore${q ? `?${q}` : ''}`)
  },

  /** POST /student/teams */
  store: (payload: StoreTeamPayload) =>
    request<TeamResponse>('/student/teams', {
      method: 'POST',
      body:   payload,
    }),

  /** GET /student/my-team */
  myTeam: () => request<MyTeamResponse>('/student/my-team'),

  /** POST /student/team/leave */
  leave: () =>
    request<MessageResponse>('/student/team/leave', { method: 'POST' }),

  /** DELETE /student/team/members/{studentId} */
  removeMember: (studentId: number) =>
    request<MessageResponse>(`/student/team/members/${studentId}`, { method: 'DELETE' }),

  /** POST /student/team/transfer-leadership */
  transferLeadership: (payload: TransferLeadershipPayload) =>
    request<MessageResponse>('/student/team/transfer-leadership', {
      method: 'POST',
      body:   payload,
    }),

  /** GET /student/students/available */
  availableStudents: (params: { search?: string } = {}) => {
    const qs = new URLSearchParams()
    if (params.search) qs.set('search', params.search)
    const q = qs.toString()
    return request<AvailableStudentsResponse>(`/student/students/available${q ? `?${q}` : ''}`)
  },
}
