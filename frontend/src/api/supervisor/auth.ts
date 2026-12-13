import { request } from '../client'
import type { SupervisorAuthResponse, SupervisorMeResponse } from '../../types/supervisor'
import type { MessageResponse, VerifyOtpResponse } from '../../types/api'

const BASE = '/supervisor'

export interface SupervisorRegisterOptions {
  academic_titles:        { value: string; label: string }[]
  departments:            string[]
  min_teams:              number
  max_teams:              number
  max_research_interests: number
}

export const supAuthApi = {
  login: (payload: { email: string; password: string; remember?: boolean }) =>
    request<SupervisorAuthResponse>(`${BASE}/login`, { method: 'POST', body: payload }),

  me: () => request<SupervisorMeResponse>(`${BASE}/me`),

  logout: () => request<MessageResponse>(`${BASE}/logout`, { method: 'POST' }),

  forgotPassword: (payload: { email: string }) =>
    request<MessageResponse>(`${BASE}/forgot-password`, { method: 'POST', body: payload }),

  verifyOtp: (payload: { email: string; otp: string }) =>
    request<VerifyOtpResponse>(`${BASE}/verify-otp`, { method: 'POST', body: payload }),

  resetPassword: (payload: { token: string; email: string; password: string; password_confirmation: string }) =>
    request<MessageResponse>(`${BASE}/reset-password`, { method: 'POST', body: payload }),

  register: (payload: {
    name: string; email: string; employee_number: string
    phone?: string; academic_title: string; department: string
    specialization: string; research_interests: string[]
    max_teams: number; password: string; password_confirmation: string; terms: boolean
  }) => request<{ message: string; supervisor: SupervisorAuthResponse['supervisor'] }>(
    `${BASE}/register`, { method: 'POST', body: payload }
  ),

  registerOptions: () =>
    request<SupervisorRegisterOptions>(`${BASE}/register-options`),
}
