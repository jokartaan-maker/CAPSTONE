// أنواع البيانات المشتركة مع الـ backend (Laravel API)

export interface Student {
  id: number
  name: string
  email: string
  phone: string | null
  university_number: string
  major: string
  study_year: number
  skills: string[]
}

export interface StudentProfile extends Student {
  member_since: string | null
}

export interface RegisterOptions {
  majors: string[]
  study_years: number[]
  max_skills: number
}

export interface AuthResponse {
  message: string
  token: string
  expires_at: string
  student: Student
}

export interface MeResponse {
  student: Student
}

export interface ProfileResponse {
  student: StudentProfile
}

export interface MessageResponse {
  message: string
}

// شكل خطأ التحقق القادم من Laravel:
// { message, errors: { field: string[] } }
export interface ApiErrorResponse {
  message: string
  errors?: Record<string, string[]>
}

// ===== Payloads =====

export interface RegisterPayload {
  name: string
  email: string
  password: string
  password_confirmation: string
  university_number: string
  major: string
  study_year: number
  skills?: string[]
  terms: boolean
}

export interface LoginPayload {
  email: string
  password: string
  remember?: boolean
}

export interface ForgotPasswordPayload {
  email: string
}

export interface VerifyOtpPayload {
  email: string
  otp: string
}

export interface VerifyOtpResponse {
  message: string
  reset_token: string
  email: string
}

export interface ResetPasswordPayload {
  token: string
  email: string
  password: string
  password_confirmation: string
}

export interface UpdateProfilePayload {
  name?: string
  phone?: string | null
  study_year?: number
  skills?: string[]
}

export interface ChangePasswordPayload {
  current_password: string
  password: string
  password_confirmation: string
}

// ===== Project / Team (future endpoints) =====

/** حالة مشروع التخرج */
export type ProjectStatus =
  | 'pending_approval'   // قيد المراجعة
  | 'approved'           // معتمد
  | 'in_progress'        // قيد التنفيذ
  | 'under_review'       // تحت المراجعة
  | 'completed'          // مكتمل
  | 'rejected'           // مرفوض

/** مشروع التخرج المرتبط بالطالب */
export interface StudentProject {
  id: number
  name: string
  status: ProjectStatus
  progress: number          // 0-100
  team_name: string | null
  supervisor_name: string | null
  major: string | null
  semester: string | null
  tasks_total: number
  tasks_completed: number
  reports_submitted: number
  open_notes: number
  team_members: TeamMember[]
}

export interface TeamMember {
  id: number
  name: string
  role: string   // e.g. 'قائد الفريق' | 'عضو'
}

/** الاستجابة من endpoint المشروع الحالي */
export interface StudentProjectResponse {
  project: StudentProject | null
}

// ===== Ideas Bank =====

export type IdeaStatus = 'approved' | 'pending' | 'rejected'

export type TeamStatus = 'open' | 'full' | 'your_team'

export interface IdeaTeam {
  id: number
  name: string
  status: TeamStatus
  members: number
  capacity: number
}

/** مطابق لـ IdeaResource في الـ Backend */
export interface Idea {
  id:                number
  code:              string        // e.g. IDEA-001
  title:             string
  field:             string        // e.g. هندسة البرمجيات
  status:            IdeaStatus
  status_label:      string
  rejection_reasons: string[]      // أسباب الرفض من أصوات اللجنة (بدون أسماء)
  is_mine:           boolean
  supervisor:        string | null // اسم المشرف
  supervisor_email:  string | null
  supervisor_title:  string | null // اللقب العلمي والتخصص
  tags:              string[]
  teams:             IdeaTeam[]    // يُملأ لاحقاً مع ميزة الفرق
  description:       string
  problem:           string | null
  features:          string[]
  requirements:      string[]
  tech_stack:        string[]
  approved_at:       string | null // YYYY-MM-DD
  approved_by:       string | null // 'اللجنة العلمية'
  academic_term:     string | null // اسم الفصل الدراسي
}

/** فلاتر GET /student/ideas */
export interface IdeaFilters {
  search?:        string
  field?:         string
  supervisor_id?: number
}

/** استجابة GET /student/ideas */
export interface IdeasResponse {
  ideas: Idea[]
  total: number
}

