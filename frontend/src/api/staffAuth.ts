import { request } from './client'
import type { MessageResponse, VerifyOtpResponse, ChangePasswordPayload, ResetPasswordPayload, LoginPayload } from '../types/api'

/** أدوار بلا تسجيل ذاتي: الإدارة تنشئ حساباتها. الـ endpoints نفسها لكلا الدورين. */
export type StaffRole = 'committee' | 'admin'

export const staffAuthApi = {
  login: (role: StaffRole, payload: LoginPayload) =>
    request<{ message: string; token: string; expires_at: string } & Record<string, unknown>>(`/${role}/login`, { method: 'POST', body: payload }),

  me: (role: StaffRole) => request<Record<string, unknown>>(`/${role}/me`),

  logout: (role: StaffRole) => request<MessageResponse>(`/${role}/logout`, { method: 'POST' }),

  forgotPassword: (role: StaffRole, email: string) =>
    request<MessageResponse>(`/${role}/forgot-password`, { method: 'POST', body: { email } }),

  verifyOtp: (role: StaffRole, email: string, otp: string) =>
    request<VerifyOtpResponse>(`/${role}/verify-otp`, { method: 'POST', body: { email, otp } }),

  resetPassword: (role: StaffRole, payload: ResetPasswordPayload) =>
    request<MessageResponse>(`/${role}/reset-password`, { method: 'POST', body: payload }),

  changePassword: (role: StaffRole, payload: ChangePasswordPayload) =>
    request<MessageResponse>(`/${role}/profile/password`, { method: 'PUT', body: payload }),
}
