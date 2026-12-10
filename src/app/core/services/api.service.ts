import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
  Candidate, Company, Interview, SupportAssignment,
  InterviewFeedback, InterviewResult, CandidateProgressionTree,
  CandidateCompleteJourney, NotificationItem, AuditLogItem, User,
  ForgotPasswordResponse, GenericMessageResponse
} from '../models/isms.models';

/**
 * Paginated response for listing users.
 */
interface UserListResponse {
  total: number;
  page: number;
  limit: number;
  pages: number;
  users: User[];
}


 @Injectable({
  providedIn: 'root'
})
export class ApiService {
  private base = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // -------------------------------------------------------------
  // System Diagnostics
  // -------------------------------------------------------------
  getHealth(): Observable<any> {
    return this.http.get(`${this.base}/health`);
  }

  getDbStatus(): Observable<any> {
    return this.http.get(`${this.base}/db-status`);
  }

  // -------------------------------------------------------------
  // Users
  // -------------------------------------------------------------
  getUsers(role?: string): Observable<UserListResponse> {
    let params = new HttpParams();
    if (role) params = params.set('role', role);
    return this.http.get<UserListResponse>(`${this.base}/users`, { params });
  }

  /**
   * Convenience method returning decoupled support member names (Admin & Team Lead).
   */
  getSupportMembers(): Observable<string[]> {
    return this.http.get<{ support_members: string[] }>(`${this.base}/assignments/support-members`).pipe(
      map((resp) => resp.support_members ?? [])
    );
  }

  createUser(data: any): Observable<User> {
    return this.http.post<User>(`${this.base}/users`, data);
  }