/** استجابة GET /student/ideas/{id} */
export interface IdeaDetailResponse {
  idea: Idea
}

// ===== Supervisor =====

export interface Supervisor {
  id:             number
  name:           string
  academic_title: string | null
  department:     string | null
  specialization: string | null
}

export interface SupervisorsResponse {
  supervisors: Supervisor[]
}

// ===== Store Idea Payload =====

export interface StoreIdeaPayload {
  title:        string
  field:        string
  description:  string
  problem:      string
  features:     string[]
  requirements: string[]
  tech_stack:   string[]
  supervisor_id: number   // إجباري في StoreIdeaRequest
}

export interface StoreIdeaResponse {
  message: string
  idea:    Idea
}

export interface MyIdeasResponse {
  ideas: Idea[]
  total: number
}

// ===== Teams =====

/** حالة مراجعة الفريق من المشرف: forming = قيد المراجعة، active = معتمد، rejected = مرفوض، closed = مغلق */
export type TeamReviewStatus = 'forming' | 'active' | 'rejected' | 'closed'

/** حالة الفريق كما يراها الطالب في صفحة الاستكشاف */
export type TeamExploreStatus = 'open' | 'full' | 'your_team'

export interface TeamIdeaSummary {
  id:    number
  code:  string
  title: string
  field: string
}

export interface TeamMemberSummary {
  id:   number
  name: string
  role: string
}

/** TeamResource — GET /teams/explore */
export interface Team {
  id:           number
  name:         string
  status:       TeamExploreStatus
  members:      number
  capacity:     number
  idea:         TeamIdeaSummary | null
  supervisor:   string | null
  leader:       string | null
  team_members: TeamMemberSummary[]
  academic_term: string | null
  created_at:   string
}

export interface TeamsResponse {
  teams: Team[]
  total: number
}

export interface TeamResponse {
  message: string
  team:    Team
}

export interface StoreTeamPayload {
  name:    string
  idea_id: number
}

// ===== MyTeam =====

export interface MyTeamMember {
  id:        number
  name:      string
  email:     string
  major:     string | null
  skills:    string[]
  role:      string
  role_key:  string
  is_me:     boolean
  joined_at: string
}

/**
 * عضو أضافه القائد بالاسم والإيميل دون أن يملك حساباً على المنصة.
 * يُحسب ضمن سعة الفريق وضمن الحد الأدنى للاعتماد،
 * وعند تسجيله لاحقاً بنفس الإيميل يُنقل تلقائياً إلى team_members ويُحذف من هنا.
 */
export interface ExternalTeamMember {
  id:       number
  name:     string
  email:    string
  added_at: string
}

/** POST /student/team/external-members */
export interface AddExternalMemberPayload {
  name:  string
  email: string
}

export interface MyTeamIdea {
  id:          number
  code:        string
  title:       string
  field:       string
  description: string
  tech_stack:  string[]
}

export interface MyTeamSupervisor {
  id:    number
  name:  string
  email: string
  title: string | null
}

export interface MyTeam {
  id:              number
  name:            string
  status:          TeamReviewStatus
  status_label:    string
  rejection_reason: string | null
  reviewed_at:     string | null
  members_count:   number
  capacity:        number
  free_seats:      number
  academic_term:   string | null
  created_at:      string
  my_role:         string
  is_leader:       boolean
  idea:            MyTeamIdea | null
  supervisor:      MyTeamSupervisor | null
  team_members:    MyTeamMember[]
  /** أعضاء غير مسجّلين بالمنصة (اختياري حتى يدعمه الخادم) */
  external_members?: ExternalTeamMember[]
  pending_requests: number | null
}

export interface MyTeamResponse {
  team:     MyTeam | null
  message?: string
}

export interface TransferLeadershipPayload {
  student_id: number
}

// ===== JoinRequest =====

export type JoinRequestType   = 'request' | 'invitation'
export type JoinRequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled'

export interface JoinRequestTeam {
  id:         number
  name:       string
  idea_code:  string | null
  idea_title: string | null
  members:    number
  capacity:   number
}

export interface JoinRequestStudent {
  id:         number
  name:       string
  major:      string | null
  study_year: number | null
  skills:     string[]
}

