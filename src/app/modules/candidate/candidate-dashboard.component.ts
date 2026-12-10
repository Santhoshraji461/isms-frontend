import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import { Candidate, Interview } from '../../core/models/isms.models';

@Component({
  selector: 'app-candidate-dashboard',
  template: `
    <div class="page-wrapper">
      <app-page-header
        title="Candidate Dashboard"
        subtitle="Upcoming schedule, assigned support, and approved outcomes">
        <a routerLink="/candidate/journey" class="btn-secondary">My Journey</a>
        <a routerLink="/candidate/schedule" class="btn-primary">+ Schedule Interview</a>
      </app-page-header>

      <app-alert *ngIf="errorMessage" type="error" [message]="errorMessage"></app-alert>
      <app-spinner *ngIf="loading" label="Loading your interviews..."></app-spinner>

      <ng-container *ngIf="!loading">
        <!-- 4 Simple Operational Summary Cards -->
        <div *ngIf="interviews.length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="kpi-card">
            <div class="text-xs font-medium text-[#71717A]">Upcoming Interview</div>
            <div *ngIf="nextUpcoming; else noUpcomingTpl" class="mt-1">
              <div class="text-sm font-semibold text-[#27272A] truncate">{{ nextUpcoming.company_name }} ({{ nextUpcoming.round }})</div>
              <div class="text-xs text-[#047857] mt-0.5">{{ nextUpcoming.interview_date }} &middot; {{ nextUpcoming.interview_time }}</div>
            </div>
            <ng-template #noUpcomingTpl>
              <div class="text-sm font-medium text-[#71717A] mt-1">None scheduled</div>
            </ng-template>
          </div>

          <app-kpi-card
            label="Pending Actions"
            [value]="pendingActionCount"
            [tone]="pendingActionCount > 0 ? 'warning' : 'default'">
          </app-kpi-card>

          <div class="kpi-card">
            <div class="text-xs font-medium text-[#71717A]">Assigned Support</div>
            <div class="text-sm font-semibold text-[#27272A] mt-1">
              {{ latestSupportName || 'Not yet assigned' }}
            </div>
            <div *ngIf="latestSupportStatus" class="text-xs text-[#71717A] mt-0.5">{{ latestSupportStatus }}</div>
          </div>

          <div class="kpi-card">
            <div class="text-xs font-medium text-[#71717A]">Latest Approved Result</div>
            <div *ngIf="latestApprovedInterview; else noApprovedResTpl" class="mt-1 flex items-center gap-2">
              <app-status-badge [status]="latestApprovedInterview.final_result || ''"></app-status-badge>
              <span class="text-xs text-[#71717A] truncate">{{ latestApprovedInterview.company_name }}</span>
            </div>
            <ng-template #noApprovedResTpl>
              <div class="text-sm font-medium text-[#71717A] mt-1">Pending outcome</div>
            </ng-template>
          </div>
        </div>

        <!-- Pending / Correction Notice -->
        <div *ngIf="pendingActionCount > 0"
          class="p-3.5 rounded-lg bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#B45309]">
          <span>You have {{ pendingActionCount }} interview(s) awaiting screenshot verification or action. Review status in My Journey.</span>
          <a routerLink="/candidate/journey" class="font-semibold text-[#047857] hover:underline shrink-0">Open My Journey &rarr;</a>
        </div>

        <!-- Empty State -->
        <div *ngIf="interviews.length === 0" class="bg-white rounded-lg border border-[#E4E4E7] shadow-card p-6">
          <app-empty-state
            title="No interviews scheduled yet"
            description="Schedule your first interview and upload mandatory email screenshots for support assignment.">
            <a routerLink="/candidate/schedule" class="btn-primary">+ Schedule Interview</a>
          </app-empty-state>
        </div>

        <!-- My Interviews Table -->
        <div *ngIf="interviews.length > 0" class="table-container">
          <div class="px-4 py-3 border-b border-[#E4E4E7] flex items-center justify-between">
            <h3 class="text-sm font-semibold text-[#27272A]">My Interviews</h3>
            <a routerLink="/candidate/journey" class="text-xs font-medium text-[#047857] hover:text-[#065F46]">Screenshots &amp; Timeline</a>
          </div>
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-[#E4E4E7]">
              <thead class="table-header">
                <tr>
                  <th class="px-4 py-2.5 text-left">ID</th>
                  <th class="px-4 py-2.5 text-left">Company</th>
                  <th class="px-4 py-2.5 text-left">Role &amp; Round</th>
                  <th class="px-4 py-2.5 text-left">Date &amp; Time</th>
                  <th class="px-4 py-2.5 text-left">Status</th>
                  <th class="px-4 py-2.5 text-left">Support</th>
                  <th class="px-4 py-2.5 text-left">Approved Result</th>
                  <th class="px-4 py-2.5 text-left">Meeting</th>
                  <th class="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E4E4E7]">
                <tr *ngFor="let item of interviews" class="table-row">
                  <td class="table-cell font-mono text-xs font-semibold text-[#047857]">{{ item.interview_id }}</td>
                  <td class="table-cell font-medium text-[#27272A]">{{ item.company_name || 'Client Company' }}</td>
                  <td class="table-cell">
                    <div class="text-[#27272A]">{{ item.job_role }}</div>
                    <div class="text-xs text-[#71717A]">{{ item.round }}</div>
                  </td>
                  <td class="table-cell text-xs text-[#71717A]">
                    <div class="font-medium text-[#27272A]">{{ item.interview_date }}</div>
                    <div>{{ item.interview_time }}</div>
                  </td>
                  <td class="table-cell">
                    <app-status-badge [status]="item.status"></app-status-badge>
                  </td>
                  <td class="table-cell text-xs">
                    <div *ngIf="item.active_assignment?.support_member_name; else dashUnassigned">
                      <div class="font-medium text-[#27272A]">{{ item.active_assignment?.support_member_name }}</div>
                      <div class="text-[11px] text-[#71717A]">{{ item.active_assignment?.status || 'Not Started' }}</div>
                    </div>
                    <ng-template #dashUnassigned>
                      <span class="text-[#71717A]">Pending</span>
                    </ng-template>
                  </td>
                  <td class="table-cell text-xs">
                    <app-status-badge *ngIf="item.result_verification_status === 'Verified' && item.final_result; else pendingRes"
                      [status]="item.final_result">
                    </app-status-badge>
                    <ng-template #pendingRes>
                      <span class="text-[#71717A]">Pending</span>
                    </ng-template>
                  </td>
                  <td class="table-cell text-xs">
                    <a *ngIf="item.meeting_link" [href]="item.meeting_link" target="_blank" rel="noopener noreferrer"
                      class="text-[#047857] hover:underline font-medium">
                      Join Call
                    </a>
                    <span *ngIf="!item.meeting_link" class="text-[#71717A]">-</span>
                  </td>
                  <td class="table-cell text-right text-xs whitespace-nowrap space-x-1.5">
                    <button *ngIf="canModifySchedule(item)" (click)="openScheduleModal(item, 'reschedule')" class="btn-secondary py-1 px-2 text-xs">
                      Reschedule
                    </button>
                    <button *ngIf="canModifySchedule(item)" (click)="openScheduleModal(item, 'cancel')" class="btn-danger py-1 px-2 text-xs">
                      Cancel
                    </button>
                    <a *ngIf="canScheduleNextRound(item)"
                      [routerLink]="['/candidate/schedule']"
                      [queryParams]="{ parentInterviewId: item.id }"
                      class="btn-primary py-1 px-2.5 text-xs">
                      Schedule Next Round
                    </a>
                    <span *ngIf="!canModifySchedule(item) && !canScheduleNextRound(item)" class="text-[#71717A]">—</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </ng-container>

      <!-- Reschedule / Cancel Modal -->
      <div *ngIf="activeInterview" class="modal-overlay">
        <div class="modal-container max-w-md">
          <div class="flex justify-between items-center pb-2 border-b border-[#E4E4E7]">
            <h3 class="text-base font-semibold text-[#27272A]">
              {{ modalMode === 'cancel' ? 'Cancel Interview' : 'Reschedule Interview' }} &mdash; {{ activeInterview.interview_id }}
            </h3>
            <button type="button" (click)="closeScheduleModal()" class="text-[#71717A] hover:text-[#27272A] text-lg">&times;</button>
          </div>
          <app-alert *ngIf="modalError" type="error" [message]="modalError"></app-alert>

          <ng-container *ngIf="modalMode === 'reschedule'">
            <div>
              <label class="form-label">New Interview Date *</label>
              <input type="date" [(ngModel)]="rescheduleForm.interview_date" class="form-input" />
            </div>
            <div>
              <label class="form-label">New Interview Time *</label>
              <input type="text" [(ngModel)]="rescheduleForm.interview_time" placeholder="e.g. 02:30 PM" class="form-input" />
            </div>
            <div>
              <label class="form-label">Meeting Link</label>
              <input type="url" [(ngModel)]="rescheduleForm.meeting_link" placeholder="https://meet.google.com/..." class="form-input" />
            </div>
          </ng-container>

          <div>
            <label class="form-label">{{ modalMode === 'cancel' ? 'Cancellation Reason *' : 'Reschedule Reason *' }}</label>
            <textarea [(ngModel)]="rescheduleForm.reschedule_reason" rows="2" class="form-input"
              placeholder="Provide reason for schedule change..."></textarea>
          </div>

          <div class="flex justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <button type="button" (click)="closeScheduleModal()" class="btn-secondary text-xs">Close</button>
            <button type="button" (click)="submitScheduleChange()" [disabled]="submittingChange"
              [ngClass]="modalMode === 'cancel' ? 'btn-danger' : 'btn-primary'" class="text-xs">
              {{ submittingChange ? 'Saving...' : (modalMode === 'cancel' ? 'Confirm Cancel' : 'Confirm Reschedule') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class CandidateDashboardComponent implements OnInit {
  candidate: Candidate | null = null;
  interviews: Interview[] = [];
  loading = true;
  errorMessage = '';
  activeInterview: Interview | null = null;
  modalMode: 'reschedule' | 'cancel' = 'reschedule';
  submittingChange = false;
  modalError = '';
  rescheduleForm = {
    interview_date: '',
    interview_time: '',
    meeting_link: '',
    reschedule_reason: ''
  };

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getCandidateProfile().subscribe({
      next: (c) => {
        this.candidate = c;
        if (c) {
          this.api.getMyInterviews().subscribe({
            next: (res) => {
              this.interviews = res.interviews || [];
              this.loading = false;
            },
            error: (err) => {
              this.errorMessage = err?.error?.detail || 'Failed to load your interviews.';
              this.loading = false;
            }
          });
        } else {
          this.loading = false;
        }
      },
      error: (err) => {
        this.errorMessage = err?.error?.detail || 'Failed to load candidate profile.';
        this.loading = false;
      }
    });
  }

  get nextUpcoming(): Interview | undefined {
    const today = new Date().toISOString().slice(0, 10);
    return this.interviews.find(i => i.status !== 'Cancelled' && i.status !== 'Completed' && i.interview_date >= today);
  }

  get pendingActionCount(): number {
    return this.interviews.filter(i => i.status === 'Submitted' || i.status === 'Pending Verification' || i.status === 'Rescheduled').length;
  }

  get latestSupportName(): string {
    const iv = this.nextUpcoming || this.interviews[0];
    return iv?.active_assignment?.support_member_name || '';
  }

  get latestSupportStatus(): string {
    const iv = this.nextUpcoming || this.interviews[0];
    return iv?.active_assignment?.status || '';
  }

  get latestApprovedInterview(): Interview | undefined {
    return this.interviews.find(i => i.result_verification_status === 'Verified' && i.final_result);
  }

  canScheduleNextRound(item: Interview): boolean {
    const eligible =
      item.result_verification_status === 'Verified' &&
      (item.final_result === 'Selected' || item.final_result === 'Cleared') &&
      (item.round || '').toUpperCase() !== 'HR';
    if (!eligible) return false;
    return !this.interviews.some((iv) => iv.parent_interview_id === item.id);
  }

  canModifySchedule(item: Interview): boolean {
    return (
      item.status !== 'Cancelled' &&
      item.status !== 'Rejected' &&
      item.result_verification_status !== 'Verified'
    );
  }

  openScheduleModal(item: Interview, mode: 'reschedule' | 'cancel'): void {
    this.activeInterview = item;
    this.modalMode = mode;
    this.modalError = '';
    this.rescheduleForm = {
      interview_date: item.interview_date || '',
      interview_time: item.interview_time || '',
      meeting_link: item.meeting_link || '',
      reschedule_reason: ''
    };
  }

  closeScheduleModal(): void {
    this.activeInterview = null;
    this.modalError = '';
  }

  submitScheduleChange(): void {
    if (!this.activeInterview || this.submittingChange) return;
    const reason = (this.rescheduleForm.reschedule_reason || '').trim();
    if (!reason) {
      this.modalError = 'A reason is required.';
      return;
    }
    this.submittingChange = true;
    this.modalError = '';

    const payload = this.modalMode === 'cancel'
      ? { cancel: true, reschedule_reason: reason }
      : {
          interview_date: this.rescheduleForm.interview_date,
          interview_time: this.rescheduleForm.interview_time.trim(),
          meeting_link: this.rescheduleForm.meeting_link.trim() || undefined,
          reschedule_reason: reason
        };

    this.api.rescheduleInterview(this.activeInterview.id, payload).subscribe({
      next: () => {
        this.submittingChange = false;
        this.activeInterview = null;
        this.api.getMyInterviews().subscribe({
          next: (res) => this.interviews = res.interviews || [],
          error: () => {}
        });
      },
      error: (err) => {
        this.submittingChange = false;
        this.modalError = err.error?.detail || 'Failed to update interview schedule.';
      }
    });
  }
}
