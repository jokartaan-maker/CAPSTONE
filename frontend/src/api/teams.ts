import { request } from './client'
import type {
  TeamsResponse,
  TeamResponse,
  StoreTeamPayload,
  MyTeamResponse,
  MessageResponse,
  TransferLeadershipPayload,
  AvailableStudentsResponse,
  AddExternalMemberPayload,
} from '../types/api'

export const teamsApi = {
  /** GET /student/teams/explore */
  explore: (params: { search?: string; field?: string; status?: string } = {}) => {
    const qs = new URLSearchParams()
    if (params.search) qs.set('search', params.search)
    if (params.field)  qs.set('field',  params.field)
    if (params.status) qs.set('status', params.status)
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

  /** POST /student/team/external-members — القائد يضيف عضواً غير مسجّل بالمنصة (اسم + إيميل) */
  addExternalMember: (payload: AddExternalMemberPayload) =>
    request<MessageResponse>('/student/team/external-members', {
      method: 'POST',
      body:   payload,
    }),

  /** DELETE /student/team/external-members/{id} */
  removeExternalMember: (id: number) =>
    request<MessageResponse>(`/student/team/external-members/${id}`, { method: 'DELETE' }),

  /** GET /student/students/available */
  availableStudents: (params: { search?: string; major?: string } = {}) => {
    const qs = new URLSearchParams()
    if (params.search) qs.set('search', params.search)
    if (params.major)  qs.set('major',  params.major)
    const q = qs.toString()
    return request<AvailableStudentsResponse>(`/student/students/available${q ? `?${q}` : ''}`)
  },
}
