import { request } from './client'
import type {
  DeadlinesResponse,
  DeadlineDetailResponse,
  SubmissionResponse,
} from '../types/api'

import type { ApiErrorResponse } from '../types/api'

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api'

let _token: string | null = null
// نأخذ الـ token من localStorage مباشرة (AuthContext يحفظه هناك)
function getToken() {
  if (_token) return _token
  return localStorage.getItem('capstone_student_token')
}

async function requestForm<T>(path: string, form: FormData): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const t = getToken()
  if (t) headers.Authorization = `Bearer ${t}`
  const res = await fetch(`${BASE_URL}${path}`, { method: 'POST', headers, body: form })
  const text = await res.text()
  let data: unknown = null
  if (text) { try { data = JSON.parse(text) } catch { data = null } }
  if (!res.ok) {
    const err = data as ApiErrorResponse
    throw new Error(err?.message ?? `HTTP ${res.status}`)
  }
  return data as T
}

export const deadlinesApi = {
  /** GET /student/deadlines */
  index: () => request<DeadlinesResponse>('/student/deadlines'),

  /** GET /student/deadlines/{id} */
  show: (id: number) => request<DeadlineDetailResponse>(`/student/deadlines/${id}`),

  /** POST /student/deadlines/{id}/submissions — multipart/form-data */
  submit: (id: number, file: File, notes?: string) => {
    const form = new FormData()
    form.append('file', file)
    if (notes) form.append('notes', notes)
    return requestForm<SubmissionResponse>(`/student/deadlines/${id}/submissions`, form)
  },

  /** رابط التحميل المباشر */
  downloadUrl: (id: number) => `${BASE_URL}/student/submissions/${id}/download`,
}
