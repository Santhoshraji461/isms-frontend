import { Component, OnInit, OnDestroy } from '@angular/core';
import { HttpEventType } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { CandidateCompleteJourney, CandidateProgressionTree, Interview } from '../../core/models/isms.models';

interface PendingAttachmentCorrection {
  interview: Interview;
  slotType: string;
  slotLabel: string;
  status: string;
  comment: string;
}

@Component({
  selector: 'app-candidate-journey',
  template: `
    <div class="page-wrapper max-w-4xl mx-auto">
      <app-page-header
        title="My Interview Journey"
        subtitle="Interview rounds, screenshot verification status, schedule history, and timeline">
        <button *ngIf="isCandidate" type="button" (click)="refreshAttachmentStatuses()" [disabled]="loadingInterviews" class="btn-secondary text-xs">
          {{ loadingInterviews ? 'Refreshing...' : 'Refresh' }}
        </button>
        <a *ngIf="isCandidate" routerLink="/candidate/schedule" class="btn-primary text-xs">+ Schedule Interview</a>
      </app-page-header>

      <app-alert *ngIf="journeyError" type="error" [message]="journeyError"></app-alert>

      <!-- Candidate Summary Strip -->
      <div *ngIf="journey" class="bg-white px-4 py-3 rounded-lg border border-[#E4E4E7] shadow-card flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="flex items-center gap-2">
          <span class="font-semibold text-sm text-[#27272A]">{{ journey.candidate_name }}</span>
          <span class="badge-info font-mono">{{ journey.candidate_code }}</span>
        </div>
        <div class="text-[#71717A]">
          Registered {{ journey.registered_at | date:'mediumDate' }} &middot; {{ journey.total_processes }} hiring process(es)
        </div>
      </div>

      <!-- High-Visibility Screenshot Correction Banner -->
      <div *ngIf="isCandidate && pendingCorrections.length > 0"
        class="p-4 rounded-lg border border-amber-300 bg-amber-50 space-y-2.5">
        <div class="text-sm font-semibold text-[#B45309]">
          Action Required: Email Screenshot Corrections ({{ pendingCorrections.length }})
        </div>
        <div *ngFor="let item of pendingCorrections" class="bg-white rounded-md border border-amber-200 p-3 text-xs space-y-1">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-medium text-[#27272A]">
              <span class="font-mono font-semibold text-[#047857]">{{ item.interview.interview_id }}</span>
              &middot; {{ item.interview.company_name || 'Company' }} ({{ item.interview.round }}) &mdash; {{ item.slotLabel }}
            </span>
            <app-status-badge [status]="item.status"></app-status-badge>
          </div>
          <p class="text-[#71717A]"><strong>Reviewer Comment:</strong> {{ item.comment }}</p>
        </div>
      </div>

      <!-- Candidate Rounds & Screenshot Verification -->
      <div *ngIf="isCandidate" class="space-y-4">
        <app-alert *ngIf="interviewsError" type="error" [message]="interviewsError"></app-alert>
        <app-spinner *ngIf="loadingInterviews && interviews.length === 0" label="Loading your interviews..."></app-spinner>

        <div *ngIf="!loadingInterviews && !interviewsError && interviews.length === 0"
          class="bg-white rounded-lg border border-[#E4E4E7] p-6">
          <app-empty-state title="No interviews found" description="Schedule an interview to begin your journey.">
            <a routerLink="/candidate/schedule" class="btn-primary text-xs">+ Schedule Interview</a>
          </app-empty-state>
        </div>

        <div *ngFor="let iv of interviews" class="bg-white p-4 sm:p-5 rounded-lg border border-[#E4E4E7] shadow-card space-y-4">
          <!-- Round Header -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E4E4E7]">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-mono text-xs font-semibold text-[#047857]">{{ iv.interview_id }}</span>
                <span class="text-sm font-semibold text-[#27272A]">{{ iv.company_name || 'Company' }} &mdash; {{ iv.round }}</span>
                <span class="text-xs text-[#71717A]">({{ iv.job_role }})</span>
              </div>
              <div class="text-xs text-[#71717A] mt-0.5">{{ iv.interview_date }} &middot; {{ iv.interview_time }}</div>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <app-status-badge [status]="iv.status"></app-status-badge>
              <a *ngIf="canScheduleNextRound(iv)"
                [routerLink]="['/candidate/schedule']"
                [queryParams]="{ parentInterviewId: iv.id }"
                class="btn-primary py-1 px-2.5 text-xs">
                Schedule Next Round
              </a>
              <button *ngIf="canModifySchedule(iv)" type="button" (click)="openScheduleModal(iv, 'reschedule')"
                class="btn-secondary py-1 px-2.5 text-xs">
                Reschedule
              </button>
              <button *ngIf="canModifySchedule(iv)" type="button" (click)="openScheduleModal(iv, 'cancel')"
                class="btn-danger py-1 px-2.5 text-xs">
                Cancel
              </button>
            </div>
          </div>

          <!-- Support & Result Summary -->
          <div class="flex flex-wrap items-center justify-between gap-3 bg-[#F7F8F5] px-3.5 py-2.5 rounded-md border border-[#E4E4E7] text-xs">
            <div>
              <span class="text-[#71717A]">Assigned Support: </span>
              <span class="font-medium text-[#27272A]">{{ iv.active_assignment?.support_member_name || 'Not yet assigned' }}</span>
              <span *ngIf="iv.active_assignment?.status" class="ml-1.5 text-[#71717A]">({{ iv.active_assignment?.status }})</span>
            </div>
            <div *ngIf="iv.result_verification_status === 'Verified' && iv.final_result" class="flex items-center gap-1.5">
              <span class="text-[#71717A]">Approved Result:</span>
              <app-status-badge [status]="iv.final_result"></app-status-badge>
            </div>
          </div>

          <div *ngIf="attachmentsLoading[iv.id]" class="text-xs text-[#71717A]">Loading screenshot statuses...</div>
          <div *ngIf="attachmentsError[iv.id]" class="p-2.5 bg-red-50 border border-red-200 text-[#DC2626] rounded-md text-xs flex items-center justify-between gap-2">
            <span>{{ attachmentsError[iv.id] }}</span>
            <button type="button" (click)="loadAttachments(iv.id, iv.status)" class="underline font-medium">Retry</button>
          </div>

          <!-- Mandatory Screenshot Cards -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div *ngFor="let slot of attachmentSlots" class="p-3.5 rounded-md border space-y-2.5"
              [ngClass]="{
                'border-red-300 bg-red-50/30': getDisplayStatus(iv.id, slot.type) === 'Incorrect Details',
                'border-amber-300 bg-amber-50/30': getDisplayStatus(iv.id, slot.type) === 'Needs Clarification',
                'border-emerald-200 bg-[#ECFDF5]/30': getDisplayStatus(iv.id, slot.type) === 'Verified',
                'border-[#E4E4E7] bg-white': getDisplayStatus(iv.id, slot.type) !== 'Incorrect Details' && getDisplayStatus(iv.id, slot.type) !== 'Needs Clarification' && getDisplayStatus(iv.id, slot.type) !== 'Verified'
              }">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold text-[#27272A]">{{ slot.label }}</span>
                <app-status-badge [status]="getDisplayStatus(iv.id, slot.type)"></app-status-badge>
              </div>

              <div *ngIf="hasAttachment(iv.id, slot.type)" class="space-y-1.5">
                <div *ngIf="iv.status === 'Verified'" class="p-2 rounded bg-[#ECFDF5] border border-emerald-200 text-xs text-[#15803D]">
                  Screenshot verified and locked.
                </div>
                <ng-container *ngIf="iv.status !== 'Verified'">
                  <div *ngIf="previewUrls[getKey(iv.id, slot.type)]" class="space-y-1">
                    <img [src]="previewUrls[getKey(iv.id, slot.type)]"
                      [alt]="slot.label + ' for ' + iv.interview_id"
                      class="w-full max-h-44 object-contain rounded border border-[#E4E4E7] bg-[#F7F8F5] cursor-pointer"
                      (click)="toggleZoom(getKey(iv.id, slot.type))" />
                    <button type="button" (click)="toggleZoom(getKey(iv.id, slot.type))" class="text-[11px] font-medium text-[#047857] hover:underline">
                      {{ zoomedKey === getKey(iv.id, slot.type) ? 'Close Preview' : 'Enlarge Screenshot' }}
                    </button>
                  </div>
                  <div *ngIf="previewLoading[getKey(iv.id, slot.type)]" class="p-3 rounded border border-dashed border-[#E4E4E7] text-center text-xs text-[#71717A]">
                    Loading preview...
                  </div>
                  <div *ngIf="previewError[getKey(iv.id, slot.type)]" class="p-2 rounded border border-[#E4E4E7] text-xs text-[#71717A] flex justify-between">
                    <span>{{ previewError[getKey(iv.id, slot.type)] }}</span>
                    <button type="button" (click)="retryPreview(iv.id, slot.type)" class="text-[#047857] font-medium hover:underline">Retry</button>
                  </div>
                </ng-container>
              </div>

              <div *ngIf="!hasAttachment(iv.id, slot.type) && !attachmentsLoading[iv.id]"
                class="p-2.5 rounded border border-dashed border-[#E4E4E7] text-xs text-[#71717A]">
                No screenshot uploaded yet.
              </div>

              <div *ngIf="getAttachmentComment(iv.id, slot.type)"
                class="text-xs rounded p-2 border"
                [ngClass]="getDisplayStatus(iv.id, slot.type) === 'Incorrect Details' ? 'text-[#DC2626] bg-red-50 border-red-200' : 'text-[#B45309] bg-amber-50 border-amber-200'">
                <strong>Reviewer Comment:</strong> {{ getAttachmentComment(iv.id, slot.type) }}
              </div>

              <div *ngIf="canReupload(iv, slot.type) || canInitialUpload(iv, slot.type)" class="pt-1 space-y-1">
                <label class="btn-primary py-1.5 px-3 text-xs cursor-pointer"
                  [class.opacity-60]="uploadingKey === getKey(iv.id, slot.type)"
                  [class.pointer-events-none]="uploadingKey === getKey(iv.id, slot.type)">
                  <span>
                    {{ uploadingKey === getKey(iv.id, slot.type)
                      ? ('Uploading... ' + (uploadProgress[getKey(iv.id, slot.type)] || 0) + '%')
                      : (canInitialUpload(iv, slot.type) ? 'Upload Screenshot' : 'Re-upload Screenshot') }}
                  </span>
                  <input type="file" accept="image/jpeg,image/png" class="hidden"
                    [disabled]="uploadingKey === getKey(iv.id, slot.type)"
                    (change)="onFileSelected($event, iv.id, slot.type)" />
                </label>
                <p class="text-[11px] text-[#71717A]">JPEG or PNG (max 5 MiB)</p>
              </div>
            </div>
          </div>

          <!-- Expandable Round & Schedule History -->
          <div class="pt-2 border-t border-[#E4E4E7] flex flex-wrap items-center gap-4 text-xs">
            <button type="button" (click)="toggleRoundHistory(iv.id)" class="font-medium text-[#047857] hover:underline">
              {{ showRoundHistory[iv.id] ? 'Hide Round History' : 'Round History' }}
            </button>
            <button type="button" (click)="showScheduleHistoryMap[iv.id] = !showScheduleHistoryMap[iv.id]" class="font-medium text-[#27272A] hover:underline">
              {{ showScheduleHistoryMap[iv.id] ? 'Hide Schedule History' : 'Schedule History (' + (iv.schedule_history?.length || 0) + ')' }}
            </button>
          </div>

          <div *ngIf="showRoundHistory[iv.id]" class="space-y-1.5 pt-1">
            <div *ngIf="progressionByInterview[iv.id]?.rounds?.length; else singleRoundTpl" class="space-y-1.5">
              <div *ngFor="let r of progressionByInterview[iv.id]!.rounds"
                class="p-2.5 rounded-md border text-xs flex flex-wrap items-center justify-between gap-2"
                [ngClass]="r.id === iv.id ? 'border-[#047857] bg-[#ECFDF5]' : 'border-[#E4E4E7] bg-[#F7F8F5]'">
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
            <ng-template #singleRoundTpl>
              <div class="text-xs text-[#71717A]">Single round in this interview process.</div>
            </ng-template>
          </div>

          <div *ngIf="showScheduleHistoryMap[iv.id]" class="space-y-1.5 pt-1">
            <div *ngIf="iv.status === 'Cancelled'" class="p-2.5 rounded-md border border-red-200 bg-red-50 text-xs text-[#DC2626]">
              <strong>Cancelled:</strong> {{ iv.additional_remarks || 'Cancelled by candidate' }}
            </div>
            <div *ngIf="!iv.schedule_history?.length && iv.status !== 'Cancelled'" class="text-xs text-[#71717A]">
              No schedule changes yet
            </div>
            <div *ngFor="let sh of iv.schedule_history" class="p-2.5 rounded-md border border-[#E4E4E7] bg-[#F7F8F5] text-xs space-y-0.5">
              <div class="flex justify-between gap-2">
                <span class="font-medium text-[#27272A]">Previous: {{ sh.previous_date }} &middot; {{ sh.previous_time }}</span>
                <span class="text-[#71717A]">{{ sh.created_at | date:'short' }}</span>
              </div>
              <div class="text-[#27272A]">Updated: {{ iv.interview_date }} &middot; {{ iv.interview_time }}</div>
              <div class="text-[#71717A]">Reason: {{ sh.reason || 'N/A' }} &middot; By: {{ sh.changed_by_name || ('User #' + sh.changed_by_user_id) }}</div>
            </div>
          </div>

          <app-alert *ngIf="uploadSuccess[iv.id]" type="success" [message]="uploadSuccess[iv.id]"></app-alert>
          <app-alert *ngIf="uploadError[iv.id]" type="error" [message]="uploadError[iv.id]"></app-alert>
        </div>
      </div>

      <!-- Lightbox -->
      <div *ngIf="zoomedKey && previewUrls[zoomedKey]" class="modal-overlay" (click)="zoomedKey = null">
        <div class="bg-white rounded-lg max-w-4xl w-full p-4 space-y-3 shadow-lg border border-[#E4E4E7]" (click)="$event.stopPropagation()">
          <div class="flex justify-between items-center border-b border-[#E4E4E7] pb-2">
            <span class="text-sm font-semibold text-[#27272A]">Email Screenshot Preview</span>
            <button type="button" (click)="zoomedKey = null" class="btn-secondary py-1 px-2.5 text-xs">Close</button>
          </div>
          <div class="flex justify-center max-h-[75vh] overflow-auto">
            <img [src]="previewUrls[zoomedKey]" alt="Enlarged email screenshot preview" class="max-w-full max-h-[72vh] object-contain rounded" />
          </div>
        </div>
      </div>

      <!-- Reschedule / Cancel Modal -->
      <div *ngIf="scheduleModalInterview" class="modal-overlay">
        <div class="modal-container max-w-md">
          <div class="flex justify-between items-center pb-2 border-b border-[#E4E4E7]">
            <h3 class="text-base font-semibold text-[#27272A]">
              {{ scheduleModalMode === 'cancel' ? 'Cancel Interview' : 'Reschedule Interview' }} &mdash; {{ scheduleModalInterview.interview_id }}
            </h3>
            <button type="button" (click)="closeScheduleModal()" class="text-[#71717A] hover:text-[#27272A] text-lg">&times;</button>
          </div>
          <app-alert *ngIf="scheduleModalError" type="error" [message]="scheduleModalError"></app-alert>

          <ng-container *ngIf="scheduleModalMode === 'reschedule'">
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
            <label class="form-label">{{ scheduleModalMode === 'cancel' ? 'Cancellation Reason *' : 'Reschedule Reason *' }}</label>
            <textarea [(ngModel)]="rescheduleForm.reschedule_reason" rows="2" class="form-input" placeholder="Provide reason..."></textarea>
          </div>

          <div class="flex justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <button type="button" (click)="closeScheduleModal()" class="btn-secondary text-xs">Close</button>
            <button type="button" (click)="submitScheduleChange()" [disabled]="submittingScheduleChange"
              [ngClass]="scheduleModalMode === 'cancel' ? 'btn-danger' : 'btn-primary'" class="text-xs">
              {{ submittingScheduleChange ? 'Saving...' : (scheduleModalMode === 'cancel' ? 'Confirm Cancel' : 'Confirm Reschedule') }}
            </button>
          </div>
        </div>
      </div>

      <!-- Chronological Timeline -->
      <div *ngIf="journey" class="bg-white p-5 rounded-lg border border-[#E4E4E7] shadow-card space-y-4">
        <h3 class="text-sm font-semibold text-[#27272A]">Activity Timeline</h3>
        <div class="relative border-l border-[#E4E4E7] ml-2.5 space-y-4">
          <div *ngFor="let evt of journey.unified_timeline" class="relative pl-5">
            <div class="absolute -left-1.5 top-1.5 w-3 h-3 rounded-full border-2 border-white"
              [ngClass]="{
                'bg-[#047857]': evt.event_type.includes('VERIFIED') || evt.event_type.includes('COMPLETED'),
                'bg-[#DC2626]': evt.event_type.includes('REJECTED'),
                'bg-[#27272A]': !evt.event_type.includes('VERIFIED') && !evt.event_type.includes('COMPLETED') && !evt.event_type.includes('REJECTED')
              }"></div>
            <div class="bg-[#F7F8F5] p-3 rounded-md border border-[#E4E4E7]">
              <div class="flex flex-wrap justify-between items-center gap-2 text-[11px] text-[#71717A]">
                <span class="font-semibold uppercase tracking-wider">{{ evt.event_type }}</span>
                <span>{{ evt.timestamp | date:'short' }}</span>
              </div>
              <div class="text-xs font-semibold text-[#27272A] mt-1">{{ evt.title }}</div>
              <p class="text-xs text-[#71717A] mt-0.5">{{ evt.description }}</p>
            </div>
          </div>
        </div>
      </div>

      <app-spinner *ngIf="!journey && !journeyError" label="Loading candidate journey..."></app-spinner>
    </div>
  `
})
export class CandidateJourneyComponent implements OnInit, OnDestroy {
  journey: CandidateCompleteJourney | null = null;
  journeyError = '';
  isCandidate = false;

