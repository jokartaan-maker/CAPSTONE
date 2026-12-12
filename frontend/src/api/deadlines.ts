import { request, requestForm } from './client'
import type {
  DeadlinesResponse,
  DeadlineDetailResponse,
  SubmissionResponse,
} from '../types/api'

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
}
