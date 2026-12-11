import { request } from './client'
import type { SupervisorsResponse } from '../types/api'

export const supervisorsApi = {
  index: () => request<SupervisorsResponse>('/student/supervisors'),
}
