import type { ApiErrorResponse } from '../types/api'

// عنوان الـ API. الافتراضي "/api" يعمل مع Vite proxy أثناء التطوير.
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api'

/** خطأ منظّم يحمل رسالة الخادم ورمز الحالة وأخطاء الحقول. */
export class ApiError extends Error {
  status: number
  errors?: Record<string, string[]>
  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

/** يحوّل خريطة أخطاء Laravel (كل حقل = مصفوفة رسائل) إلى رسالة واحدة لكل حقل. */
export function toFieldErrors(
  errors?: Record<string, string[]>,
): Record<string, string> {
  if (!errors) return {}
  const map: Record<string, string> = {}
  for (const [key, messages] of Object.entries(errors)) {
    map[key] = messages[0]
  }
  return map
}

// الـ tokens يُحفظون في الذاكرة فقط (localStorage منفصل في AuthContext).
// نحتفظ بـ token منفصل لكل دور لتجنب تعارض الـ contexts
export type AuthRole = 'student' | 'supervisor' | 'committee' | 'admin'

const tokens: Record<AuthRole, string | null> = { student: null, supervisor: null, committee: null, admin: null }

export function setAuthToken(token: string | null, role: AuthRole = 'student'): void {
  tokens[role] = token
}

/** الدور يُستنتج من مسار الـ API نفسه (/supervisor/...، /committee/... إلخ)، وليس من صفحة المتصفح. */
function roleFromPath(path: string): AuthRole {
  const first = path.split('/')[1]
  return first in tokens ? (first as AuthRole) : 'student'
}

/** حدث يُطلق عند رفض الخادم لـ token مُرسَل (401): الـ context المعني يُنهي الجلسة. */
export const AUTH_EXPIRED_EVENT = 'capstone:auth-expired'

function buildHeaders(path: string, auth: boolean, json: boolean): Record<string, string> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (json) headers['Content-Type'] = 'application/json'
  const token = tokens[roleFromPath(path)]
  if (auth && token) headers.Authorization = `Bearer ${token}`
  return headers
}

/** يرمي ApiError إذا كان الرد خطأ، ويُبلغ عن انتهاء الجلسة عند 401 لطلب يحمل token. */
function handleError(res: Response, data: unknown, path: string, headers: Record<string, string>): void {
  if (res.ok) return
  if (res.status === 401 && headers.Authorization) {
    window.dispatchEvent(new CustomEvent<AuthRole>(AUTH_EXPIRED_EVENT, { detail: roleFromPath(path) }))
  }
  const err = (data ?? {}) as ApiErrorResponse
  throw new ApiError(err.message ?? `حدث خطأ غير متوقع (${res.status})`, res.status, err.errors)
}

async function parseJson(res: Response): Promise<unknown> {
  const text = await res.text()
  if (!text) return null
  try { return JSON.parse(text) } catch { return null }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
  /** إرسال Authorization إذا وُجد token (الافتراضي true). */
  auth?: boolean
}

/** رفع multipart/form-data (ملفات). المتصفح يضبط Content-Type مع الـ boundary بنفسه. */
export function requestForm<T>(path: string, form: FormData): Promise<T> {
  return mutate(sendForm<T>(path, form))
}

async function sendForm<T>(path: string, form: FormData): Promise<T> {
  const headers = buildHeaders(path, true, false)
  const res = await fetch(`${BASE_URL}${path}`, { method: 'POST', headers, body: form })
  const data = await parseJson(res)
  handleError(res, data, path, headers)
  return data as T
}

/**
 * تحميل ملف من endpoint محمي.
 * رابط <a href> عادي لا يرسل Bearer token فيرجع 401، لذلك نجلب الملف كـ blob ثم نحفظه.
 * يقبل رابطاً كاملاً من الخادم (download_url) أو مساراً نسبياً مثل /student/submissions/1/download.
 */
export async function downloadFile(urlOrPath: string, filename: string): Promise<void> {
  const { pathname, search } = new URL(urlOrPath, window.location.origin)
  const path = pathname.replace(/^\/api(?=\/)/, '') + search
  const headers = buildHeaders(path, true, false)

  const res = await fetch(`${BASE_URL}${path}`, { headers })
  if (!res.ok) handleError(res, await parseJson(res), path, headers)

  saveBlob(await res.blob(), filename)
}

/** يحفظ ملفاً جاهزاً في الذاكرة على جهاز المستخدم */
export function saveBlob(blob: Blob, filename: string): void {
  const blobUrl = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = blobUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000)
}

/** طلبات GET الجارية الآن: طلب مطابق يصل قبل ردّ الأول يأخذ الرد نفسه بدل طلب ثانٍ. لا شيء يُحفظ بعد وصول الرد. */
const inflight = new Map<string, Promise<unknown>>()

/** بعد أي تعديل لا نعيد استخدام قراءة بدأت قبله، كي لا تظهر بيانات قديمة. */
function mutate<T>(run: Promise<T>): Promise<T> {
  inflight.clear()
  return run.finally(() => inflight.clear())
}

export function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  if (opts.method && opts.method !== 'GET') return mutate(send<T>(path, opts))

  const key = `${path} ${buildHeaders(path, opts.auth ?? true, false).Authorization ?? ''}`
  const running = inflight.get(key)
  if (running) return running as Promise<T>

  const run = send<T>(path, opts).finally(() => { if (inflight.get(key) === run) inflight.delete(key) })
  inflight.set(key, run)
  return run
}

/** دالة fetch عامة تضيف JSON headers + الـ Bearer token وتحوّل الأخطاء إلى ApiError. */
async function send<T>(path: string, opts: RequestOptions): Promise<T> {
  const { method = 'GET', body, auth = true } = opts

  const headers = buildHeaders(path, auth, true)

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    keepalive: method === 'DELETE',   // حذف ينتظر «تراجع» يُرسل حتى لو أُغلقت الصفحة
  })

  const data = await parseJson(res)
  handleError(res, data, path, headers)
  return data as T
}
