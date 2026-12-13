import type { NoteReplyAuthor } from './api'

// ===== Supervisor Auth =====

export interface Supervisor {
  id:                        number
  name:                      string
  email:                     string
  employee_number:           string | null
  phone:                     string | null
  academic_title:            string | null
  academic_title_label:      string | null
  department:                string | null
  specialization:            string | null
  research_interests:        string[]
  max_teams:                 number
  registration_status:       string
  registration_status_label: string
  is_active:                 boolean
}

export interface SupervisorAuthResponse {
  message:    string
  token:      string
  expires_at: string
  supervisor: Supervisor
}

export interface SupervisorRegisterResponse {
  message:    string
  supervisor: Supervisor
}

export interface SupervisorMeResponse {
  supervisor: Supervisor
}

// ===== Dashboard =====

export interface SupDashWorkload {
  current_teams: number
  max_teams:     number
  free_slots:    number
  forming:       number
  active:        number
  rejected:      number
}

export interface SupDashTeamToReview {
  id:          number
  name:        string
  members:     number
  capacity:    number
  can_approve: boolean
  created_at:  string
}

export interface SupDashSubmission {
  id:           number
  team:         { id: number; name: string }
  deadline:     string
  version:      number
  is_late:      boolean
  submitted_at: string
  waiting_days: number
}

export interface SupDashNote {
  id:             number
  title:          string
  team:           { id: number; name: string }
  priority:       string
  priority_label: string
  last_reply_at:  string
}

export interface SupDashTeamAttention {
  id:               number
  name:             string
  overdue_tasks:    number
  missed_deadlines: string[]
  reasons:          string[]
}

export interface SupDashNextDeadline {
  id:              number
  title:           string
  due_at:          string
  days_left:       number
  teams_submitted: number
  teams_total:     number
}

export interface SupervisorDashboardResponse {
  supervisor:            { id: number; name: string; greeting: string; academic_title: string | null }
  academic_term:         string | null
  workload:              SupDashWorkload
  teams_to_review:       { count: number; items: SupDashTeamToReview[] }
  pending_submissions:   { count: number; items: SupDashSubmission[] }
  notes_awaiting_reply:  { count: number; items: SupDashNote[] }
  teams_need_attention:  { count: number; items: SupDashTeamAttention[] }
  next_deadline:         SupDashNextDeadline | null
}

// ===== Teams =====

export type TeamStatus = 'forming' | 'active' | 'rejected' | 'closed'

export interface SupTeam {
  id:           number
  name:         string
  status:       TeamStatus
  status_label: string
  members:      number
  /** كم من الأعضاء غير مسجّل بالمنصة بعد */
  external_members: number
  capacity:     number
  leader:       string | null
  idea:         { id: number; code: string; title: string; field: string }
  progress:     number
  open_notes:   number
  can_approve:  boolean
  created_at:   string
}

export interface SupTeamsResponse {
  teams:   SupTeam[]
  summary: { total: number; forming: number; active: number; rejected: number; max_teams: number }
}

export interface SupTeamMember {
  id:         number
  name:       string
  email:      string
  major:      string | null
  study_year: number | null
  skills:     string[]
  role:       string
  role_label: string
  joined_at:  string
}

export interface SupTeamProgress {
  percent:     number
  done:        number
  in_progress: number
  todo:        number
  total:       number
  overdue:     number
}

export interface SupTeamDeadline {
  id:                number
  title:             string
  due_at:            string
  max_score:         number | null
  submitted:         boolean
  latest_submission: {
    id:           number
    version:      number
    original_name:string
    submitted_at: string
    is_late:      boolean
    is_graded:    boolean
    grade:        number | null
  } | null
}

export interface SupTeamDetail {
  id:               number
  name:             string
  status:           TeamStatus
  status_label:     string
  rejection_reason: string | null
  reviewed_at:      string | null
  can_approve:      boolean
  can_reject:       boolean
  members_count:    number
  capacity:         number
  academic_term:    string | null
  created_at:       string
  idea:             {
    id:          number; code: string; title: string; field: string
    description: string; problem: string; features: string[]; tech_stack: string[]
  }
  members:          SupTeamMember[]
  external_members: { id: number; name: string; email: string; added_at: string | null; label: string }[]
  progress:         SupTeamProgress | null
  deadlines:        SupTeamDeadline[]
  notes:            { open: number; urgent_open: number; resolved: number } | null
}

export interface SupTeamDetailResponse { team: SupTeamDetail }
export interface SupTeamActionResponse  { message: string; team: SupTeamDetail }

// ===== Submissions =====

export type SubmissionReviewStatus = 'pending' | 'graded' | 'returned'

export interface SupSubmission {
  id:            number
  team:          { id: number; name: string }
  deadline:      { id: number; title: string; due_at: string; max_score: number | null }
  version:       number
  original_name: string
  size_label:    string
  notes:         string | null
  is_late:       boolean
  submitted_at:  string
  uploaded_by:   string | null
  status:        SubmissionReviewStatus
  status_label:  string
  grade:         number | null
  feedback:      string | null
  graded_at:     string | null
  return_reason: string | null
  returned_at:   string | null
  download_url:  string
}

export interface SupSubmissionsResponse {
  submissions: SupSubmission[]
  summary:     { pending: number; graded: number; returned: number }
}

export interface SupSubmissionDetailResponse {
  submission: SupSubmission
  is_latest:  boolean
  versions:   SupSubmission[]
}

export interface SupSubmissionActionResponse { message: string; submission: SupSubmission }

// ===== Notes (Supervisor side) =====

export type NoteP = 'normal' | 'important' | 'urgent'
export type NoteS = 'open' | 'resolved'

export interface SupNoteReply {
  id:          number
  body:        string
  author:      NoteReplyAuthor
  is_mine:     boolean
  created_at:  string
}

export interface SupNote {
  id:             number
  team:           { id: number; name: string }
  title:          string
  body:           string
  priority:       NoteP
  priority_label: string
  status:         NoteS
  status_label:   string
  related:        { type: string; id: number; label: string } | null
  resolved_at:    string | null
  resolved_by:    { type: string; name: string } | null
  replies_count:  number
  can_delete:     boolean
  replies?:       SupNoteReply[]
  created_at:     string
}

export interface SupNotesResponse {
  notes:   SupNote[]
  summary: { open: number; urgent_open: number; resolved: number }
}

export interface SupNoteDetailResponse  { note: SupNote }
export interface SupNoteActionResponse  { message: string; note: SupNote }
export interface SupNoteReplyResponse   { message: string; reply: SupNoteReply }

// ===== Tasks (Supervisor side) =====

export interface SupTask {
  id:             number
  title:          string
  description:    string | null
  status:         'todo' | 'in_progress' | 'done'
  status_label:   string
  priority:       'low' | 'medium' | 'high'
  priority_label: string
  due_date:       string | null
  is_overdue:     boolean
  completed_at:   string | null
  assignee:       { id: number; name: string } | null
  created_by:     { type: string; label: string; name: string } | null
  can_edit:       boolean
  created_at:     string
}

export interface SupTaskSummary {
  total: number; todo: number; in_progress: number
  done: number; overdue: number; progress: number
}

export interface SupTasksResponse {
  team:    { id: number; name: string }
  tasks:   SupTask[]
  summary: SupTaskSummary
}

export interface SupTaskActionResponse { message: string; task: SupTask }

// ===== Profile =====

export interface SupProfileResponse {
  supervisor:   Supervisor
  workload:     { current_teams: number; max_teams: number; free_slots: number }
  member_since: string | null
  note:         string
}
