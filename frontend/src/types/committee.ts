// أنواع واجهة اللجنة — مطابقة لـ App\Http\Resources\Committee والـ Controllers

export interface CommitteeMember {
  id:                   number
  name:                 string
  email:                string
  employee_number:      string | null
  phone:                string | null
  academic_title:       string
  academic_title_label: string
  department:           string
  role:                 'chair' | 'member'
  role_label:           string
  is_chair:             boolean
  is_active:            boolean
}

export interface CommitteeProfileResponse {
  member:       CommitteeMember
  permissions:  {
    review_ideas: boolean; evaluate_presentations: boolean
    manage_deadlines: boolean; finalize_grades: boolean
  }
  member_since: string | null
  note:         string
}

// ===== Ideas =====

export type CmIdeaStatus = 'pending' | 'approved' | 'rejected'
export type Vote = 'approve' | 'reject'

export interface CmIdeaListItem {
  id:           number
  code:         string
  title:        string
  field:        string
  status:       CmIdeaStatus
  status_label: string
  /** null = فكرة من بنك الأفكار */
  proposed_by:  string | null
  supervisor:   string | null
  votes:        { approve: number; reject: number; required: number }
  my_vote:      Vote | null
  created_at:   string
  reviewed_at:  string | null
}

export interface CmIdeasResponse {
  ideas:   CmIdeaListItem[]
  summary: { pending: number; approved: number; rejected: number; awaiting_my_vote: number; votes_required: number }
}

export interface CmIdeaVote {
  id:         number
  member:     { id: number; name: string; role_label: string }
  vote:       Vote
  vote_label: string
  reason:     string | null
  is_mine:    boolean
  voted_at:   string
}

export interface CmIdeaDetail {
  id:            number
  code:          string
  title:         string
  field:         string
  status:        CmIdeaStatus
  status_label:  string
  description:   string
  problem:       string | null
  features:      string[]
  requirements:  string[]
  tech_stack:    string[]
  academic_term: string | null
  proposed_by:   { id: number; name: string; university_number: string; major: string } | null
  supervisor:    {
    id: number; name: string; academic_title: string | null; specialization: string | null
    current_teams: number | null; max_teams: number
  } | null
  team:          { id: number; name: string } | null
  votes_summary: { approve: number; reject: number; required: number }
  my_vote:       { vote: Vote; reason: string | null } | null
  votes:         CmIdeaVote[]
  created_at:    string
  approved_at:   string | null
  reviewed_at:   string | null
}

export interface CmVoteResponse { message: string; status_changed: boolean; idea: CmIdeaDetail }

// ===== Deadlines =====

export interface CmDeadline {
  id:              number
  title:           string
  description:     string | null
  due_at:          string
  is_past:         boolean
  days_left:       number
  allow_late:      boolean
  max_score:       number
  sort_order:      number
  has_submissions: boolean
  stats?:          { teams_total: number; teams_submitted: number; pending: number; graded: number; returned: number }
}

export interface CmScoreSummary { total_max_score: number; max_total: number; remaining: number }

export interface CmDeadlinesResponse { deadlines: CmDeadline[]; summary: CmScoreSummary }

export interface CmDeadlineTeam {
  id:           number
  name:         string
  supervisor:   string | null
  status:       'not_submitted' | 'pending' | 'graded' | 'returned'
  status_label: string
  version:      number | null
  is_late:      boolean | null
  grade:        number | null
  submitted_at: string | null
}

export interface CmDeadlineDetailResponse { deadline: CmDeadline & { teams: CmDeadlineTeam[] } }

export interface CmDeadlinePayload {
  title:       string
  description: string | null
  /** "YYYY-MM-DD HH:mm" */
  due_at:      string
  allow_late:  boolean
  max_score:   number
}

// ===== Evaluations =====

export type CriterionKey = 'presentation' | 'technical' | 'qa'

export interface CmRules {
  criteria:          { key: CriterionKey; label: string; max: number }[]
  min_evaluators:    number
  supervisor_weight: number
  committee_weight:  number
  pass_mark:         number
}

export interface CmEvalTeam {
  id:                       number
  name:                     string
  supervisor:               string | null
  members:                  number
  /** أعضاء غير مسجّلين بالمنصة: يمنعون اعتماد العلامات */
  external_members:         number
  supervisor_score:         number
  students_fully_evaluated: number
  evaluated_by_me:          number
  is_finalized:             boolean
  finalized_at:             string | null
}

export interface CmEvaluationsResponse {
  teams:   CmEvalTeam[]
  summary: { teams: number; finalized: number; remaining: number }
  rules:   CmRules
}

export interface CmEvaluationRow {
  member:       string
  is_mine:      boolean
  presentation: number
  technical:    number
  qa:           number
  total:        number
  feedback:     string | null
  updated_at:   string | null
}

export interface CmEvalStudent {
  id:               number
  name:             string
  role:             string
  evaluators_count: number
  committee_score:  number | null
  final_score:      number | null
  passed:           boolean | null
  my_evaluation:    CmEvaluationRow | null
  evaluations:      CmEvaluationRow[]
}

export interface CmTeamEvaluation {
  team: {
    id: number; name: string; supervisor: string | null
    is_finalized: boolean; finalized_at: string | null; finalized_by: string | null
  }
  supervisor: {
    items: {
      deadline_id: number; title: string; max_score: number
      status: CmDeadlineTeam['status']; status_label: string; grade: number
    }[]
    total_grades: number; total_max: number; score: number; pending_count: number
  }
  students:     CmEvalStudent[]
  blockers:     string[]
  can_finalize: boolean
  rules:        CmRules
}

export type CmTeamEvaluationAction = CmTeamEvaluation & { message: string }

export interface CmEvaluationInput {
  student_id:   number
  presentation: number
  technical:    number
  qa:           number
  feedback?:    string
}