export interface JoinRequest {
  id:           number
  type:         JoinRequestType
  type_label:   string
  status:       JoinRequestStatus
  status_label: string
  message:      string | null
  team:         JoinRequestTeam
  student:      JoinRequestStudent
  created_at:   string
  responded_at: string | null
}

export interface MyJoinRequestsResponse {
  sent_requests:       JoinRequest[]
  received_invitations: JoinRequest[]
}

export interface TeamJoinRequestsResponse {
  team:              { id: number; name: string }
  received_requests: JoinRequest[]
  sent_invitations:  JoinRequest[]
}

export interface JoinRequestResponse {
  message:      string
  join_request: JoinRequest
}

export interface SendJoinRequestPayload {
  message?: string
}

export interface InviteStudentPayload {
  student_id: number
  message?:   string
}

export interface AvailableStudent {
  id:         number
  name:       string
  major:      string | null
  study_year: number | null
  skills:     string[]
}

export interface AvailableStudentsResponse {
  students: AvailableStudent[]
  total:    number
}

// ===== Tasks =====

export type TaskStatus   = 'todo' | 'in_progress' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high'

export interface TaskAssignee {
  id:   number
  name: string
}

export interface TaskCreatedBy {
  name:  string
  type:  string
  label: string
}

export interface Task {
  id:            number
  title:         string
  description:   string | null
  status:        TaskStatus
  status_label:  string
  priority:      TaskPriority
  priority_label: string
  due_date:      string | null
  is_overdue:    boolean
  completed_at:  string | null
  assignee:      TaskAssignee | null
  is_mine:       boolean
  created_by:    TaskCreatedBy | null
  created_at:    string
}

export interface TaskSummary {
  total:       number
  todo:        number
  in_progress: number
  done:        number
  overdue:     number
  progress:    number
}

export interface TasksResponse {
  tasks:   Task[]
  summary: TaskSummary
}

export interface TaskResponse {
  message: string
  task:    Task
  summary?: TaskSummary
}

/** POST /student/team/tasks — أسماء الحقول مطابقة لـ StoreTaskRequest في الخادم */
export interface StoreTaskPayload {
  title:        string
  description?: string
  /** رقم الطالب المسؤول (عضو في الفريق) */
  assigned_to?: number | null
  priority?:    TaskPriority
  due_date?:    string
}

/** PATCH /student/team/tasks/{id} — كل الحقول اختيارية، والـ null يمسح القيمة */
export interface UpdateTaskPayload {
  title?:       string
  description?: string | null
  assigned_to?: number | null
  priority?:    TaskPriority
  due_date?:    string | null
}

export interface UpdateTaskStatusPayload {
  status: TaskStatus
}

// ===== Deadlines & Submissions =====

export interface Submission {
  id:            number
  version:       number
  original_name: string
  size:          number
  size_label:    string
  mime_type:     string
  notes:         string | null
  is_late:       boolean
  submitted_at:  string
  uploaded_by:   { id: number; name: string } | null
  is_graded:     boolean
  grade:         number | null
  feedback:      string | null
  graded_by:     string | null
  graded_at:     string | null
  is_returned:   boolean
  return_reason: string | null
  returned_at:   string | null
  download_url:  string
}

export type DeadlineStatus = 'not_submitted' | 'missed' | 'submitted' | 'late' | 'graded' | 'returned'

export interface Deadline {
  id:                  number
  title:               string
  description:         string | null
  due_at:              string
  is_past:             boolean
  days_left:           number
  allow_late:          boolean
  accepts_submissions: boolean
  max_score:           number | null
  status:              DeadlineStatus
  status_label:        string
  versions_count:      number
  latest_submission:   Submission | null
  versions?:           Submission[]
}

export interface DeadlinesResponse {
  has_team:  boolean
  deadlines: Deadline[]
}

export interface DeadlineDetailResponse {
  has_team: boolean
  deadline: Deadline
}

export interface SubmissionResponse {
  message:    string
  submission: Submission
}

export interface StoreSubmissionPayload {
  file:   File
  notes?: string
}

// ===== Dashboard =====

export interface DashboardStudent {
  id:       number
  name:     string
  greeting: string
  major:    string | null
}

