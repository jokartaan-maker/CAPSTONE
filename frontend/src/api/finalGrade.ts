import { ApiError, request } from './client'
import type { FinalGradeResponse } from '../types/api'

export const finalGradeApi = {
  /** GET /student/final-grade — يرجع null إذا لم يكن الطالب في فريق هذا الفصل (404) */
  show: async (): Promise<FinalGradeResponse | null> => {
    try {
      return await request<FinalGradeResponse>('/student/final-grade')
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null
      throw e
    }
  },
}
