import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { SupportAssignment } from '../../core/models/isms.models';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-support-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#E4E4E7]">
        <div>
          <h2 class="text-lg font-semibold text-[#27272A]">Assigned Interviews</h2>
          <p class="text-xs text-[#71717A] mt-0.5">Active support assignments, status updates, feedback, and outcomes</p>
        </div>
        <button type="button" (click)="loadAssignments()" [disabled]="loading" class="btn-secondary text-xs">
          {{ loading ? 'Refreshing...' : 'Refresh' }}
        </button>
      </div>

      <div *ngIf="msg" class="p-3 bg-[#ECFDF5] border border-emerald-200 text-[#15803D] rounded-md text-xs flex justify-between items-center">
        <span>{{ msg }}</span>
        <button type="button" (click)="msg = ''" class="font-bold ml-4">&times;</button>
      </div>

      <div *ngIf="errorMsg" class="p-3 bg-red-50 border border-red-200 text-[#DC2626] rounded-md text-xs flex justify-between items-center">
        <span>{{ errorMsg }}</span>
        <button type="button" (click)="errorMsg = ''" class="font-bold ml-4">&times;</button>
      </div>

      <div class="table-container">
        <div class="hidden md:block overflow-x-auto">
          <table class="min-w-full divide-y divide-[#E4E4E7]">
            <thead class="table-header">
              <tr>
                <th class="px-4 py-2.5 text-left">Interview ID</th>
                <th class="px-4 py-2.5 text-left">Candidate</th>
                <th class="px-4 py-2.5 text-left">Company &amp; Role</th>
                <th class="px-4 py-2.5 text-left">Schedule</th>
                <th class="px-4 py-2.5 text-left">Support Status</th>
                <th class="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#E4E4E7]">
              <tr *ngFor="let item of assignments" class="table-row">
                <td class="table-cell font-mono text-xs font-semibold text-[#047857]">{{ item.interview_code || ('INT #' + item.interview_id) }}</td>
                <td class="table-cell">
                  <div class="font-medium text-[#27272A]">{{ item.candidate_name || 'Candidate' }}</div>
                  <div *ngIf="item.candidate_mobile" class="text-xs text-[#71717A]">{{ item.candidate_mobile }}</div>
                </td>
                <td class="table-cell">
                  <div class="text-[#27272A]">{{ item.company_name || 'Client Company' }}</div>
                  <div class="text-xs text-[#71717A]">{{ item.job_role || '' }} &middot; {{ item.round || 'L1' }}</div>
                  <div *ngIf="item.assignment_remarks" class="text-[11px] text-[#B45309] mt-0.5">Note: {{ item.assignment_remarks }}</div>
                </td>
                <td class="table-cell text-xs text-[#71717A]">
                  <div>{{ item.interview_date || '-' }}</div>
                  <div>{{ item.interview_time || '' }}</div>
                </td>
                <td class="table-cell">
                  <span class="badge"
                    [ngClass]="{
                      'badge-success': item.status === 'Completed',
                      'badge-warning': item.status === 'In Progress' || item.status === 'Assigned' || item.status === 'Not Started',
                      'badge-danger': item.status === 'Issue' || item.status === 'No-show'
                    }">
                    {{ item.status }}
                  </span>
                </td>
                <td class="table-cell text-right space-x-1.5 whitespace-nowrap">
                  <button type="button" (click)="openStatusModal(item)" class="btn-secondary py-1 px-2.5 text-xs">Status</button>
                  <button type="button" (click)="openFeedbackModal(item)" class="btn-ghost py-1 px-2.5 text-xs">Feedback</button>
                  <button type="button" (click)="openResultModal(item)" class="btn-primary py-1 px-2.5 text-xs">Result</button>
                </td>
              </tr>
              <tr *ngIf="assignments.length === 0">
                <td colspan="6" class="px-4 py-10 text-center text-xs text-[#71717A]">No active interview assignments found.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Mobile Cards -->
        <div class="md:hidden divide-y divide-[#E4E4E7]">
          <div *ngFor="let item of assignments" class="p-4 space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div>
                <span class="font-mono text-xs font-semibold text-[#047857]">{{ item.interview_code || ('INT #' + item.interview_id) }}</span>
                <div class="font-medium text-sm text-[#27272A]">{{ item.candidate_name || 'Candidate' }}</div>
                <div class="text-xs text-[#71717A]">{{ item.company_name || 'Client Company' }} &middot; {{ item.round || 'L1' }}</div>
              </div>
              <span class="badge"
                [ngClass]="{
                  'badge-success': item.status === 'Completed',
                  'badge-warning': item.status === 'In Progress' || item.status === 'Assigned' || item.status === 'Not Started',
                  'badge-danger': item.status === 'Issue' || item.status === 'No-show'
                }">
                {{ item.status }}
              </span>
            </div>
            <div class="text-xs text-[#71717A]" *ngIf="item.interview_date">{{ item.interview_date }} &middot; {{ item.interview_time }}</div>
            <div class="flex flex-wrap gap-2 pt-1">
              <button type="button" (click)="openStatusModal(item)" class="btn-secondary py-1 px-2.5 text-xs">Status</button>
              <button type="button" (click)="openFeedbackModal(item)" class="btn-ghost py-1 px-2.5 text-xs">Feedback</button>
              <button type="button" (click)="openResultModal(item)" class="btn-primary py-1 px-2.5 text-xs">Result</button>
            </div>
          </div>
          <div *ngIf="assignments.length === 0" class="px-4 py-10 text-center text-xs text-[#71717A]">No active interview assignments found.</div>
        </div>
      </div>

      <!-- Status Modal -->
      <div *ngIf="selectedAssignment && activeModal === 'status'" class="modal-overlay">
        <div class="modal-container max-w-md">
          <h3 class="text-base font-semibold text-[#27272A]">Update Support Status</h3>
          <div>
            <label class="form-label">Status</label>
            <select [(ngModel)]="newStatus" name="newStatus" class="form-input">
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Issue">Issue Faced</option>
              <option value="No-show">Candidate No-show</option>
            </select>
          </div>
          <div>
            <label class="form-label">Remarks</label>
            <textarea [(ngModel)]="statusRemarks" name="statusRemarks" rows="3" class="form-input" placeholder="Operational notes..."></textarea>
          </div>
          <div class="flex justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <button type="button" (click)="closeModal()" class="btn-secondary text-xs">Cancel</button>
            <button type="button" (click)="submitStatusUpdate()" class="btn-primary text-xs">Update Status</button>
          </div>
        </div>
      </div>

      <!-- Feedback Modal -->
      <div *ngIf="selectedAssignment && activeModal === 'feedback'" class="modal-overlay">
        <div class="modal-container max-w-lg max-h-[90vh] overflow-y-auto">
          <h3 class="text-base font-semibold text-[#27272A]">Submit Technical Feedback</h3>
          <div>
            <label class="form-label">General Questions Asked</label>
            <textarea [(ngModel)]="feedbackData.interview_questions" name="interview_questions" rows="2" class="form-input"></textarea>
          </div>
          <div>
            <label class="form-label">Technical Topics &amp; Coding</label>
            <textarea [(ngModel)]="feedbackData.technical_questions" name="technical_questions" rows="2" class="form-input"></textarea>
          </div>
          <div>
            <label class="form-label">Support Experience</label>
            <textarea [(ngModel)]="feedbackData.interview_experience" name="interview_experience" rows="2" class="form-input"></textarea>
          </div>
          <div>
            <label class="form-label">Reported Result *</label>
            <select [(ngModel)]="feedbackData.candidate_reported_result" name="candidate_reported_result" class="form-input">
              <option value="Cleared">Cleared</option>
              <option value="Rejected">Rejected</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
          <div class="flex justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <button type="button" (click)="closeModal()" class="btn-secondary text-xs">Cancel</button>
            <button type="button" (click)="submitFeedback()" class="btn-primary text-xs">Submit Feedback</button>
          </div>
        </div>
      </div>

      <!-- Result Modal -->
      <div *ngIf="selectedAssignment && activeModal === 'result'" class="modal-overlay">
        <div class="modal-container max-w-md">
          <h3 class="text-base font-semibold text-[#27272A]">Submit Interview Outcome</h3>
          <div>
            <label class="form-label">Reported Outcome *</label>
            <select [(ngModel)]="resultOutcome" name="resultOutcome" class="form-input">
              <option value="Selected">Selected / Cleared</option>
              <option value="Rejected">Rejected</option>
              <option value="On Hold">On Hold</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
          <div>
            <label class="form-label">Observations</label>
            <textarea [(ngModel)]="resultRemarks" name="resultRemarks" rows="3" class="form-input" placeholder="Outcome notes..."></textarea>
          </div>
          <div class="flex justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <button type="button" (click)="closeModal()" class="btn-secondary text-xs">Cancel</button>
            <button type="button" (click)="submitResult()" class="btn-primary text-xs">Submit Result</button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class SupportDashboardComponent implements OnInit {
  assignments: SupportAssignment[] = [];
  selectedAssignment: SupportAssignment | null = null;
  activeModal: 'status' | 'feedback' | 'result' | null = null;

  newStatus = 'Completed';
  statusRemarks = '';

  feedbackData = {
    interview_questions: '',
    technical_questions: '',
    interview_experience: '',
    candidate_reported_result: 'Cleared'
  };

  resultOutcome = 'Selected';
  resultRemarks = '';

  msg = '';
  errorMsg = '';
  loading = false;

  constructor(private api: ApiService, private auth: AuthService) {}

  ngOnInit(): void {
    this.loadAssignments();
  }

  loadAssignments(): void {
    this.loading = true;
    this.errorMsg = '';
    const user = this.auth.currentUserValue;
    this.api.getAssignments(undefined, user?.id).subscribe({
      next: (res) => {
        this.loading = false;
        this.assignments = res || [];
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err.error?.detail || 'Failed to load assigned interviews.';
      }
    });
  }

  openStatusModal(asgn: SupportAssignment): void {
    this.selectedAssignment = asgn;
    this.activeModal = 'status';
    this.newStatus = asgn.status;
  }

  openFeedbackModal(asgn: SupportAssignment): void {
    this.selectedAssignment = asgn;
    this.activeModal = 'feedback';
  }

  openResultModal(asgn: SupportAssignment): void {
    this.selectedAssignment = asgn;
    this.activeModal = 'result';
  }

  closeModal(): void {
    this.selectedAssignment = null;
    this.activeModal = null;
  }

  submitStatusUpdate(): void {
    if (!this.selectedAssignment) return;
    this.api.updateAssignmentStatus(this.selectedAssignment.id, {
      status: this.newStatus,
      completion_remarks: this.statusRemarks
    }).subscribe({
      next: () => {
        this.msg = `Assignment status updated to ${this.newStatus}.`;
        this.closeModal();
        this.loadAssignments();
      },
      error: (err) => { this.errorMsg = err.error?.detail || 'Failed to update status.'; }
    });
  }

  submitFeedback(): void {
    if (!this.selectedAssignment) return;
    this.api.submitFeedback({
      interview_id: this.selectedAssignment.interview_id,
      ...this.feedbackData
    }).subscribe({
      next: () => {
        this.msg = `Feedback submitted for interview #${this.selectedAssignment?.interview_id}.`;
        this.closeModal();
      },
      error: (err) => { this.errorMsg = err.error?.detail || 'Failed to submit feedback.'; }
    });
  }

  submitResult(): void {
    if (!this.selectedAssignment) return;
    this.api.submitResult({
      interview_id: this.selectedAssignment.interview_id,
      candidate_reported_result: this.resultOutcome,
      support_member_update: this.resultRemarks
    }).subscribe({
      next: () => {
        this.msg = 'Interview result submitted.';
        this.closeModal();
      },
      error: (err) => { this.errorMsg = err.error?.detail || 'Failed to submit result.'; }
    });
  }
}
