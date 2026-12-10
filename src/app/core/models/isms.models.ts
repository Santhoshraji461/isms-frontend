export type UserRole = 'ADMIN' | 'TEAM_LEAD' | 'HR' | 'SUPPORT_MEMBER' | 'SUPPORT' | 'CANDIDATE';

export interface User {
  id: number;
  email: string;
  full_name: string;
  mobile_number?: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Candidate {
  id: number;
  candidate_id: string; // e.g. CAN0001
  user_id: number;
  full_name: string;
  email: string;
  mobile_number: string;
  experience_years?: number;
  primary_skill?: string;
  secondary_skills?: string;
  current_company?: string;
  current_ctc?: string;
  expected_ctc?: string;
  notice_period_days?: number;
  resume_url?: string;
  linkedin_url?: string;
  city?: string;
  status: string;
  created_at: string;
}

export interface Company {
  id: number;
  name: string;
  industry?: string;
  location?: string;
  is_active: boolean;
  created_at: string;
}

export interface InterviewActiveAssignment {
  assignment_id: number;
  support_member_id: number;
  support_member_name?: string;
  status: string;
  assignment_remarks?: string;
  completion_remarks?: string;
  completion_time?: string;
}

export interface InterviewScheduleHistoryItem {
  id: number;
  interview_id: number;
  previous_date: string;
  previous_time: string;
  previous_timezone?: string;
  changed_by_user_id?: number;
  changed_by_name?: string;
  reason?: string;
  created_at: string;
}

export interface Interview {
  id: number;
  interview_id: string; // e.g. INT0001
  candidate_id: number;
  candidate_name?: string;
  candidate_code?: string;
  company_id: number;
  company_name?: string;
  job_role: string;
  technology: string;
  round: string;
  interview_date: string;
  interview_time: string;
  timezone: string;
  meeting_link?: string;
  hr_email?: string;
  hr_contact?: string;
  additional_remarks?: string;
  status: string; // Scheduled, Verified, Rejected, Rescheduled, Cancelled, Completed
  final_result?: string | null;
  result_verification_status?: string | null;
  verification_notes?: string;
  parent_interview_id?: number;
  active_assignment?: InterviewActiveAssignment | null;
  schedule_history?: InterviewScheduleHistoryItem[];
  created_at: string;
}

export interface SupportAssignment {
  id: number;
  interview_id: number;
  interview_code?: string;
  candidate_name?: string;
  candidate_code?: string;
  candidate_mobile?: string;
  company_name?: string;
  job_role?: string;
  technology?: string;
  round?: string;
  interview_date?: string;
  interview_time?: string;
  meeting_link?: string;
  hr_contact?: string;
  support_member_id: number;
  support_member_name?: string;
  assigned_by_user_id?: number;
  assigned_by_name?: string;
  status: string; // Not Started, In Progress, Completed, Issue, No-show
  assignment_remarks?: string;
  completion_remarks?: string;
  completion_time?: string;
  is_active: boolean;
  created_at: string;
}

export interface InterviewFeedback {
  id: number;
  interview_id: number;
  interview_code?: string;
  candidate_id: number;
  candidate_name?: string;
  company_name?: string;
  round?: string;
  interview_questions?: string;
  technical_questions?: string;
  interview_experience?: string;
  technical_issues?: string;
  additional_remarks?: string;
  candidate_reported_result: string;
  version: number;
  created_at: string;
}

export interface InterviewResult {
  id: number;
  interview_id: number;
  interview_code?: string;
  candidate_id?: number;
  candidate_name?: string;
  company_name?: string;
  round?: string;
  candidate_reported_result: string;
  support_member_update?: string;
  admin_verified_result: string;
  clearance_date?: string;
  verified_by_user_id?: number;
  verified_by_name?: string;
  verification_remarks?: string;
  verification_status: string;
  created_at: string;
}

export interface ProgressionRoundNode {
  id: number;
  interview_id: string;
  round: string;
  interview_date: string;
  interview_time: string;
  status: string;
  parent_interview_id?: number;
  candidate_id: number;
  candidate_name?: string;
  candidate_code?: string;
  company_id: number;
  company_name?: string;
  reported_result?: string;
  verified_result?: string;
  verification_status?: string;
}

export interface CandidateProgressionTree {
  candidate_id: number;
  candidate_name?: string;
  candidate_code?: string;
  company_id: number;
  company_name?: string;
  job_role: string;
  total_rounds: number;
  current_round: string;
  is_completed: boolean;
  progression_status: string;
  rounds: ProgressionRoundNode[];
}

export interface JourneyEvent {
  event_id: string;
  event_type: string;
  title: string;
  description: string;
  timestamp: string;
  round?: string;
  interview_id?: number;
  interview_code?: string;
  status?: string;
  actor_role?: string;
}

export interface ProcessJourney {
  company_id: number;
  company_name: string;
  job_role: string;
  current_round: string;
  current_status: string;
  is_completed: boolean;
  final_verified_result?: string;
  total_rounds: number;
  events: JourneyEvent[];
}

export interface CandidateCompleteJourney {
  candidate_id: number;
  candidate_code: string;
  candidate_name: string;
  email: string;
  mobile_number: string;
  registered_at: string;
  total_processes: number;
  processes: ProcessJourney[];
  unified_timeline: JourneyEvent[];
}

export interface NotificationItem {
  id: number;
  user_id: number;
  title: string;
  message: string;
  type: string;
  link?: string;
  is_read: boolean;
  interview_id?: number | null;
  interview_code?: string | null;
  company_name?: string | null;
  interview_round?: string | null;
  interview_date?: string | null;
  interview_time?: string | null;
  reminder_id?: number | null;
  created_at: string;
}

export interface AuditLogItem {
  id: number;
  user_id?: number;
  user_role?: string;
  action: string;
  module: string;
  record_id?: string;
  previous_value?: string;
  new_value?: string;
  ip_address?: string;
  created_at: string;
}

export interface GenericMessageResponse {
  message: string;
}

export interface ForgotPasswordResponse {
  message: string;
  reset_token?: string;
  expires_in_minutes: number;
}