  interviews: Interview[] = [];
  loadingInterviews = false;
  interviewsError = '';

  attachmentsByInterview: Record<number, Record<string, any>> = {};
  attachmentsLoading: Record<number, boolean> = {};
  attachmentsError: Record<number, string> = {};

  previewUrls: Record<string, string> = {};
  previewLoading: Record<string, boolean> = {};
  previewError: Record<string, string> = {};
  zoomedKey: string | null = null;

  uploadingKey: string | null = null;
  uploadProgress: Record<string, number> = {};
  uploadSuccess: Record<number, string> = {};
  uploadError: Record<number, string> = {};
  progressionByInterview: Record<number, CandidateProgressionTree> = {};
  showRoundHistory: Record<number, boolean> = {};
  showScheduleHistoryMap: Record<number, boolean> = {};

  scheduleModalInterview: Interview | null = null;
  scheduleModalMode: 'reschedule' | 'cancel' = 'reschedule';
  submittingScheduleChange = false;
  scheduleModalError = '';
  rescheduleForm = {
    interview_date: '',
    interview_time: '',
    meeting_link: '',
    reschedule_reason: ''
  };

  private subscriptions = new Subscription();

  readonly attachmentSlots = [
    { type: 'candidate_email', label: 'Candidate Support Email' },
    { type: 'hr_invitation', label: 'HR Interview Invitation Email' }
  ];

