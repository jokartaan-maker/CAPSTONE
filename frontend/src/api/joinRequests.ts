import { request } from './client'
import type {
  JoinRequestResponse,
  MyJoinRequestsResponse,
  TeamJoinRequestsResponse,
  SendJoinRequestPayload,
  InviteStudentPayload,
  TeamResponse,
} from '../types/api'

export const joinRequestsApi = {
  /** POST /student/teams/{id}/join-requests */
  send: (teamId: number, payload: SendJoinRequestPayload = {}) =>
    request<JoinRequestResponse>(`/student/teams/${teamId}/join-requests`, {
      method: 'POST',
      body:   payload,
    }),

  /** GET /student/my-join-requests */
  mine: () => request<MyJoinRequestsResponse>('/student/my-join-requests'),

  /** POST /student/team/invitations */
  invite: (payload: InviteStudentPayload) =>
    request<JoinRequestResponse>('/student/team/invitations', {
      method: 'POST',
      body:   payload,
    }),

  /** GET /student/team/join-requests */
  teamRequests: () => request<TeamJoinRequestsResponse>('/student/team/join-requests'),

  /** POST /student/join-requests/{id}/accept */
  accept: (id: number) =>
    request<{ message: string; team: TeamResponse }>(`/student/join-requests/${id}/accept`, {
      method: 'POST',
    }),

  /** POST /student/join-requests/{id}/reject */
  reject: (id: number) =>
    request<JoinRequestResponse>(`/student/join-requests/${id}/reject`, {
      method: 'POST',
    }),

  /** DELETE /student/join-requests/{id} */
  cancel: (id: number) =>
    request<JoinRequestResponse>(`/student/join-requests/${id}`, {
      method: 'DELETE',
    }),
}
