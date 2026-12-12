import { request } from './client'
import type { DashboardResponse } from '../types/api'

export const dashboardApi = {
  /** GET /student/dashboard */
  show: () => request<DashboardResponse>('/student/dashboard'),
}