  constructor(
    private api: ApiService,
    private auth: AuthService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.isCandidate = this.auth.hasRole(['CANDIDATE']);
    this.subscriptions.add(
      this.route.queryParams.subscribe((params) => {
        const candidateId = params['candidateId'];
        if (this.isCandidate) {
          this.loadMyJourney();
          this.loadMyInterviews();
        } else if (candidateId) {
          this.loadCandidateJourneyById(Number(candidateId));
        }
      })
    );
  }

  get pendingCorrections(): PendingAttachmentCorrection[] {
    const items: PendingAttachmentCorrection[] = [];
    for (const iv of this.interviews) {
      for (const slot of this.attachmentSlots) {
        if (this.canReupload(iv, slot.type)) {
          items.push({
            interview: iv,
            slotType: slot.type,
            slotLabel: slot.label,
            status: this.getDisplayStatus(iv.id, slot.type),
            comment: this.getAttachmentComment(iv.id, slot.type)
          });
        }
      }
    }
    return items;
  }

  getKey(interviewId: number, type: string): string {
    return `${interviewId}_${type}`;
  }

  hasAttachment(interviewId: number, type: string): boolean {
    return !!this.attachmentsByInterview[interviewId]?.[type];
  }

  refreshAttachmentStatuses(): void {
    if (!this.isCandidate) return;
    this.loadMyInterviews();
  }