export interface DashboardTeam {
  id:               number
  name:             string
  status:           TeamReviewStatus
  status_label:     string
  rejection_reason: string | null
  my_role:          string
  is_leader:        boolean
  members:          number
  capacity:         number
  idea:             { id: number; code: string; title: string }
  supervisor:       string | null
}

export interface DashboardProgress {
  percent:     number
  done:        number
  in_progress: number
  todo:        number
  total:       number
}

export interface DashboardTaskItem {
  id:             number
  title:          string
  status:         string
  status_label:   string
  priority:       string
  priority_label: string
  due_date:       string | null
  is_overdue:     boolean
}

export interface DashboardMyTasks {
  open_count:    number
  overdue_count: number
  items:         DashboardTaskItem[]
}

export interface DashboardNextDeadline {
  id:              number
  title:           string
  due_at:          string
  days_left:       number
  is_submitted:    boolean
  latest_version:  number | null
}

export interface DashboardNotes {
  open_count:   number
  urgent_count: number
  latest:       { id: number; title: string; priority: string; priority_label: string; created_at: string }[]
}

export interface DashboardInvitation {
  id:         number
  team:       string
  idea_title: string | null
  message:    string | null
  created_at: string
}

export interface DashboardMyIdeas {
  pending:  number
  approved: number
  rejected: number
}

/** GET /student/dashboard — طالب في فريق */
export interface DashboardWithTeam {
  student:        DashboardStudent
  academic_term:  string | null
  has_team:       true
  team:           DashboardTeam
  progress:       DashboardProgress
  my_tasks:       DashboardMyTasks
  next_deadline:  DashboardNextDeadline | null
  notes:          DashboardNotes
  /** null حتى يعتمدها رئيس اللجنة */
  final_grade?:   FinalGrade | null
  alerts:         { pending_join_requests: number | null }
}

/** GET /student/dashboard — طالب بدون فريق */
export interface DashboardNoTeam {
  student:          DashboardStudent
  academic_term:    string | null
  has_team:         false
  message:          string
  available_ideas:  number
  alerts:           { pending_invitations: number; my_pending_requests: number }
  invitations:      DashboardInvitation[]
  my_ideas:         DashboardMyIdeas
}

export type DashboardResponse = DashboardWithTeam | DashboardNoTeam

// ===== Supervisor Notes =====

export type NotePriority = 'normal' | 'important' | 'urgent'
export type NoteStatus   = 'open' | 'resolved'

/** كاتب الرد كما يرسله NoteReplyResource (للطالب والمشرف) */
export interface NoteReplyAuthor {
  type:  'student' | 'supervisor'
  label: string
  name:  string | null
}

export interface NoteReply {
  id:          number
  body:        string
  author:      NoteReplyAuthor
  is_mine:     boolean
  created_at:  string
}

export interface SupervisorNote {
  id:             number
  title:          string
  body:           string
  priority:       NotePriority
  priority_label: string
  status:         NoteStatus
  status_label:   string
  supervisor:     string | null
  related:        { type: 'submission' | 'task'; id: number; label: string } | null
  resolved_at:    string | null
  resolved_by:    string | null
  replies_count:  number
  replies?:       NoteReply[]
  created_at:     string
}

export interface NotesResponse {
  notes:   SupervisorNote[]
  summary: { open: number; urgent_open: number; resolved: number }
}

export interface NoteDetailResponse {
  note: SupervisorNote
}

export interface NoteReplyResponse {
  message: string
  reply:   NoteReply
}

export interface NoteResolveResponse {
  message: string
  note:    SupervisorNote
  summary: { open: number; urgent_open: number; resolved: number }
}

// ===== Final grade =====

export interface FinalGrade {
  supervisor_score:   number
  committee_score:    number
  final_score:        number
  passed:             boolean
  result_label:       string
  supervisor_weight:  number
  committee_weight:   number
  pass_mark:          number
  criteria:           { key: string; label: string; max: number; average: number }[]
  /** ملاحظات أعضاء اللجنة بدون أسمائهم */
  committee_feedback: string[]
  finalized_at:       string | null
}

export type FinalGradeResponse =
  | { is_published: false; message: string }
  | { is_published: true; final_grade: FinalGrade }
