import { request } from './client'
import { toQuery } from '../lib/utils'
import type { MessageResponse } from '../types/api'
import type {
  CmDeadline, CmDeadlineDetailResponse, CmDeadlinePayload, CmDeadlinesResponse, CmEvaluationInput,
  CmEvaluationsResponse, CmIdeaDetail, CmIdeasResponse, CmScoreSummary, CmTeamEvaluation,
  CmTeamEvaluationAction, CmVoteResponse, CommitteeProfileResponse, Vote,
} from '../types/committee'

const BASE = '/committee'

export const committeeApi = {
  profile: () => request<CommitteeProfileResponse>(`${BASE}/profile`),

  /* ── الأفكار ── */
  ideas: (f: { status?: string; field?: string; search?: string; my_vote?: 'voted' | 'not_voted' } = {}) =>
    request<CmIdeasResponse>(`${BASE}/ideas${toQuery(f)}`),
  idea: (id: number) => request<{ idea: CmIdeaDetail }>(`${BASE}/ideas/${id}`),
  /** السبب إجباري عند الرفض (10 أحرف على الأقل) */
  vote: (id: number, vote: Vote, reason?: string) =>
    request<CmVoteResponse>(`${BASE}/ideas/${id}/vote`, { method: 'POST', body: { vote, reason } }),

  /* ── مراحل التسليم ── */
  deadlines: () => request<CmDeadlinesResponse>(`${BASE}/deadlines`),
  deadline: (id: number) => request<CmDeadlineDetailResponse>(`${BASE}/deadlines/${id}`),
  createDeadline: (payload: CmDeadlinePayload) =>
    request<{ message: string; deadline: CmDeadline; summary: CmScoreSummary }>(`${BASE}/deadlines`, { method: 'POST', body: payload }),
  updateDeadline: (id: number, payload: Partial<CmDeadlinePayload>) =>
    request<{ message: string; deadline: CmDeadline; summary: CmScoreSummary }>(`${BASE}/deadlines/${id}`, { method: 'PATCH', body: payload }),
  deleteDeadline: (id: number) =>
    request<MessageResponse & { summary: CmScoreSummary }>(`${BASE}/deadlines/${id}`, { method: 'DELETE' }),

  /* ── تقييم العروض ── */
  evaluations: () => request<CmEvaluationsResponse>(`${BASE}/evaluations`),
  teamEvaluation: (teamId: number) => request<CmTeamEvaluation>(`${BASE}/evaluations/teams/${teamId}`),
  evaluate: (teamId: number, evaluations: CmEvaluationInput[]) =>
    request<CmTeamEvaluationAction>(`${BASE}/evaluations/teams/${teamId}`, { method: 'POST', body: { evaluations } }),
  /** لرئيس اللجنة فقط */
  finalize: (teamId: number) =>
    request<CmTeamEvaluationAction>(`${BASE}/evaluations/teams/${teamId}/finalize`, { method: 'POST' }),
  /** لرئيس اللجنة فقط */
  reopen: (teamId: number) =>
    request<CmTeamEvaluationAction>(`${BASE}/evaluations/teams/${teamId}/reopen`, { method: 'POST' }),
}