  private loadMyJourney(): void {
    this.journeyError = '';
    this.subscriptions.add(
      this.api.getMyJourney().subscribe({
        next: (j) => { this.journey = j; },
        error: (err) => { this.journeyError = err.error?.detail || 'Failed to load candidate journey.'; }
      })
    );
  }

  private loadCandidateJourneyById(candidateId: number): void {
    this.journeyError = '';
    this.subscriptions.add(
      this.api.getCandidateJourney(candidateId).subscribe({
        next: (j) => { this.journey = j; },
        error: (err) => { this.journeyError = err.error?.detail || 'Failed to load candidate journey.'; }
      })
    );
  }

  private loadMyInterviews(): void {
    this.loadingInterviews = true;
    this.interviewsError = '';
    this.subscriptions.add(
      this.api.getMyInterviews(undefined, 1, 100).subscribe({
        next: (list) => {
          this.loadingInterviews = false;
          this.interviews = list?.interviews || [];
          this.interviews.forEach((iv) => this.loadAttachments(iv.id, iv.status));
        },
        error: (err) => {
          this.loadingInterviews = false;
          this.interviewsError = err.error?.detail || 'Failed to load your interviews.';
        }
      })
    );
  }

  loadAttachments(interviewId: number, interviewStatus?: string): void {
    this.attachmentsLoading[interviewId] = true;
    this.attachmentsError[interviewId] = '';

    this.subscriptions.add(
      this.api.listAttachments(interviewId).subscribe({
        next: (atts) => {
          this.attachmentsLoading[interviewId] = false;
          const map: Record<string, any> = {};
          (atts || []).forEach((a) => { map[a.type] = a; });
          this.attachmentsByInterview = { ...this.attachmentsByInterview, [interviewId]: map };

          const resolvedStatus = interviewStatus ?? this.interviews.find((i) => i.id === interviewId)?.status;
          this.attachmentSlots.forEach((slot) => {
            const att = map[slot.type];
            const key = this.getKey(interviewId, slot.type);
            if (!att) {
              this.revokePreviewUrl(key);
              delete this.previewError[key];
              return;
            }
            if (resolvedStatus !== 'Verified') {
              this.loadPreview(interviewId, slot.type, att.version_token || att.file_path);
            } else {
              this.revokePreviewUrl(key);
            }
          });
        },
        error: (err) => {
          this.attachmentsLoading[interviewId] = false;
          this.attachmentsError[interviewId] = err.error?.detail || 'Failed to load attachment details.';
        }
      })
    );
  }

