import { request } from '../client'
import type { SupervisorDashboardResponse } from '../../types/supervisor'

export const supDashboardApi = {
  show: () => request<SupervisorDashboardResponse>('/supervisor/dashboard'),
}
