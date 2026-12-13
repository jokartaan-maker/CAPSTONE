// أنواع واجهة الإدارة — مطابقة لـ App\Http\Resources\Admin والـ Controllers

export interface Admin {
  id:        number
  name:      string
  email:     string
  phone:     string | null
  is_active: boolean
}

export interface AdminProfileResponse { admin: Admin; member_since: string | null }

export interface StatusCounts { pending: number; approved: number; rejected: number }

// ===== Terms =====

export interface AdTerm {
  id:             number
  name:           string
  academic_year:  string
  semester:       string
  semester_label: string
  start_date:     string
  end_date:       string
  is_current:     boolean
  counts:         { ideas: number; teams: number; deadlines: number }
  can_delete:     boolean
}

export interface AdTermsResponse {
  terms:     AdTerm[]
  current:   string | null
  semesters: { value: string; label: string }[]
}

export interface AdTermPayload { academic_year: string; semester: string; start_date: string; end_date: string }

// ===== Supervisors =====

export type RegistrationStatus = 'pending' | 'approved' | 'rejected'

export interface AdSupervisor {
  id:                        number
  name:                      string
  email:                     string
  employee_number:           string
  phone:                     string | null
  academic_title:            string
  academic_title_label:      string
  department:                string
  specialization:            string
  research_interests:        string[]
  max_teams:                 number
  current_teams:             number | null
  registration_status:       RegistrationStatus
  registration_status_label: string
  rejection_reason:          string | null
  reviewed_at:               string | null
  is_active:                 boolean
  registered_at:             string
}

export interface AdSupervisorsResponse { supervisors: AdSupervisor[]; summary: StatusCounts & { inactive: number } }

export interface AdSupervisorDetailResponse {
  supervisor: AdSupervisor
  teams:      { id: number; name: string; status: string; status_label: string; members: number }[]
  ideas:      StatusCounts
}

export interface AdSupervisorActionResponse { message: string; warning?: string | null; supervisor: AdSupervisor }

// ===== Students =====

export interface AdStudent {
  id:                number
  name:              string
  email:             string
  university_number: string
  phone:             string | null
  major:             string
  study_year:        number
  skills:            string[]
  is_active:         boolean
  team:              { id: number; name: string; role: string; role_label: string; status_label: string } | null
  registered_at:     string
}

export interface AdStudentsResponse {
  students: AdStudent[]
  summary:  { total: number; inactive: number; with_team: number; without_team: number }
}

export interface AdStudentDetailResponse {
  student:     AdStudent
  ideas:       StatusCounts
  final_grade: { final_score: number; result_label: string } | null
}

export interface AdStudentActionResponse { message: string; warning?: string | null; student: AdStudent }

// ===== Committee =====

export interface AdMember {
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
  is_active:            boolean
  activity:             { idea_votes: number; evaluations: number }
  created_at:           string
}

export interface AdMembersResponse {
  members: AdMember[]
  summary: { total: number; active: number; inactive: number; chair: string | null }
}

export interface AdMemberActionResponse { message: string; member: AdMember }

export interface AdMemberPayload {
  name:            string
  email:           string
  employee_number: string | null
  phone:           string | null
  academic_title:  string
  department:      string
  role:            'chair' | 'member'
}