  retryPreview(interviewId: number, type: string): void {
    const att = this.attachmentsByInterview[interviewId]?.[type];
    this.loadPreview(interviewId, type, att?.version_token || att?.file_path);
  }

  private loadPreview(interviewId: number, type: string, versionToken?: string): void {
    const key = this.getKey(interviewId, type);
    this.previewLoading[key] = true;
    this.previewError[key] = '';
    this.revokePreviewUrl(key);

    this.subscriptions.add(
      this.api.getAttachmentPreview(type, interviewId, versionToken).subscribe({
        next: (blob) => {
          this.previewLoading[key] = false;
          this.previewUrls[key] = URL.createObjectURL(blob);
        },
        error: (err) => {
          this.previewLoading[key] = false;
          this.previewError[key] = err.error?.detail || 'Screenshot preview unavailable.';
        }
      })
    );
  }

  toggleZoom(key: string): void {
    this.zoomedKey = this.zoomedKey === key ? null : key;
  }

  getDisplayStatus(interviewId: number, type: string): string {
    const att = this.attachmentsByInterview[interviewId]?.[type];
    if (!att) return 'Not Uploaded';
    if (att.verification_status === 'Needs Clarification' && !(att.verification_comment || '').trim()) {
      return 'Pending';
    }
    return att.verification_status || 'Pending';
  }

