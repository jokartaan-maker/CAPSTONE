import { downloadFile, request } from './client'
import { toQuery } from '../lib/utils'
import type { MessageResponse } from '../types/api'
import type {
  AdMemberActionResponse, AdMemberPayload, AdMembersResponse, AdminProfileResponse, AdStudent,
  AdStudentActionResponse, AdStudentDetailResponse, AdStudentsResponse, AdSupervisor,
  AdSupervisorActionResponse, AdSupervisorDetailResponse, AdSupervisorsResponse, AdTerm,
  AdTermPayload, AdTermsResponse, AdStatistics,
} from '../types/admin'

const BASE = '/admin'
const post  = <T,>(path: string, body?: unknown) => request<T>(`${BASE}${path}`, { method: 'POST', body })
const patch = <T,>(path: string, body: unknown)  => request<T>(`${BASE}${path}`, { method: 'PATCH', body })

/** فلاتر true/false يقرأها Laravel كـ 1/0 */
type Flag = '1' | '0' | ''

export const adminApi = {
  profile: () => request<AdminProfileResponse>(`${BASE}/profile`),

  /* ── الفصول ── */
  terms: () => request<AdTermsResponse>(`${BASE}/terms`),
  createTerm:   (p: AdTermPayload) => post<{ message: string; term: AdTerm }>('/terms', p),
  updateTerm:   (id: number, p: Partial<AdTermPayload>) => patch<{ message: string; term: AdTerm }>(`/terms/${id}`, p),
  activateTerm: (id: number) => post<{ message: string; previous: string | null; term: AdTerm }>(`/terms/${id}/activate`),
  deleteTerm:   (id: number) => request<MessageResponse>(`${BASE}/terms/${id}`, { method: 'DELETE' }),

  /* ── الإحصائيات ── كل قسم له رابط، والصفحة تعرضها كلها معاً */
  statistics: async (term_id: number): Promise<AdStatistics> => {
    const get = <K extends keyof AdStatistics>(key: K, path: string = key) =>
      request<AdStatistics[K]>(`${BASE}/statistics/${path}${toQuery({ term_id })}`)
    const [people, majors, ideas, teams, load, submissions, tasks, results] = await Promise.all([
      get('people'), get('majors'), get('ideas'), get('teams'), get('load', 'supervisors-load'),
      get('submissions'), get('tasks'), get('results'),
    ])
    return { people, majors, ideas, teams, load, submissions, tasks, results }
  },
  /** ما تعرضه لوحة الأدمن فقط من الإحصائيات */
  dashboardStatistics: async (term_id: number) => {
    const get = <K extends keyof AdStatistics>(key: K, path: string = key) =>
      request<AdStatistics[K]>(`${BASE}/statistics/${path}${toQuery({ term_id })}`)
    const [people, submissions, teams, ideas, load, results] = await Promise.all([
      get('people'), get('submissions'), get('teams'), get('ideas'), get('load', 'supervisors-load'), get('results'),
    ])
    return { people, submissions, teams, ideas, load, results }
  },
  exportFinalGrades: (term: AdTerm) =>
    downloadFile(`${BASE}/statistics/final-grades/export?term_id=${term.id}`, `final-grades-${term.academic_year}-${term.semester}.csv`),

  /* ── المشرفون ── */
  supervisors: (f: { registration_status?: string; is_active?: Flag; department?: string; search?: string } = {}) =>
    request<AdSupervisorsResponse>(`${BASE}/supervisors${toQuery(f)}`),
  supervisor:           (id: number) => request<AdSupervisorDetailResponse>(`${BASE}/supervisors/${id}`),
  updateSupervisor:     (id: number, p: Partial<AdSupervisor>) => patch<AdSupervisorActionResponse>(`/supervisors/${id}`, p),
  approveSupervisor:    (id: number) => post<AdSupervisorActionResponse>(`/supervisors/${id}/approve`),
  rejectSupervisor:     (id: number, reason: string) => post<AdSupervisorActionResponse>(`/supervisors/${id}/reject`, { reason }),
  setSupervisorActive:  (id: number, on: boolean) => post<AdSupervisorActionResponse>(`/supervisors/${id}/${on ? 'activate' : 'deactivate'}`),

  /* ── الطلاب ── */
  students: (f: { major?: string; study_year?: string; has_team?: Flag; is_active?: Flag; search?: string } = {}) =>
    request<AdStudentsResponse>(`${BASE}/students${toQuery(f)}`),
  student:          (id: number) => request<AdStudentDetailResponse>(`${BASE}/students/${id}`),
  updateStudent:    (id: number, p: Partial<AdStudent>) => patch<AdStudentActionResponse>(`/students/${id}`, p),
  setStudentActive: (id: number, on: boolean) => post<AdStudentActionResponse>(`/students/${id}/${on ? 'activate' : 'deactivate'}`),

  /* ── اللجنة ── */
  members: (f: { role?: string; is_active?: Flag; search?: string } = {}) =>
    request<AdMembersResponse>(`${BASE}/committee${toQuery(f)}`),
  createMember:    (p: AdMemberPayload) => post<AdMemberActionResponse>('/committee', p),
  updateMember:    (id: number, p: Partial<AdMemberPayload>) => patch<AdMemberActionResponse>(`/committee/${id}`, p),
  setMemberActive: (id: number, on: boolean) => post<AdMemberActionResponse>(`/committee/${id}/${on ? 'activate' : 'deactivate'}`),
}
