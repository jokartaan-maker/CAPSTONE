import { request } from '../client'
import type { SupProfileResponse } from '../../types/supervisor'
import type { MessageResponse } from '../../types/api'

export const supProfileApi = {
  show: () => request<SupProfileResponse>('/supervisor/profile'),

  changePassword: (payload: {
    current_password: string; password: string; password_confirmation: string
  }) =>
    request<MessageResponse>('/supervisor/profile/password', {
      method: 'PUT', body: payload,
    }),
}