  getAttachmentComment(interviewId: number, type: string): string {
    return (this.attachmentsByInterview[interviewId]?.[type]?.verification_comment || '').trim();
  }

  canReupload(iv: Interview, type: string): boolean {
    if (iv.status === 'Verified') return false;
    const status = this.getDisplayStatus(iv.id, type);
    if (status === 'Incorrect Details') return true;
    return status === 'Needs Clarification' && !!this.getAttachmentComment(iv.id, type);
  }

  canInitialUpload(iv: Interview, type: string): boolean {
    if (iv.status === 'Verified') return false;
    return this.getDisplayStatus(iv.id, type) === 'Not Uploaded';
  }

  canScheduleNextRound(iv: Interview): boolean {
    const eligible =
      iv.result_verification_status === 'Verified' &&
      (iv.final_result === 'Selected' || iv.final_result === 'Cleared') &&
      (iv.round || '').toUpperCase() !== 'HR';
    if (!eligible) return false;
    return !this.interviews.some((child) => child.parent_interview_id === iv.id);
  }

  canModifySchedule(iv: Interview): boolean {
    return (
      iv.status !== 'Cancelled' &&
      iv.status !== 'Rejected' &&
      iv.result_verification_status !== 'Verified'
    );
  }

  openScheduleModal(iv: Interview, mode: 'reschedule' | 'cancel'): void {
    this.scheduleModalInterview = iv;
    this.scheduleModalMode = mode;
    this.scheduleModalError = '';
    this.rescheduleForm = {
      interview_date: iv.interview_date || '',
      interview_time: iv.interview_time || '',
      meeting_link: iv.meeting_link || '',
      reschedule_reason: ''
    };
  }

