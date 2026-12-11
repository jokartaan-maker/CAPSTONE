import { request } from './client'
import type {
  IdeasResponse,
  IdeaDetailResponse,
  IdeaFilters,
  StoreIdeaPayload,
  StoreIdeaResponse,
  MyIdeasResponse,
} from '../types/api'

export const ideasApi = {
  /** GET /student/ideas — الأفكار المعتمدة في الفصل الحالي */
  index: (filters: IdeaFilters = {}) => {
    const params = new URLSearchParams()
    if (filters.search)        params.set('search',        filters.search)
    if (filters.field)         params.set('field',         filters.field)
    if (filters.supervisor_id) params.set('supervisor_id', String(filters.supervisor_id))
    const qs = params.toString()
    return request<IdeasResponse>(`/student/ideas${qs ? `?${qs}` : ''}`)
  },

  /** GET /student/ideas/{id} */
  show: (id: number) =>
    request<IdeaDetailResponse>(`/student/ideas/${id}`),

  /** POST /student/ideas — طرح فكرة جديدة */
  store: (payload: StoreIdeaPayload) =>
    request<StoreIdeaResponse>('/student/ideas', {
      method: 'POST',
      body:   payload,
    }),

  /** GET /student/my-ideas — أفكاري (كل الحالات) */
  myIdeas: () =>
    request<MyIdeasResponse>('/student/my-ideas'),
}
