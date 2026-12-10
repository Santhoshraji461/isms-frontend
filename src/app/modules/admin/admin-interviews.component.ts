import { Component, HostListener, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { CandidateProgressionTree, Interview, InterviewResult, SupportAssignment } from '../../core/models/isms.models';

interface AttachmentDetail {
  type: string;
  file_path: string;
  uploaded_by: number;
  verification_status: string;
  verification_comment?: string;
  newStatus?: string;
  newComment?: string;
  previewUrl?: string;
  isUpdating?: boolean;
}

@Component({
  selector: 'app-admin-interviews',
  template: `
    <div class="page-wrapper">
      <app-page-header
        title="Interview Management"
        subtitle="Review schedules, verify screenshots, assign support, and approve results">
      </app-page-header>

      <!-- Compact Filter Panel -->
      <div class="bg-white rounded-lg border border-[#E4E4E7] p-4 shadow-card">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label class="form-label">Search</label>
            <input type="text" [(ngModel)]="searchTerm" placeholder="ID, candidate, company..."
              class="form-input h-9 py-1.5 text-xs" />
          </div>
          <div>
            <label class="form-label">Status</label>
            <select [(ngModel)]="statusFilter" class="form-input h-9 py-1.5 text-xs">
              <option value="All">All Statuses</option>
              <option value="Submitted">Submitted</option>
              <option value="Pending Verification">Pending Verification</option>
              <option value="Verified">Verified</option>
              <option value="Assigned">Assigned</option>
              <option value="Rescheduled">Rescheduled</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
          <div>
            <label class="form-label" for="supportMemberFilter">Support Member</label>
            <select id="supportMemberFilter" [(ngModel)]="supportMemberFilter" (change)="loadInterviews()"
              class="form-input h-9 py-1.5 text-xs">
              <option value="All">All Support</option>
              <option value="Unassigned">Unassigned</option>
              <option *ngFor="let name of supportMemberNames" [value]="name">{{ name }}</option>
            </select>
          </div>
          <div class="flex items-center sm:justify-end gap-2">
            <button type="button" (click)="resetFilters()" class="btn-secondary h-9 py-1.5 px-3.5 text-xs w-full sm:w-auto">
              Reset
            </button>
          </div>
        </div>
      </div>

      <!-- Feedback Alerts -->
      <app-alert *ngIf="actionMsg" type="success" [message]="actionMsg"></app-alert>
      <app-alert *ngIf="errorMsg" type="error" [message]="errorMsg"></app-alert>

      <app-spinner *ngIf="loading" label="Loading interviews..."></app-spinner>

      <!-- Data Table -->
      <div *ngIf="!loading" class="table-container overflow-visible">
        <div class="hidden md:block overflow-x-auto">
          <table class="min-w-full divide-y divide-[#E4E4E7]">
            <thead class="table-header">
              <tr>
                <th class="px-4 py-2.5 text-left">Interview ID</th>
                <th class="px-4 py-2.5 text-left">Candidate</th>
                <th class="px-4 py-2.5 text-left">Company</th>
                <th class="px-4 py-2.5 text-left">Round</th>
                <th class="px-4 py-2.5 text-left">Scheduled</th>
                <th class="px-4 py-2.5 text-left">Support</th>
                <th class="px-4 py-2.5 text-left">Status</th>
                <th class="px-4 py-2.5 text-left">Result</th>
                <th class="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#E4E4E7]">
              <tr *ngFor="let item of pagedInterviews" class="table-row">
                <td class="table-cell align-middle whitespace-nowrap font-mono text-xs font-semibold text-[#047857]">{{ item.interview_id }}</td>
                <td class="table-cell align-middle font-medium text-[#27272A] max-w-[180px]">
                  <div class="truncate" [title]="item.candidate_name || ('Candidate #' + item.candidate_id)">
                    {{ item.candidate_name || ('Candidate #' + item.candidate_id) }}
                  </div>
                </td>
                <td class="table-cell align-middle text-[#27272A] max-w-[180px]">
                  <div class="truncate" [title]="item.company_name || ('Company #' + item.company_id)">
                    {{ item.company_name || ('Company #' + item.company_id) }}
                  </div>
                </td>
                <td class="table-cell align-middle whitespace-nowrap">
                  <span class="badge-neutral">{{ item.round }}</span>
                </td>
                <td class="table-cell align-middle whitespace-nowrap text-xs text-[#71717A]">
                  <div class="font-medium text-[#27272A]">{{ item.interview_date }}</div>
                  <div>{{ item.interview_time }}</div>
                </td>
                <td class="table-cell align-middle whitespace-nowrap text-xs">
                  <div *ngIf="item.active_assignment?.support_member_name; else unassignedTpl" class="space-y-0.5">
                    <div class="font-medium text-[#27272A]">{{ item.active_assignment?.support_member_name }}</div>
                    <div class="text-[11px] text-[#71717A]">{{ item.active_assignment?.status || 'Not Started' }}</div>
                  </div>
                  <ng-template #unassignedTpl>
                    <span class="badge-danger">Unassigned</span>
                  </ng-template>
                </td>
                <td class="table-cell align-middle whitespace-nowrap">
                  <app-status-badge [status]="item.status"></app-status-badge>
                </td>
                <td class="table-cell align-middle whitespace-nowrap text-xs">
                  <app-status-badge *ngIf="getResultLabel(item)" [status]="getResultLabel(item)"></app-status-badge>
                  <span *ngIf="!getResultLabel(item)" class="text-[#71717A]">-</span>
                </td>
                <td class="table-cell align-middle whitespace-nowrap text-right">
                  <button type="button" (click)="toggleActionMenu(item, $event)"
                    [attr.aria-expanded]="openActionMenuId === item.id"
                    aria-haspopup="menu"
                    class="btn-secondary h-8 py-1 px-2.5 text-xs">
                    Actions &#9662;
                  </button>
                </td>
              </tr>
              <tr *ngIf="pagedInterviews.length === 0">
                <td colspan="9">
                  <app-empty-state title="No interview requests found" description="Adjust filters to view other interviews."></app-empty-state>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Mobile Cards -->
        <div class="md:hidden divide-y divide-[#E4E4E7]">
          <div *ngFor="let item of pagedInterviews" class="p-4 space-y-2.5">
            <div class="flex items-start justify-between gap-2">
              <div>
                <span class="font-mono text-xs font-semibold text-[#047857]">{{ item.interview_id }}</span>
                <div class="font-medium text-sm text-[#27272A]">{{ item.candidate_name || ('Candidate #' + item.candidate_id) }}</div>
                <div class="text-xs text-[#71717A]">{{ item.company_name || ('Company #' + item.company_id) }} &middot; {{ item.round }}</div>
              </div>
              <app-status-badge [status]="item.status"></app-status-badge>
            </div>
            <div class="text-xs text-[#71717A]">
              {{ item.interview_date }} &middot; {{ item.interview_time }}
              <span class="ml-2 font-medium text-[#27272A]">
                ({{ item.active_assignment?.support_member_name || 'Unassigned' }})
              </span>
            </div>
            <div class="flex flex-wrap gap-2 pt-1">
              <button type="button" (click)="openDetailsModal(item)" class="btn-secondary py-1 px-2.5 text-xs">Details</button>
              <button type="button" (click)="openReviewModal(item)" class="btn-ghost py-1 px-2.5 text-xs">Screenshots</button>
              <button *ngIf="canAssignInterview(item)" type="button" (click)="openAssignModal(item)" class="btn-secondary py-1 px-2.5 text-xs">
                {{ item.active_assignment ? 'Reassign' : 'Assign' }}
              </button>
              <button *ngIf="canAssignInterview(item)" type="button" (click)="openResultModal(item)" class="btn-primary py-1 px-2.5 text-xs">
                Result
              </button>
            </div>
          </div>
          <app-empty-state *ngIf="pagedInterviews.length === 0" title="No interview requests found"></app-empty-state>
        </div>

        <!-- Pagination Bar -->
        <div *ngIf="filteredInterviews.length > pageSize" class="px-4 py-3 border-t border-[#E4E4E7] flex items-center justify-between text-xs text-[#71717A]">
          <span>Showing {{ ((currentPage - 1) * pageSize) + 1 }}–{{ Math.min(currentPage * pageSize, filteredInterviews.length) }} of {{ filteredInterviews.length }}</span>
          <div class="flex items-center gap-1.5">
            <button type="button" (click)="currentPage = currentPage - 1" [disabled]="currentPage === 1" class="btn-secondary py-1 px-2.5 text-xs">Prev</button>
            <span class="px-2 text-[#27272A] font-medium">{{ currentPage }} / {{ totalPages }}</span>
            <button type="button" (click)="currentPage = currentPage + 1" [disabled]="currentPage >= totalPages" class="btn-secondary py-1 px-2.5 text-xs">Next</button>
          </div>
        </div>
      </div>

      <!-- Interview Details Modal -->
      <div *ngIf="detailsInterview" class="modal-overlay overflow-y-auto">
        <div class="bg-white rounded-lg max-w-2xl w-full p-5 sm:p-6 space-y-4 shadow-lg border border-[#E4E4E7] my-8 max-h-[90vh] overflow-y-auto">
          <div class="flex justify-between items-start gap-2 pb-3 border-b border-[#E4E4E7]">
            <div>
              <h3 class="text-base font-semibold text-[#27272A]">Interview Details &mdash; {{ detailsInterview.interview_id }}</h3>
              <p class="text-xs text-[#71717A]">
                {{ detailsInterview.candidate_name || ('Candidate #' + detailsInterview.candidate_id) }} &middot; {{ detailsInterview.company_name || ('Company #' + detailsInterview.company_id) }}
              </p>
            </div>
            <button type="button" (click)="closeDetailsModal()" class="text-[#71717A] hover:text-[#27272A] text-lg font-bold">&times;</button>
          </div>

          <!-- Overview -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#F7F8F5] p-3.5 rounded-md border border-[#E4E4E7]">
            <div><span class="text-[#71717A]">Job Role:</span> <strong class="text-[#27272A]">{{ detailsInterview.job_role }}</strong></div>
            <div><span class="text-[#71717A]">Technology:</span> <strong class="text-[#27272A]">{{ detailsInterview.technology }}</strong></div>
            <div><span class="text-[#71717A]">Round:</span> <strong class="text-[#27272A]">{{ detailsInterview.round }}</strong></div>
            <div><span class="text-[#71717A]">Status:</span> <app-status-badge [status]="detailsInterview.status"></app-status-badge></div>
            <div><span class="text-[#71717A]">Date &amp; Time:</span> <strong class="text-[#27272A]">{{ detailsInterview.interview_date }} &middot; {{ detailsInterview.interview_time }} ({{ detailsInterview.timezone }})</strong></div>
            <div><span class="text-[#71717A]">HR Contact:</span> <strong class="text-[#27272A]">{{ detailsInterview.hr_email || detailsInterview.hr_contact || 'N/A' }}</strong></div>
            <div *ngIf="detailsInterview.meeting_link" class="sm:col-span-2 break-all">
              <span class="text-[#71717A]">Meeting Link:</span>
              <a [href]="detailsInterview.meeting_link" target="_blank" rel="noopener noreferrer" class="text-[#047857] hover:underline ml-1">{{ detailsInterview.meeting_link }}</a>
            </div>
            <div *ngIf="detailsInterview.additional_remarks" class="sm:col-span-2">
              <span class="text-[#71717A]">Remarks:</span> <span class="text-[#27272A]">{{ detailsInterview.additional_remarks }}</span>
            </div>
          </div>

          <!-- Support Assignment -->
          <div class="p-3.5 rounded-md border border-[#E4E4E7] bg-white space-y-3">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div class="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">Support Assignment</div>
                <div class="text-sm font-medium text-[#27272A] mt-0.5 flex items-center gap-2">
                  <span>{{ detailsInterview.active_assignment?.support_member_name || 'Unassigned' }}</span>
                  <app-status-badge *ngIf="detailsInterview.active_assignment" [status]="detailsInterview.active_assignment.status"></app-status-badge>
                </div>
              </div>
              <button *ngIf="canAssignInterview(detailsInterview)" type="button" (click)="openAssignModal(detailsInterview)"
                class="btn-secondary py-1.5 px-3 text-xs">
                {{ detailsInterview.active_assignment ? 'Reassign Support' : 'Assign Support' }}
              </button>
            </div>

            <div *ngIf="detailsInterview.active_assignment" class="pt-3 border-t border-[#E4E4E7] grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label class="form-label">Support Status</label>
                <select [(ngModel)]="detailsSupportStatus" class="form-input h-9 py-1.5 text-xs">
                  <option value="Not Started">Not Started</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="No-show">No-show</option>
                  <option value="Issue">Issue</option>
                </select>
              </div>
              <div>
                <label class="form-label">Remarks</label>
                <input type="text" [(ngModel)]="detailsSupportRemarks" placeholder="Support notes..." class="form-input h-9 py-1.5 text-xs" />
              </div>
              <button type="button" (click)="updateAssignedSupportStatus()" [disabled]="updatingSupportStatus"
                class="btn-primary h-9 py-1.5 text-xs w-full">
                {{ updatingSupportStatus ? 'Saving...' : 'Update Status' }}
              </button>
            </div>
          </div>

          <!-- Collapsible Assignment History -->
          <div class="border border-[#E4E4E7] rounded-md">
            <button type="button" (click)="showAssignmentHistory = !showAssignmentHistory"
              class="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-[#27272A] bg-[#F7F8F5]">
              <span>Assignment History ({{ assignmentHistory.length }})</span>
              <span>{{ showAssignmentHistory ? 'Hide' : 'Show' }}</span>
            </button>
            <div *ngIf="showAssignmentHistory" class="p-3 space-y-2 border-t border-[#E4E4E7]">
              <div *ngIf="loadingHistory" class="text-xs text-[#71717A]">Loading assignment history...</div>
              <div *ngIf="!loadingHistory && assignmentHistory.length === 0" class="text-xs text-[#71717A]">
                No support assignment history recorded yet.
              </div>
              <div *ngFor="let h of assignmentHistory" class="p-2.5 rounded-md border text-xs"
                [ngClass]="h.is_active ? 'border-emerald-200 bg-[#ECFDF5]' : 'border-[#E4E4E7] bg-white'">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-medium text-[#27272A]">{{ h.support_member_name || ('Support #' + h.support_member_id) }}</span>
                  <app-status-badge [status]="h.is_active ? 'Active' : h.status"></app-status-badge>
                </div>
                <div class="text-[#71717A] mt-0.5">
                  Assigned by {{ h.assigned_by_name || 'Admin/Team Lead' }} &middot; {{ h.created_at | date:'short' }}
                </div>
                <div *ngIf="h.assignment_remarks" class="text-[#27272A] mt-0.5">{{ h.assignment_remarks }}</div>
              </div>
            </div>
          </div>

          <!-- Collapsible Schedule History -->
          <div class="border border-[#E4E4E7] rounded-md" *ngIf="detailsInterview as div">
            <button type="button" (click)="showScheduleHistory = !showScheduleHistory"
              class="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-[#27272A] bg-[#F7F8F5]">
              <span>Schedule History ({{ div.schedule_history?.length || 0 }})</span>
              <span>{{ showScheduleHistory ? 'Hide' : 'Show' }}</span>
            </button>
            <div *ngIf="showScheduleHistory" class="p-3 space-y-2 border-t border-[#E4E4E7]">
              <div *ngIf="div.status === 'Cancelled'" class="p-2.5 rounded-md border border-red-200 bg-red-50 text-xs text-[#DC2626]">
                <strong>Interview Cancelled:</strong> {{ div.additional_remarks || 'Cancelled by candidate' }}
              </div>
              <div *ngIf="!div.schedule_history?.length && div.status !== 'Cancelled'" class="text-xs text-[#71717A]">
                No schedule changes yet
              </div>
              <div *ngFor="let sh of div.schedule_history" class="p-2.5 rounded-md border border-[#E4E4E7] bg-white text-xs space-y-1">
                <div class="flex justify-between gap-2">
                  <span class="font-medium text-[#27272A]">Previous: {{ sh.previous_date }} &middot; {{ sh.previous_time }}</span>
                  <span class="text-[#71717A]">{{ sh.created_at | date:'short' }}</span>
                </div>
                <div class="text-[#27272A]">Updated: {{ div.interview_date }} &middot; {{ div.interview_time }}</div>
                <div class="text-[#71717A]">Reason: {{ sh.reason || 'N/A' }} &middot; By: {{ sh.changed_by_name || ('User #' + sh.changed_by_user_id) }}</div>
              </div>
            </div>
          </div>

          <!-- Collapsible Round Progression History -->
          <div class="border border-[#E4E4E7] rounded-md">
            <button type="button" (click)="showProgressionHistory = !showProgressionHistory"
              class="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-[#27272A] bg-[#F7F8F5]">
              <span>Round Progression History ({{ progressionTree?.rounds?.length || 0 }})</span>
              <span>{{ showProgressionHistory ? 'Hide' : 'Show' }}</span>
            </button>
            <div *ngIf="showProgressionHistory" class="p-3 space-y-1.5 border-t border-[#E4E4E7]">
              <div *ngIf="progressionTree?.rounds?.length; else noProgressionTpl" class="space-y-1.5">
                <div *ngFor="let r of progressionTree!.rounds"
                  class="p-2.5 rounded-md border text-xs flex flex-wrap items-center justify-between gap-2"
                  [ngClass]="r.id === detailsInterview!.id ? 'border-[#047857] bg-[#ECFDF5]' : 'border-[#E4E4E7] bg-white'">
                  <div>
                    <span class="font-mono font-semibold text-[#047857]">{{ r.interview_id }}</span>
                    <span class="font-medium text-[#27272A] ml-2">{{ r.round }}</span>
                    <span class="text-[#71717A] ml-2">{{ r.interview_date }} &middot; {{ r.interview_time }}</span>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <app-status-badge [status]="r.status"></app-status-badge>
                    <app-status-badge *ngIf="r.verified_result" [status]="r.verified_result"></app-status-badge>
                  </div>
                </div>
              </div>
              <ng-template #noProgressionTpl>
                <div class="text-xs text-[#71717A]">Single round interview.</div>
              </ng-template>
            </div>
          </div>

          <div class="flex justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <button type="button" (click)="openReviewModal(detailsInterview)" class="btn-ghost text-xs">Review Screenshots</button>
            <button type="button" (click)="closeDetailsModal()" class="btn-secondary text-xs">Close</button>
          </div>
        </div>
      </div>

      <!-- Review & Verify Modal -->
      <div *ngIf="reviewInterview" class="modal-overlay overflow-y-auto">
        <div class="bg-white rounded-lg max-w-3xl w-full p-5 sm:p-6 space-y-4 shadow-lg border border-[#E4E4E7] my-8 max-h-[90vh] overflow-y-auto">
          <div class="flex justify-between items-center pb-3 border-b border-[#E4E4E7]">
            <div>
              <h3 class="text-base font-semibold text-[#27272A]">Screenshot Verification &amp; Approval</h3>
              <p class="text-xs text-[#71717A]">
                {{ reviewInterview.interview_id }} ({{ reviewInterview.job_role }} &middot; {{ reviewInterview.round }})
              </p>
            </div>
            <button type="button" (click)="closeReviewModal()" class="text-[#71717A] hover:text-[#27272A] text-lg font-bold">&times;</button>
          </div>

          <app-alert *ngIf="modalMsg" type="success" [message]="modalMsg"></app-alert>
          <app-alert *ngIf="modalError" type="error" [message]="modalError"></app-alert>
          <app-spinner *ngIf="loadingAttachments" label="Loading screenshots..."></app-spinner>

          <div *ngIf="!loadingAttachments" class="space-y-4">
            <div *ngFor="let reqType of mandatoryTypes" class="p-4 rounded-md border border-[#E4E4E7] bg-[#F7F8F5]/50 space-y-3">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#E4E4E7]">
                <div>
                  <div class="font-medium text-[#27272A] text-sm flex items-center gap-2">
                    <span>{{ reqType === 'candidate_email' ? 'Candidate Support Email' : 'HR Interview Invitation Email' }}</span>
                    <app-status-badge *ngIf="getAttachment(reqType)" [status]="getAttachment(reqType)?.verification_status || 'Pending'"></app-status-badge>
                    <span *ngIf="!getAttachment(reqType)" class="badge-danger">Missing</span>
                  </div>
                  <div *ngIf="getAttachment(reqType)?.verification_comment" class="text-xs text-[#71717A] mt-1">
                    Reviewer comment: {{ getAttachment(reqType)?.verification_comment }}
                  </div>
                </div>
                <div *ngIf="getAttachment(reqType)" class="flex items-center gap-2">
                  <button type="button" (click)="togglePreview(reqType)" class="btn-secondary py-1 px-2.5 text-xs">
                    {{ previewState[reqType] ? 'Hide Preview' : 'Preview' }}
                  </button>
                  <button type="button" (click)="download(reqType)" class="btn-secondary py-1 px-2.5 text-xs">
                    Download
                  </button>
                </div>
              </div>

              <div *ngIf="previewState[reqType] && previewUrls[reqType]" class="flex justify-center">
                <img [src]="previewUrls[reqType]" [alt]="reqType" class="max-h-64 rounded-md border border-[#E4E4E7] object-contain bg-white" />
              </div>

              <div *ngIf="getAttachment(reqType)" class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label class="form-label">Verification Status</label>
                  <select [(ngModel)]="verificationForms[reqType].status" class="form-input h-9 py-1.5 text-xs">
                    <option value="Verified">Verified</option>
                    <option value="Needs Clarification">Needs Clarification</option>
                    <option value="Incorrect Details">Incorrect Details</option>
                  </select>
                </div>
                <div>
                  <label class="form-label">Reviewer Comment</label>
                  <input type="text" [(ngModel)]="verificationForms[reqType].comment" placeholder="Notes or feedback..." class="form-input h-9 py-1.5 text-xs" />
                </div>
                <button type="button" (click)="submitSingleVerification(reqType)" [disabled]="verificationForms[reqType].isUpdating"
                  class="btn-secondary h-9 py-1.5 text-xs w-full">
                  {{ verificationForms[reqType].isUpdating ? 'Saving...' : 'Update Status' }}
                </button>
              </div>
            </div>
          </div>

          <div class="pt-3 border-t border-[#E4E4E7] flex flex-col sm:flex-row justify-between items-center gap-3">
            <div class="text-xs">
              <span *ngIf="bothVerified" class="text-[#15803D] font-medium">Both mandatory screenshots verified.</span>
              <span *ngIf="!bothVerified" class="text-[#B45309] font-medium">Both screenshots must be verified before approval.</span>
            </div>
            <div class="flex items-center gap-2">
              <button *ngIf="isAdmin && (reviewInterview.status === 'Submitted' || reviewInterview.status === 'Scheduled')"
                type="button" (click)="rejectInterviewPrompt(reviewInterview)" class="btn-danger py-1.5 px-3 text-xs">
                Reject Interview
              </button>
              <button type="button" (click)="approveInterview()"
                [disabled]="!bothVerified || approving || reviewInterview.status === 'Verified' || reviewInterview.status === 'Cancelled' || reviewInterview.status === 'Rejected' || reviewInterview.status === 'Completed'"
                class="btn-primary py-1.5 px-3.5 text-xs">
                {{ approving ? 'Approving...' : (reviewInterview.status === 'Verified' ? 'Already Verified' : 'Approve & Finalize') }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Assign / Reassign Support Modal -->
      <div *ngIf="selectedInterview" class="modal-overlay">
        <div class="modal-container max-w-md space-y-4">
          <div class="flex justify-between items-center pb-2.5 border-b border-[#E4E4E7]">
            <h3 class="text-base font-semibold text-[#27272A]">
              {{ selectedInterview.active_assignment ? 'Reassign Support Member' : 'Assign Support Member' }}
            </h3>
            <button type="button" (click)="closeAssignModal()" class="text-[#71717A] hover:text-[#27272A] text-lg leading-none">&times;</button>
          </div>
          <p class="text-xs text-[#71717A]">
            Interview <strong class="text-[#27272A]">{{ selectedInterview.interview_id }}</strong> ({{ selectedInterview.job_role }} &middot; {{ selectedInterview.round }})
          </p>
          <div *ngIf="selectedInterview.active_assignment" class="p-2.5 rounded-md bg-amber-50 border border-amber-200 text-xs text-[#B45309]">
            Currently assigned to: <strong>{{ selectedInterview.active_assignment.support_member_name }}</strong>
          </div>
          <app-alert *ngIf="assignError" type="error" [message]="assignError"></app-alert>
          <div>
            <label class="form-label" for="assignSupportMemberSelect">Support Member</label>
            <select id="assignSupportMemberSelect" [(ngModel)]="assignSupportMemberName" class="form-input h-9 py-1.5 text-xs">
              <option [ngValue]="null">-- Choose Support Member --</option>
              <option *ngFor="let name of supportMemberNames" [ngValue]="name"
                [disabled]="selectedInterview.active_assignment?.support_member_name === name">
                {{ name }}{{ selectedInterview.active_assignment?.support_member_name === name ? ' (Current)' : '' }}
              </option>
            </select>
          </div>
          <div>
            <label class="form-label" for="assignRemarksInput">Instructions / Remarks</label>
            <textarea id="assignRemarksInput" [(ngModel)]="assignRemarks" rows="3" class="form-input text-xs" placeholder="Assignment instructions..."></textarea>
          </div>
          <div class="flex items-center justify-end gap-2 pt-3 border-t border-[#E4E4E7]">
            <button type="button" (click)="closeAssignModal()" class="btn-secondary h-9 py-1.5 px-3.5 text-xs">Cancel</button>
            <button type="button" (click)="submitAssignment()" [disabled]="!assignSupportMemberName || assignSubmitting" class="btn-primary h-9 py-1.5 px-3.5 text-xs">
              {{ assignSubmitting ? 'Saving...' : (selectedInterview.active_assignment ? 'Confirm Reassign' : 'Confirm Assign') }}
            </button>
          </div>
        </div>
      </div>

      <!-- Result Submission & Approval Modal -->
      <div *ngIf="resultInterview" class="modal-overlay overflow-y-auto">
        <div class="bg-white rounded-lg max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-lg border border-[#E4E4E7] my-8">
          <div class="flex justify-between items-start gap-2 pb-3 border-b border-[#E4E4E7]">
            <div>
              <h3 class="text-base font-semibold text-[#27272A]">Interview Result &mdash; {{ resultInterview.interview_id }}</h3>
              <p class="text-xs text-[#71717A]">
                {{ resultInterview.candidate_name || 'Candidate' }} &middot; {{ resultInterview.company_name || 'Company' }} ({{ resultInterview.round }})
              </p>
            </div>
            <button type="button" (click)="closeResultModal()" class="text-[#71717A] hover:text-[#27272A] text-lg font-bold">&times;</button>
          </div>

          <app-alert *ngIf="resultError" type="error" [message]="resultError"></app-alert>
          <app-alert *ngIf="resultMsg" type="success" [message]="resultMsg"></app-alert>
          <app-spinner *ngIf="loadingResult" label="Loading result details..."></app-spinner>

          <ng-container *ngIf="!loadingResult">
            <div *ngIf="currentResult" class="p-3.5 rounded-md border border-[#E4E4E7] bg-[#F7F8F5] space-y-2 text-xs">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-[#71717A]">Reported Outcome: <strong class="text-[#27272A]">{{ currentResult.candidate_reported_result }}</strong></span>
                <app-status-badge [status]="currentResult.verification_status"></app-status-badge>
              </div>
              <div *ngIf="currentResult.support_member_update" class="text-[#27272A]">
                <strong>Comments:</strong> {{ currentResult.support_member_update }}
              </div>
              <div *ngIf="currentResult.verification_status === 'Verified'" class="text-[#15803D] font-medium">
                <strong>Final Approved Result:</strong> {{ currentResult.admin_verified_result }}
                <span *ngIf="currentResult.verification_remarks"> &mdash; {{ currentResult.verification_remarks }}</span>
              </div>
              <div *ngIf="currentResult.verification_status === 'Rejected' && currentResult.verification_remarks"
                class="p-2.5 rounded-md bg-red-50 border border-red-200 text-[#DC2626]">
                <strong>Correction Requested:</strong> {{ currentResult.verification_remarks }}
              </div>
            </div>

            <div *ngIf="!currentResult || currentResult.verification_status === 'Rejected'" class="space-y-3">
              <div class="text-xs font-semibold text-[#27272A]">
                {{ currentResult?.verification_status === 'Rejected' ? 'Correct & Resubmit Result' : 'Submit Interview Result' }}
              </div>
              <div>
                <label class="form-label">Result Outcome *</label>
                <select [(ngModel)]="resultForm.candidate_reported_result" class="form-input text-sm">
                  <option value="Selected">Selected</option>
                  <option value="Rejected">Rejected</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Awaiting Result">Awaiting Result</option>
                </select>
              </div>
              <div>
                <label class="form-label">Comments</label>
                <textarea [(ngModel)]="resultForm.support_member_update" rows="2" class="form-input text-sm" placeholder="Outcome notes..."></textarea>
              </div>
              <div *ngIf="!currentResult">
                <label class="form-label">Interview Feedback (Optional)</label>
                <textarea [(ngModel)]="resultForm.feedback_notes" rows="2" class="form-input text-sm" placeholder="Technical feedback..."></textarea>
              </div>
              <div class="flex justify-end">
                <button type="button" (click)="submitInterviewResult()" [disabled]="submittingResult" class="btn-primary text-xs">
                  {{ submittingResult ? 'Submitting...' : (currentResult?.verification_status === 'Rejected' ? 'Resubmit Result' : 'Submit Result') }}
                </button>
              </div>
            </div>

            <div *ngIf="currentResult?.verification_status === 'Pending'" class="space-y-3 pt-2 border-t border-[#E4E4E7]">
              <div *ngIf="!isAdmin" class="p-3 rounded-md bg-amber-50 border border-amber-200 text-xs text-[#B45309]">
                Pending Admin approval. Only Administrators can approve or request corrections on submitted results.
              </div>
              <div *ngIf="isAdmin" class="space-y-3">
                <div class="text-xs font-semibold text-[#27272A]">Admin Approval</div>
                <div>
                  <label class="form-label">Final Approved Outcome *</label>
                  <select [(ngModel)]="verifyForm.admin_verified_result" class="form-input text-sm">
                    <option value="Selected">Selected</option>
                    <option value="Rejected">Rejected</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Awaiting Result">Awaiting Result</option>
                  </select>
                </div>
                <div>
                  <label class="form-label">Approval / Correction Remarks * (min 3 chars)</label>
                  <textarea [(ngModel)]="verifyForm.verification_remarks" rows="2" class="form-input text-sm" placeholder="Confirmation or correction instructions..."></textarea>
                </div>
                <div class="flex justify-end gap-2">
                  <button type="button" (click)="requestResultCorrection()" [disabled]="submittingResult" class="btn-danger text-xs">
                    Request Correction
                  </button>
                  <button type="button" (click)="approveSubmittedResult()" [disabled]="submittingResult" class="btn-primary text-xs">
                    Approve Result
                  </button>
                </div>
              </div>
            </div>
          </ng-container>

          <div class="flex justify-end pt-2 border-t border-[#E4E4E7]">
            <button type="button" (click)="closeResultModal()" class="btn-secondary text-xs">Close</button>
          </div>
        </div>
      </div>
      <!-- Floating Actions Dropdown Menu (rendered outside overflow table container) -->
      <div *ngIf="openActionMenuItem as item"
        [ngStyle]="actionMenuStyle"
        (click)="$event.stopPropagation()"
        role="menu"
        class="fixed z-50 w-52 flex flex-col bg-white rounded-md border border-[#E4E4E7] shadow-lg py-1 text-left">
        <button type="button" role="menuitem" (click)="openDetailsModal(item); closeMenus()"
          class="flex w-full items-center text-left px-3.5 py-2 text-xs text-[#27272A] hover:bg-[#F7F8F5] transition-colors">
          View Details
        </button>
        <button type="button" role="menuitem" (click)="openReviewModal(item); closeMenus()"
          class="flex w-full items-center text-left px-3.5 py-2 text-xs text-[#047857] font-medium hover:bg-[#ECFDF5] transition-colors">
          Review Screenshots
        </button>
        <button *ngIf="canAssignInterview(item)" type="button" role="menuitem" (click)="openAssignModal(item); closeMenus()"
          class="flex w-full items-center text-left px-3.5 py-2 text-xs text-[#27272A] hover:bg-[#F7F8F5] transition-colors">
          {{ item.active_assignment ? 'Reassign Support' : 'Assign Support' }}
        </button>
        <button *ngIf="canAssignInterview(item)" type="button" role="menuitem" (click)="openResultModal(item); closeMenus()"
          class="flex w-full items-center text-left px-3.5 py-2 text-xs text-[#27272A] hover:bg-[#F7F8F5] transition-colors">
          Manage Result
        </button>
        <button *ngIf="(item.status === 'Submitted' || item.status === 'Scheduled') && isAdmin"
          type="button" role="menuitem" (click)="rejectInterviewPrompt(item); closeMenus()"
          class="flex w-full items-center text-left px-3.5 py-2 text-xs text-[#DC2626] hover:bg-red-50 transition-colors">
          Reject Interview
        </button>
      </div>
    </div>
  `
})
export class AdminInterviewsComponent implements OnInit {
  Math = Math;
  interviews: Interview[] = [];
  supportMemberNames: string[] = ['Siva', 'Dhinakaran', 'Vishwa', 'Raji', 'Santhosh'];
  supportMemberFilter = 'All';
  statusFilter = 'All';
  searchTerm = '';
  currentPage = 1;
  pageSize = 15;
  loading = true;
  openActionMenuId: number | null = null;
  openActionMenuItem: Interview | null = null;
  actionMenuStyle: { [key: string]: string } = {};

  selectedInterview: Interview | null = null;
  assignSupportMemberName: string | null = null;
  assignRemarks = '';
  assignError = '';
  assignSubmitting = false;
  actionMsg = '';
  errorMsg = '';

  detailsInterview: Interview | null = null;
  assignmentHistory: SupportAssignment[] = [];
  loadingHistory = false;
  detailsSupportStatus = 'Not Started';
  detailsSupportRemarks = '';
  updatingSupportStatus = false;
  showAssignmentHistory = false;
  showScheduleHistory = false;
  showProgressionHistory = false;

  resultInterview: Interview | null = null;
  currentResult: InterviewResult | null = null;
  loadingResult = false;
  submittingResult = false;
  resultMsg = '';
  resultError = '';
  resultForm = {
    candidate_reported_result: 'Selected',
    support_member_update: '',
    feedback_notes: ''
  };
  verifyForm = {
    admin_verified_result: 'Selected',
    verification_remarks: ''
  };

  progressionTree: CandidateProgressionTree | null = null;

  reviewInterview: Interview | null = null;
  loadingAttachments = false;
  modalMsg = '';
  modalError = '';
  approving = false;
  mandatoryTypes = ['candidate_email', 'hr_invitation'];
  attachmentsMap: { [type: string]: AttachmentDetail } = {};
  previewState: { [type: string]: boolean } = {};
  previewUrls: { [type: string]: string } = {};
  verificationForms: { [type: string]: { status: string; comment: string; isUpdating: boolean } } = {
    candidate_email: { status: 'Verified', comment: '', isUpdating: false },
    hr_invitation: { status: 'Verified', comment: '', isUpdating: false }
  };

  constructor(private api: ApiService, private auth: AuthService) {}

  get isAdmin(): boolean {
    return this.auth.currentUserValue?.role?.toUpperCase() === 'ADMIN';
  }

  get bothVerified(): boolean {
    const c = this.attachmentsMap['candidate_email'];
    const h = this.attachmentsMap['hr_invitation'];
    return !!(c && c.verification_status === 'Verified' && h && h.verification_status === 'Verified');
  }

  get filteredInterviews(): Interview[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.interviews.filter((item) => {
      if (this.statusFilter !== 'All' && item.status !== this.statusFilter) return false;
      if (q) {
        const match =
          (item.interview_id || '').toLowerCase().includes(q) ||
          (item.candidate_name || '').toLowerCase().includes(q) ||
          (item.company_name || '').toLowerCase().includes(q) ||
          (item.round || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredInterviews.length / this.pageSize));
  }

  get pagedInterviews(): Interview[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredInterviews.slice(start, start + this.pageSize);
  }

  ngOnInit(): void {
    this.loadInterviews();
    this.api.getSupportMembers().subscribe({
      next: (names) => this.supportMemberNames = names,
      error: (err) => { this.errorMsg = err.error?.detail || 'Failed to load support member options.'; }
    });
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.statusFilter = 'All';
    this.supportMemberFilter = 'All';
    this.currentPage = 1;
    this.loadInterviews();
  }

  toggleActionMenu(item: Interview, event: Event): void {
    event.stopPropagation();
    if (this.openActionMenuId === item.id) {
      this.closeMenus();
      return;
    }
    const trigger = event.currentTarget as HTMLElement | null;
    if (trigger) {
      const rect = trigger.getBoundingClientRect();
      const rightPx = Math.max(8, window.innerWidth - rect.right);
      const estimatedHeight = 200;
      const openUpward = (window.innerHeight - rect.bottom) < estimatedHeight && rect.top > estimatedHeight;
      this.actionMenuStyle = openUpward
        ? { bottom: `${Math.max(8, window.innerHeight - rect.top + 4)}px`, right: `${rightPx}px` }
        : { top: `${rect.bottom + 4}px`, right: `${rightPx}px` };
    } else {
      this.actionMenuStyle = { top: '64px', right: '24px' };
    }
    this.openActionMenuId = item.id;
    this.openActionMenuItem = item;
  }

  @HostListener('document:click')
  @HostListener('document:keydown.escape')
  @HostListener('window:resize')
  @HostListener('window:scroll')
  closeMenus(): void {
    this.openActionMenuId = null;
    this.openActionMenuItem = null;
  }

  getResultLabel(item: any): string {
    return item?.result?.admin_verified_result || item?.result?.candidate_reported_result || '';
  }

  loadInterviews(): void {
    this.loading = true;
    this.api.getTeamInterviews(1, 100, undefined, undefined, this.supportMemberFilter).subscribe({
      next: (res) => {
        this.loading = false;
        this.interviews = res.interviews || [];
        this.currentPage = 1;
        if (this.detailsInterview) {
          const updated = this.interviews.find((i) => i.id === this.detailsInterview!.id);
          if (updated) {
            this.detailsInterview = updated;
            this.detailsSupportStatus = updated.active_assignment?.status || 'Not Started';
            this.detailsSupportRemarks = updated.active_assignment?.completion_remarks || '';
          }
        }
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err.error?.detail || 'Failed to load interview requests.';
      }
    });
  }

  canAssignInterview(item: Interview): boolean {
    return item.status !== 'Cancelled' && item.status !== 'Rejected';
  }

  openDetailsModal(item: Interview): void {
    this.detailsInterview = item;
    this.detailsSupportStatus = item.active_assignment?.status || 'Not Started';
    this.detailsSupportRemarks = item.active_assignment?.completion_remarks || '';
    this.progressionTree = null;
    this.showAssignmentHistory = false;
    this.showScheduleHistory = false;
    this.showProgressionHistory = false;
    this.loadAssignmentHistory(item.id);
    this.api.getProgressionTree(item.id).subscribe({
      next: (tree) => this.progressionTree = tree,
      error: () => { this.progressionTree = null; }
    });
  }

  closeDetailsModal(): void {
    this.detailsInterview = null;
    this.assignmentHistory = [];
  }

  updateAssignedSupportStatus(): void {
    const active = this.detailsInterview?.active_assignment;
    if (!active || this.updatingSupportStatus) return;

    this.updatingSupportStatus = true;
    this.api.updateAssignmentStatus(active.assignment_id, {
      status: this.detailsSupportStatus,
      completion_remarks: this.detailsSupportRemarks
    }).subscribe({
      next: () => {
        this.updatingSupportStatus = false;
        this.actionMsg = `Support status updated to ${this.detailsSupportStatus}.`;
        this.loadInterviews();
        if (this.detailsInterview) this.loadAssignmentHistory(this.detailsInterview.id);
      },
      error: (err) => {
        this.updatingSupportStatus = false;
        this.errorMsg = err.error?.detail || 'Failed to update support status.';
      }
    });
  }

  loadAssignmentHistory(interviewId: number): void {
    this.loadingHistory = true;
    this.api.getAssignmentHistory(interviewId).subscribe({
      next: (hist) => {
        this.loadingHistory = false;
        this.assignmentHistory = hist || [];
      },
      error: () => {
        this.loadingHistory = false;
        this.assignmentHistory = [];
      }
    });
  }

  openReviewModal(item: Interview): void {
    this.reviewInterview = item;
    this.modalMsg = '';
    this.modalError = '';
    this.attachmentsMap = {};
    this.previewState = {};
    this.previewUrls = {};
    this.verificationForms = {
      candidate_email: { status: 'Verified', comment: '', isUpdating: false },
      hr_invitation: { status: 'Verified', comment: '', isUpdating: false }
    };
    this.loadAttachments(item.id);
  }

  closeReviewModal(): void {
    this.reviewInterview = null;
    this.previewUrls = {};
  }

  loadAttachments(interviewId: number, silent = false, onlySyncFormType?: string): void {
    if (!silent) {
      this.loadingAttachments = true;
    }
    this.api.listAttachments(interviewId).subscribe({
      next: (atts) => {
        this.loadingAttachments = false;
        if (this.reviewInterview?.id !== interviewId) return;
        const nextMap: { [type: string]: AttachmentDetail } = {};
        (atts || []).forEach((att) => {
          const normalizedStatus = (att.verification_status === 'Needs Clarification' && !(att.verification_comment || '').trim())
            ? 'Pending'
            : (att.verification_status || 'Pending');
          nextMap[att.type] = {
            ...att,
            verification_status: normalizedStatus,
            newStatus: normalizedStatus === 'Pending' ? 'Verified' : normalizedStatus,
            newComment: att.verification_comment || ''
          };
          if (!silent || onlySyncFormType === att.type) {
            this.verificationForms[att.type] = {
              status: normalizedStatus === 'Pending' ? 'Verified' : normalizedStatus,
              comment: att.verification_comment || '',
              isUpdating: false
            };
          }
        });
        this.attachmentsMap = nextMap;
      },
      error: (err) => {
        this.loadingAttachments = false;
        this.modalError = err.error?.detail || 'Failed to load attachments';
      }
    });
  }

  getAttachment(type: string): AttachmentDetail | undefined {
    return this.attachmentsMap[type];
  }

  togglePreview(type: string): void {
    if (this.previewState[type]) {
      this.previewState[type] = false;
      return;
    }
    if (!this.reviewInterview) return;
    if (this.previewUrls[type]) {
      this.previewState[type] = true;
      return;
    }
    this.api.getAttachmentPreview(type, this.reviewInterview.id).subscribe({
      next: (blob) => {
        this.previewUrls[type] = URL.createObjectURL(blob);
        this.previewState[type] = true;
      },
      error: (err) => {
        this.modalError = err.error?.detail || 'Failed to load image preview';
      }
    });
  }

  download(type: string): void {
    if (!this.reviewInterview) return;
    this.api.downloadAttachment(type, this.reviewInterview.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${this.reviewInterview?.interview_id || 'interview'}_${type}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      },
      error: (err) => {
        this.modalError = err.error?.detail || 'Failed to download attachment';
      }
    });
  }

  submitSingleVerification(type: string): void {
    if (!this.reviewInterview) return;
    const form = this.verificationForms[type];
    if (form.isUpdating) return;
    if ((form.status === 'Needs Clarification' || form.status === 'Incorrect Details') && !(form.comment || '').trim()) {
      this.modalError = 'A reviewer comment is required when requesting clarification or marking incorrect details.';
      this.modalMsg = '';
      return;
    }
    const targetInterviewId = this.reviewInterview.id;
    const submittedStatus = form.status;
    const submittedComment = form.comment;
    form.isUpdating = true;
    this.modalMsg = '';
    this.modalError = '';

    const expectedVersion = (this.attachmentsMap[type] as any)?.version_token;
    this.api.verifyAttachment(type, targetInterviewId, submittedStatus, submittedComment, expectedVersion).subscribe({
      next: () => {
        form.isUpdating = false;
        if (this.attachmentsMap[type]) {
          this.attachmentsMap = {
            ...this.attachmentsMap,
            [type]: {
              ...this.attachmentsMap[type],
              verification_status: submittedStatus,
              verification_comment: submittedComment,
            }
          };
        }
        this.modalMsg = `Status updated to ${submittedStatus}.`;
        this.loadAttachments(targetInterviewId, true, type);
      },
      error: (err) => {
        form.isUpdating = false;
        this.modalError = err.error?.detail || 'Failed to update attachment verification status';
        this.loadAttachments(targetInterviewId, true, type);
      }
    });
  }

  approveInterview(): void {
    if (!this.reviewInterview || !this.bothVerified || this.approving) return;
    if (this.reviewInterview.status === 'Verified' || this.reviewInterview.status === 'Cancelled' || this.reviewInterview.status === 'Rejected' || this.reviewInterview.status === 'Completed') {
      return;
    }
    const targetInterview = this.reviewInterview;
    this.approving = true;
    this.modalMsg = '';
    this.modalError = '';

    this.api.verifyInterview(targetInterview.id, {
      action: 'verify',
      admin_remarks: 'Verified screenshots and approved interview submission.'
    }).subscribe({
      next: (updated) => {
        this.approving = false;
        const nextInterview = updated || { ...targetInterview, status: 'Verified' };
        this.interviews = this.interviews.map((i) => i.id === targetInterview.id ? nextInterview : i);
        if (this.detailsInterview?.id === targetInterview.id) {
          this.detailsInterview = nextInterview;
        }
        this.reviewInterview = nextInterview;
        this.actionMsg = `Interview ${nextInterview.interview_id} verified and approved.`;
        this.closeReviewModal();
        this.loadInterviews();
      },
      error: (err) => {
        this.approving = false;
        this.modalError = err.error?.detail || 'Failed to approve interview.';
      }
    });
  }

  rejectInterviewPrompt(item: Interview): void {
    const reason = prompt(`Enter rejection reason for interview ${item.interview_id}:`);
    if (reason === null) return;

    this.api.verifyInterview(item.id, {
      action: 'reject',
      admin_remarks: reason || 'Rejected by Admin'
    }).subscribe({
      next: (updated) => {
        const nextInterview = updated || { ...item, status: 'Cancelled' };
        this.interviews = this.interviews.map((i) => i.id === item.id ? nextInterview : i);
        if (this.detailsInterview?.id === item.id) {
          this.detailsInterview = nextInterview;
        }
        this.actionMsg = `Interview ${item.interview_id} rejected.`;
        if (this.reviewInterview?.id === item.id) this.closeReviewModal();
        this.loadInterviews();
      },
      error: (err) => {
        const msg = err.error?.detail || 'Failed to reject interview';
        if (this.reviewInterview?.id === item.id) {
          this.modalError = msg;
        } else {
          this.errorMsg = msg;
        }
      }
    });
  }

  openAssignModal(item: Interview): void {
    this.selectedInterview = item;
    this.assignSupportMemberName = null;
    this.assignRemarks = '';
    this.assignError = '';
    this.assignSubmitting = false;
  }

  closeAssignModal(): void {
    this.selectedInterview = null;
    this.assignError = '';
    this.assignSubmitting = false;
  }

  submitAssignment(): void {
    if (!this.selectedInterview || !this.assignSupportMemberName || this.assignSubmitting) return;
    const targetInterview = this.selectedInterview;
    const isReassign = !!targetInterview.active_assignment;

    this.assignSubmitting = true;
    this.assignError = '';

    const request$ = isReassign
      ? this.api.reassignSupport(targetInterview.id, {
          new_support_member_name: this.assignSupportMemberName,
          reassignment_remarks: this.assignRemarks
        })
      : this.api.assignSupport({
          interview_id: targetInterview.id,
          support_member_name: this.assignSupportMemberName,
          assignment_remarks: this.assignRemarks
        });

    request$.subscribe({
      next: (asgn) => {
        this.assignSubmitting = false;
        const memberName = asgn?.support_member_name || this.assignSupportMemberName || 'support member';
        this.actionMsg = isReassign
          ? `Interview ${targetInterview.interview_id} reassigned to ${memberName}.`
          : `Interview ${targetInterview.interview_id} assigned to ${memberName}.`;
        this.selectedInterview = null;
        this.loadInterviews();
        if (this.detailsInterview?.id === targetInterview.id) this.loadAssignmentHistory(targetInterview.id);
      },
      error: (err) => {
        this.assignSubmitting = false;
        this.assignError = err.error?.detail || 'Failed to save support assignment.';
      }
    });
  }

  openResultModal(item: Interview): void {
    this.resultInterview = item;
    this.currentResult = null;
    this.resultMsg = '';
    this.resultError = '';
    this.resultForm = { candidate_reported_result: 'Selected', support_member_update: '', feedback_notes: '' };
    this.verifyForm = { admin_verified_result: 'Selected', verification_remarks: '' };
    this.loadResultForInterview(item.id);
  }

  closeResultModal(): void {
    this.resultInterview = null;
    this.currentResult = null;
  }

  loadResultForInterview(interviewId: number): void {
    this.loadingResult = true;
    this.api.getResult(interviewId).subscribe({
      next: (res) => {
        this.loadingResult = false;
        this.currentResult = res;
        this.resultForm.candidate_reported_result = res.candidate_reported_result || 'Selected';
        this.resultForm.support_member_update = res.support_member_update || '';
        this.verifyForm.admin_verified_result = res.candidate_reported_result || 'Selected';
      },
      error: (err) => {
        this.loadingResult = false;
        if (err.status !== 404) {
          this.resultError = err.error?.detail || 'Failed to load interview result.';
        }
      }
    });
  }

  submitInterviewResult(): void {
    if (!this.resultInterview || this.submittingResult) return;
    this.submittingResult = true;
    this.resultError = '';
    this.resultMsg = '';

    const ivId = this.resultInterview.id;
    const isResubmit = this.currentResult?.verification_status === 'Rejected';

    this.api.submitResult({
      interview_id: ivId,
      candidate_reported_result: this.resultForm.candidate_reported_result,
      support_member_update: this.resultForm.support_member_update
    }).subscribe({
      next: (res) => {
        this.currentResult = res;
        if (!isResubmit && this.resultForm.feedback_notes.trim()) {
          this.api.submitFeedback({
            interview_id: ivId,
            technical_questions: this.resultForm.feedback_notes.trim(),
            candidate_reported_result: this.resultForm.candidate_reported_result === 'Selected' ? 'Cleared' :
              (this.resultForm.candidate_reported_result === 'Rejected' ? 'Rejected' : 'Pending')
          }).subscribe({ error: () => {} });
        }
        this.submittingResult = false;
        this.resultMsg = isResubmit
          ? 'Result corrected and resubmitted for Admin approval.'
          : 'Interview result submitted (Pending Admin approval).';
        this.loadInterviews();
      },
      error: (err) => {
        this.submittingResult = false;
        this.resultError = err.error?.detail || 'Failed to submit interview result.';
      }
    });
  }

  approveSubmittedResult(): void {
    if (!this.currentResult || this.submittingResult) return;
    if ((this.verifyForm.verification_remarks || '').trim().length < 3) {
      this.resultError = 'Please enter verification remarks (minimum 3 characters).';
      return;
    }
    this.submittingResult = true;
    this.resultError = '';
    this.resultMsg = '';

    this.api.verifyResult(this.currentResult.id, {
      admin_verified_result: this.verifyForm.admin_verified_result,
      verification_remarks: this.verifyForm.verification_remarks.trim()
    }).subscribe({
      next: (res) => {
        this.submittingResult = false;
        this.currentResult = res;
        this.resultMsg = `Result approved as ${res.admin_verified_result}.`;
        this.loadInterviews();
      },
      error: (err) => {
        this.submittingResult = false;
        this.resultError = err.error?.detail || 'Failed to approve result.';
      }
    });
  }

  requestResultCorrection(): void {
    if (!this.currentResult || this.submittingResult) return;
    if ((this.verifyForm.verification_remarks || '').trim().length < 3) {
      this.resultError = 'Please enter correction comments (minimum 3 characters).';
      return;
    }
    this.submittingResult = true;
    this.resultError = '';
    this.resultMsg = '';

    this.api.rejectResult(this.currentResult.id, {
      verification_remarks: this.verifyForm.verification_remarks.trim()
    }).subscribe({
      next: (res) => {
        this.submittingResult = false;
        this.currentResult = res;
        this.resultMsg = 'Correction requested. Team Lead can now edit and resubmit.';
        this.loadInterviews();
      },
      error: (err) => {
        this.submittingResult = false;
        this.resultError = err.error?.detail || 'Failed to request correction.';
      }
    });
  }
}