  closeScheduleModal(): void {
    this.scheduleModalInterview = null;
    this.scheduleModalError = '';
  }

  submitScheduleChange(): void {
    if (!this.scheduleModalInterview || this.submittingScheduleChange) return;
    const reason = (this.rescheduleForm.reschedule_reason || '').trim();
    if (!reason) {
      this.scheduleModalError = 'A reason is required.';
      return;
    }
    this.submittingScheduleChange = true;
    this.scheduleModalError = '';

    const ivId = this.scheduleModalInterview.id;
    const payload = this.scheduleModalMode === 'cancel'
      ? { cancel: true, reschedule_reason: reason }
      : {
          interview_date: this.rescheduleForm.interview_date,
          interview_time: this.rescheduleForm.interview_time.trim(),
          meeting_link: this.rescheduleForm.meeting_link.trim() || undefined,
          reschedule_reason: reason
        };

    this.subscriptions.add(
      this.api.rescheduleInterview(ivId, payload).subscribe({
        next: () => {
          this.submittingScheduleChange = false;
          this.scheduleModalInterview = null;
          this.loadMyJourney();
          this.loadMyInterviews();
        },
        error: (err) => {
          this.submittingScheduleChange = false;
          this.scheduleModalError = err.error?.detail || 'Failed to update interview schedule.';
        }
      })
    );
  }

  toggleRoundHistory(interviewId: number): void {
    const next = !this.showRoundHistory[interviewId];
    this.showRoundHistory[interviewId] = next;
    if (next && !this.progressionByInterview[interviewId]) {
      this.subscriptions.add(
        this.api.getProgressionTree(interviewId).subscribe({
          next: (tree) => { this.progressionByInterview[interviewId] = tree; },
          error: () => {}
        })
      );
    }
  }

  onFileSelected(event: Event, interviewId: number, type: string): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploadError[interviewId] = '';
    this.uploadSuccess[interviewId] = '';

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      this.uploadError[interviewId] = 'Only JPEG and PNG images are allowed.';
      input.value = '';
      return;
    }
    if (file.size === 0) {
      this.uploadError[interviewId] = 'Empty files are not allowed.';
      input.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.uploadError[interviewId] = 'File exceeds 5 MiB size limit.';
      input.value = '';
      return;
    }

    const key = this.getKey(interviewId, type);
    this.uploadingKey = key;
    this.uploadProgress[key] = 0;

    this.subscriptions.add(
      this.api.uploadAttachment(type as 'candidate_email' | 'hr_invitation', interviewId, file).subscribe({
        next: (httpEvent) => {
          if (httpEvent.type === HttpEventType.UploadProgress && httpEvent.total) {
            this.uploadProgress[key] = Math.round((100 * httpEvent.loaded) / httpEvent.total);
          }
          if (httpEvent.type === HttpEventType.Response) {
            this.uploadingKey = null;
            this.uploadProgress[key] = 100;
            this.uploadSuccess[interviewId] = 'Screenshot replaced and submitted for re-verification.';
            if (this.zoomedKey === key) this.zoomedKey = null;
            input.value = '';
            this.loadAttachments(interviewId);
          }
        },
        error: (err) => {
          this.uploadingKey = null;
          this.uploadProgress[key] = 0;
          this.uploadError[interviewId] = err.error?.detail || 'Failed to replace screenshot.';
          input.value = '';
          if (err.status === 409) this.loadAttachments(interviewId);
        }
      })
    );
  }

  private revokePreviewUrl(key: string): void {
    const url = this.previewUrls[key];
    if (url) {
      URL.revokeObjectURL(url);
      delete this.previewUrls[key];
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    Object.keys(this.previewUrls).forEach((key) => this.revokePreviewUrl(key));
  }
}