  // -------------------------------------------------------------
  // Companies
  // -------------------------------------------------------------
  getCompanies(page = 1, limit = 50, search?: string): Observable<{ companies: Company[]; total: number }> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (search) params = params.set('search', search);
    return this.http.get<{ companies: Company[]; total: number }>(`${this.base}/companies`, { params });
  }

  createCompany(data: { name: string; industry?: string; location?: string }): Observable<Company> {
    return this.http.post<Company>(`${this.base}/companies`, data);
  }

  // -------------------------------------------------------------
  // Candidates
  // -------------------------------------------------------------
  getCandidates(page = 1, limit = 50, search?: string): Observable<{ candidates: Candidate[]; total: number }> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (search) params = params.set('search', search);
    return this.http.get<{ candidates: Candidate[]; total: number }>(`${this.base}/candidates`, { params });
  }

  getCandidateProfile(id?: number): Observable<Candidate> {
    const url = id ? `${this.base}/candidates/${id}` : `${this.base}/candidates/me`;
    return this.http.get<Candidate>(url);
  }

  updateCandidateProfile(data: any, id?: number): Observable<Candidate> {
    const url = id ? `${this.base}/candidates/${id}` : `${this.base}/candidates/me`;
    return this.http.put<Candidate>(url, data);
  }

  // -------------------------------------------------------------
  // Interviews
  // -------------------------------------------------------------
  /** Candidate-scoped: returns only the logged-in candidate's interviews */
  getMyInterviews(status?: string, page?: number, limit?: number): Observable<{ interviews: Interview[]; total: number }> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    if (page !== undefined) params = params.set('page', page.toString());
    if (limit !== undefined) params = params.set('limit', limit.toString());
    return this.http.get<{ interviews: Interview[]; total: number }>(`${this.base}/interviews/my-interviews`, { params });
  }

  /** Admin/Team Lead: returns all interviews for verification and support assignment */
  getTeamInterviews(
    page = 1,
    limit = 100,
    status?: string,
    search?: string,
    supportMember?: string
  ): Observable<{ interviews: Interview[]; total: number; pages: number }> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (status) params = params.set('status', status);
    if (search) params = params.set('search', search);
    if (supportMember && supportMember !== 'All') {
      params = params.set('support_member', supportMember);
    }
    return this.http.get<{ interviews: Interview[]; total: number; pages: number }>(`${this.base}/assignments/interviews`, { params });
  }

  /** Admin/Team Lead: returns all interviews with optional filters */
  getInterviewsAdmin(page = 1, limit = 20, candidateId?: number, status?: string): Observable<{ interviews: Interview[]; total: number; pages: number }> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (candidateId) params = params.set('candidate_id', candidateId);
    if (status) params = params.set('status', status);
    return this.http.get<{ interviews: Interview[]; total: number; pages: number }>(`${this.base}/interviews`, { params });
  }

  /** @deprecated Use getMyInterviews() for candidate or getInterviewsAdmin() for admin */
  getInterviews(status?: string, candidateId?: number): Observable<{ interviews: Interview[]; total: number }> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    if (candidateId) params = params.set('candidate_id', candidateId);
    return this.http.get<{ interviews: Interview[]; total: number }>(`${this.base}/interviews`, { params });
  }

  getInterviewById(id: number): Observable<Interview> {
    return this.http.get<Interview>(`${this.base}/interviews/${id}`);
  }

  submitInterview(data: any): Observable<Interview> {
    return this.http.post<Interview>(`${this.base}/interviews`, data);
  }

  finalizeInterview(interviewId: number): Observable<Interview> {
    return this.http.post<Interview>(`${this.base}/interviews/${interviewId}/finalize`, {});
  }

  verifyInterview(id: number, data: { action: 'verify' | 'reject'; admin_remarks?: string; verification_notes?: string; [key: string]: any }): Observable<Interview> {
    return this.http.patch<Interview>(`${this.base}/interviews/${id}/verify`, data);
  }

  rescheduleInterview(id: number, data: any): Observable<Interview> {
    return this.http.put<Interview>(`${this.base}/interviews/${id}`, data);
  }

  // -------------------------------------------------------------
  // Assignments
  // -------------------------------------------------------------

  /**
   * Upload an interview attachment.
   * @param type 'candidate_email' | 'hr_invitation'
   * @param interviewId ID of the interview
   * @param file File to upload (JPG or PNG, max 5 MiB)
   */

  uploadAttachment(
    type: 'candidate_email' | 'hr_invitation',
    interviewId: number,
    file: File
  ): Observable<HttpEvent<any>> {
    const form = new FormData();
    form.append('file', file);
    form.append('interview_id', interviewId.toString());

    return this.http.post<any>(
      `${this.base}/attachments/${type}`,
      form,
      {
        reportProgress: true,
        observe: 'events'
      }
    );
  }

  listAttachments(interviewId: number): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.base}/attachments/list`,
      {
        params: new HttpParams()
          .set('interview_id', interviewId)
      }
    );
  }

  getAttachmentPreview(
    type: string,
    interviewId: number,
    versionToken?: string
  ): Observable<Blob> {
    let params = new HttpParams().set('interview_id', interviewId);
    if (versionToken) {
      params = params.set('v', versionToken);
    }
    return this.http.get(
      `${this.base}/attachments/preview/${type}`,
      {
        params,
        responseType: 'blob'
      }
    );
  }

  downloadAttachment(
    type: string,
    interviewId: number
  ): Observable<Blob> {
    return this.http.get(
      `${this.base}/attachments/download/${type}`,
      {
        params: new HttpParams()
          .set('interview_id', interviewId),
        responseType: 'blob'
      }
    );
  }

  verifyAttachment(
    type: string,
    interviewId: number,
    status: string,
    comment: string = '',
    expectedVersion?: string
  ): Observable<any> {
    let params = new HttpParams()
      .set('interview_id', interviewId)
      .set('status', status)
      .set('comment', comment);
    if (expectedVersion) {
      params = params.set('expected_version', expectedVersion);
    }

    return this.http.put(
      `${this.base}/attachments/verify/${type}`,
      null,
      { params }
    );
  }

  getAssignments(status?: string, supportMemberIdOrName?: number | string, page = 1, limit = 100): Observable<SupportAssignment[]> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (status) params = params.set('status', status);
    if (typeof supportMemberIdOrName === 'string' && supportMemberIdOrName && supportMemberIdOrName !== 'All') {
      params = params.set('support_member', supportMemberIdOrName);
    }
    return this.http.get<{ assignments: SupportAssignment[] }>(`${this.base}/assignments/my-assignments`, { params }).pipe(
      map((resp) => resp.assignments ?? [])
    );
  }

  getAssignmentHistory(interviewId: number): Observable<SupportAssignment[]> {
    return this.http.get<SupportAssignment[]>(`${this.base}/assignments/interview/${interviewId}/history`);
  }

  assignSupport(data: {
    interview_id: number;
    support_member_id?: number;
    support_member_name?: string;
    assignment_remarks?: string;
  }): Observable<SupportAssignment> {
    return this.http.post<SupportAssignment>(`${this.base}/assignments`, data);
  }

  reassignSupport(
    interviewId: number,
    data: {
      new_support_member_id?: number;
      new_support_member_name?: string;
      reassignment_remarks?: string;
    }
  ): Observable<SupportAssignment> {
    return this.http.put<SupportAssignment>(`${this.base}/assignments/interview/${interviewId}/reassign`, data);
  }

  updateAssignmentStatus(assignmentId: number, data: { status: string; completion_remarks?: string }): Observable<SupportAssignment> {
    return this.http.patch<SupportAssignment>(`${this.base}/assignments/${assignmentId}/status`, data);
  }

  // -------------------------------------------------------------
  // Feedback
  // -------------------------------------------------------------
  getFeedback(interviewId: number): Observable<InterviewFeedback> {
    return this.http.get<InterviewFeedback>(`${this.base}/feedback/interview/${interviewId}`);
  }

  submitFeedback(data: any): Observable<InterviewFeedback> {
    return this.http.post<InterviewFeedback>(`${this.base}/feedback`, data);
  }

  // -------------------------------------------------------------
  // Results
  // -------------------------------------------------------------
  getResult(interviewId: number): Observable<InterviewResult> {
    return this.http.get<InterviewResult>(`${this.base}/results/interview/${interviewId}`);
  }

  submitResult(data: any): Observable<InterviewResult> {
    return this.http.post<InterviewResult>(`${this.base}/results`, data);
  }

  verifyResult(resultId: number, data: { admin_verified_result: string; verification_remarks: string; clearance_date?: string }): Observable<InterviewResult> {
    return this.http.put<InterviewResult>(`${this.base}/results/${resultId}/verify`, data);
  }

  rejectResult(resultId: number, data: { verification_remarks: string }): Observable<InterviewResult> {
    return this.http.put<InterviewResult>(`${this.base}/results/${resultId}/reject`, data);
  }

  correctResult(resultId: number, data: { admin_verified_result: string; correction_reason: string; verification_remarks?: string }): Observable<InterviewResult> {
    return this.http.put<InterviewResult>(`${this.base}/results/${resultId}/correct`, data);
  }

  // -------------------------------------------------------------
  // Progression
  // -------------------------------------------------------------
  getProgressionTree(parentInterviewId: number): Observable<CandidateProgressionTree> {
    return this.http.get<CandidateProgressionTree>(`${this.base}/progression/tree/${parentInterviewId}`);
  }

  scheduleNextRound(data: any): Observable<any> {
    return this.http.post(`${this.base}/progression/next-round`, data);
  }

  // -------------------------------------------------------------
  // Candidate Journey
  // -------------------------------------------------------------
  getMyJourney(): Observable<CandidateCompleteJourney> {
    return this.http.get<CandidateCompleteJourney>(`${this.base}/journey/my-journey`);
  }

  getCandidateJourney(candidateId: number): Observable<CandidateCompleteJourney> {
    return this.http.get<CandidateCompleteJourney>(`${this.base}/journey/candidate/${candidateId}`);
  }

  // -------------------------------------------------------------
  // Notifications
  // -------------------------------------------------------------
  getNotifications(
    unreadOnly = false,
    page = 1,
    limit = 50
  ): Observable<{ notifications: NotificationItem[]; total: number; unread_count: number }> {
    const params = new HttpParams()
      .set('unread_only', unreadOnly)
      .set('page', page)
      .set('limit', limit);
    return this.http.get<{ notifications: NotificationItem[]; total: number; unread_count: number }>(`${this.base}/notifications`, { params });
  }

  getUnreadNotificationCount(): Observable<{ unread_count: number }> {
    return this.http.get<{ unread_count: number }>(`${this.base}/notifications/unread-count`);
  }

  markNotificationAsRead(id: number): Observable<NotificationItem> {
    return this.http.put<NotificationItem>(`${this.base}/notifications/${id}/read`, {});
  }

  markAllNotificationsAsRead(): Observable<any> {
    return this.http.put(`${this.base}/notifications/read-all`, {});
  }

  // -------------------------------------------------------------
  // Audit Logs
  // -------------------------------------------------------------
  getAuditLogs(page = 1, limit = 20, module?: string): Observable<{ logs: AuditLogItem[]; total: number }> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (module) params = params.set('module', module);
    return this.http.get<{ logs: AuditLogItem[]; total: number }>(`${this.base}/audit-logs`, { params });
  }
  // -------------------------------------------------------------
  // Reporting Endpoints
  // -------------------------------------------------------------
  private buildReportingParams(filters?: Record<string, any>): HttpParams {
    let params = new HttpParams();
    if (!filters) return params;
    for (const [key, val] of Object.entries(filters)) {
      if (val !== undefined && val !== null && val !== '') {
        params = params.set(key, String(val));
      }
    }
    return params;
  }

  getReportingSummary(filters?: Record<string, any>): Observable<any> {
    const params = this.buildReportingParams(filters);
    return this.http.get<any>(`${this.base}/reporting/summary`, { params });
  }

  getCompanyStats(): Observable<any> {
    return this.http.get<any>(`${this.base}/reporting/company-stats`);
  }

  getInterviewStatus(): Observable<any> {
    return this.http.get<any>(`${this.base}/reporting/interview-status`);
  }

  getTrends(startDate: string, endDate: string, filters?: Record<string, any>): Observable<any> {
    const params = this.buildReportingParams({ ...filters, start_date: startDate, end_date: endDate });
    return this.http.get<any>(`${this.base}/reporting/trends`, { params });
  }

  exportReportingCsv(filters?: Record<string, any>): Observable<Blob> {
    const params = this.buildReportingParams(filters);
    return this.http.get(`${this.base}/reporting/export`, { params, responseType: 'blob' });
  }

  // -------------------------------------------------------------
  // Password Reset
  // -------------------------------------------------------------
  forgotPassword(email: string): Observable<ForgotPasswordResponse> {
    return this.http.post<ForgotPasswordResponse>(`${this.base}/auth/forgot-password`, { email });
  }

  public resetPassword(token: string, newPassword: string, confirmNewPassword: string): Observable<GenericMessageResponse> {
    return this.http.post<GenericMessageResponse>(`${this.base}/auth/reset-password`, {
      token,
      new_password: newPassword,
      confirm_new_password: confirmNewPassword
    });
  }

  public changePassword(oldPassword: string, newPassword: string, confirmNewPassword: string): Observable<GenericMessageResponse> {
    return this.http.put<GenericMessageResponse>(`${this.base}/auth/change-password`, {
      old_password: oldPassword,
      new_password: newPassword,
      confirm_new_password: confirmNewPassword
    });
  }

  // -------------------------------------------------------------
  // Audit Log Export (Admin only)
  // -------------------------------------------------------------
  exportAuditLogs(module?: string, action?: string, userId?: number): Observable<Blob> {
    let params = new HttpParams();
    if (module) params = params.set('module', module);
    if (action) params = params.set('action', action);
    if (userId) params = params.set('user_id', userId.toString());
    return this.http.get(`${this.base}/audit-logs/export`, { params, responseType: 'blob' });
  }
}
