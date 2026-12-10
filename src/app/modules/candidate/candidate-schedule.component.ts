import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { Interview } from '../../core/models/isms.models';

@Component({
  selector: 'app-candidate-schedule',
  template: `
    <div class="page-wrapper max-w-2xl mx-auto">
      <app-page-header
        [title]="parentInterview ? 'Schedule Next Interview Round' : 'Schedule Interview'"
        [subtitle]="parentInterview
          ? ('Progressing from ' + parentInterview.interview_id + ' (' + parentInterview.round + ' — ' + parentInterview.company_name + ')')
          : 'Enter interview details and upload mandatory email screenshots'">
        <a routerLink="/candidate" class="btn-secondary">Back</a>
      </app-page-header>

      <app-alert *ngIf="errorMessage" type="error" [message]="errorMessage"></app-alert>
      <app-alert *ngIf="successMessage" type="success" [message]="successMessage"></app-alert>

      <form [formGroup]="scheduleForm" (ngSubmit)="onSubmit()" class="bg-white rounded-lg border border-[#E4E4E7] shadow-card p-5 space-y-5">
        <!-- Group 1: Company & Job Details -->
        <div class="space-y-3">
          <h3 class="text-xs font-semibold uppercase tracking-wider text-[#71717A]">Company &amp; Job Details</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="form-label">Hiring Company *</label>
              <input type="text" formControlName="company_name" class="form-input" placeholder="e.g. Acme Corp" />
            </div>
            <div>
              <label class="form-label">Job Role *</label>
              <input type="text" formControlName="job_role" class="form-input" placeholder="e.g. Senior Backend Engineer" />
            </div>
          </div>
        </div>

        <!-- Group 2: Interview Round & Technology -->
        <div class="space-y-3 pt-3 border-t border-[#E4E4E7]">
          <h3 class="text-xs font-semibold uppercase tracking-wider text-[#71717A]">Round &amp; Technology</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="form-label">Interview Round *</label>
              <select formControlName="round" class="form-input">
                <option value="L1">Round 1 (L1 Technical)</option>
                <option value="L2">Round 2 (L2 Technical)</option>
                <option value="L3">Round 3 (L3 Managerial)</option>
                <option value="HR">HR / Final Discussion</option>
              </select>
            </div>
            <div>
              <label class="form-label">Technology Focus *</label>
              <input type="text" formControlName="technology" class="form-input" placeholder="e.g. Java, Spring Boot, AWS" />
            </div>
          </div>
        </div>

        <!-- Group 3: Date, Time & Meeting Link -->
        <div class="space-y-3 pt-3 border-t border-[#E4E4E7]">
          <h3 class="text-xs font-semibold uppercase tracking-wider text-[#71717A]">Date, Time &amp; Meeting Link</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="form-label">Interview Date *</label>
              <input type="date" formControlName="interview_date" class="form-input" />
            </div>
            <div>
              <label class="form-label">Interview Time *</label>
              <app-time-picker-12h formControlName="interview_time"></app-time-picker-12h>
            </div>
          </div>
          <div>
            <label class="form-label">Meeting Link</label>
            <input type="url" formControlName="meeting_link" class="form-input" placeholder="https://meet.google.com/..." />
          </div>
        </div>

        <!-- Group 4: HR Details -->
        <div class="space-y-3 pt-3 border-t border-[#E4E4E7]">
          <h3 class="text-xs font-semibold uppercase tracking-wider text-[#71717A]">HR Details</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="form-label">HR Email</label>
              <input type="email" formControlName="hr_email" class="form-input" placeholder="hr@company.com" />
            </div>
            <div>
              <label class="form-label">HR Contact Number</label>
              <input type="text" formControlName="hr_contact" class="form-input" placeholder="9876543210" />
            </div>
          </div>
          <div>
            <label class="form-label">Notes / Guidance</label>
            <textarea formControlName="additional_remarks" rows="2" class="form-input" placeholder="Specific technical topics or notes..."></textarea>
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-3 border-t border-[#E4E4E7]">
          <a routerLink="/candidate" class="btn-secondary">Cancel</a>
          <button type="submit" [disabled]="scheduleForm.invalid || loading || interviewId !== null" class="btn-primary">
            <span *ngIf="!loading">{{ interviewId ? 'Details Saved' : 'Save & Continue to Screenshots' }}</span>
            <span *ngIf="loading">Submitting...</span>
          </button>
        </div>
      </form>

      <!-- Group 5: Mandatory Email Screenshots -->
      <div *ngIf="interviewId" class="bg-white rounded-lg border border-[#E4E4E7] shadow-card p-5 space-y-4">
        <app-attachment-upload [interviewId]="interviewId" (allUploaded)="onAttachmentsComplete()"></app-attachment-upload>
        <div *ngIf="attachmentsReady" class="flex justify-end pt-2 border-t border-[#E4E4E7]">
          <button type="button" class="btn-primary" [disabled]="finalizing" (click)="finalizeInterview()">
            {{ finalizing ? 'Finalizing...' : 'Finalize Interview' }}
          </button>
        </div>
      </div>
    </div>
  `
})
export class CandidateScheduleComponent implements OnInit {
  private readonly pendingInterviewBaseKey = 'isms_pending_interview_id';

  private get pendingInterviewKey(): string {
    const userId = this.auth.currentUserValue?.id;
    return userId ? `${this.pendingInterviewBaseKey}_user_${userId}` : this.pendingInterviewBaseKey;
  }

  scheduleForm: FormGroup;
  interviewId: number | null = null;
  parentInterviewId: number | null = null;
  parentInterview: Interview | null = null;
  attachmentsReady = false;

  loading = false;
  finalizing = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    private auth: AuthService,
    private route: ActivatedRoute,
    public router: Router
  ) {
    this.scheduleForm = this.fb.group({
      company_name: ['', Validators.required],
      job_role: ['', Validators.required],
      technology: ['', Validators.required],
      round: ['L1', Validators.required],
      interview_date: ['', Validators.required],
      interview_time: ['', Validators.required],
      meeting_link: [''],
      hr_email: [''],
      hr_contact: [''],
      additional_remarks: ['']
    });
  }

  ngOnInit(): void {
    const parentParam = this.route.snapshot.queryParams['parentInterviewId'];
    const parsedParentId = Number(parentParam);
    if (Number.isInteger(parsedParentId) && parsedParentId > 0) {
      this.parentInterviewId = parsedParentId;
      this.api.getInterviewById(parsedParentId).subscribe({
        next: (parent) => {
          this.parentInterview = parent;
          const prevRound = (parent.round || '').toUpperCase();
          const suggested = prevRound === 'L1' ? 'L2' : (prevRound === 'L2' ? 'L3' : 'HR');
          this.scheduleForm.patchValue({
            company_name: parent.company_name || '',
            job_role: parent.job_role || '',
            technology: parent.technology || '',
            round: suggested,
            hr_email: parent.hr_email || '',
            hr_contact: parent.hr_contact || '',
            meeting_link: parent.meeting_link || ''
          });
          this.scheduleForm.get('company_name')?.disable();
          this.scheduleForm.get('job_role')?.disable();
          this.scheduleForm.get('technology')?.disable();
        },
        error: (err) => {
          this.errorMessage = err.error?.detail || 'Unable to load parent interview details.';
        }
      });
      return;
    }

    const savedId = localStorage.getItem(this.pendingInterviewKey);
    if (!savedId) return;
    const parsedId = Number(savedId);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      localStorage.removeItem(this.pendingInterviewKey);
      return;
    }

    this.api.getInterviewById(parsedId).subscribe({
      next: (interview) => {
        if (interview && interview.status === 'Submitted') {
          this.interviewId = interview.id;
          this.scheduleForm.patchValue({
            company_name: interview.company_name || '',
            job_role: interview.job_role || '',
            technology: interview.technology || '',
            round: interview.round || 'L1',
            interview_date: interview.interview_date || '',
            interview_time: interview.interview_time || '',
            meeting_link: interview.meeting_link || '',
            hr_email: interview.hr_email || '',
            hr_contact: interview.hr_contact || '',
            additional_remarks: interview.additional_remarks || ''
          });
          this.scheduleForm.disable();
        } else {
          localStorage.removeItem(this.pendingInterviewKey);
        }
      },
      error: () => {
        localStorage.removeItem(this.pendingInterviewKey);
      }
    });
  }

  onSubmit(): void {
    if (this.scheduleForm.invalid || this.loading || this.interviewId !== null) return;

    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.attachmentsReady = false;

    const raw = this.scheduleForm.getRawValue();
    const payload = { ...raw };
    if (!payload.hr_email) delete payload.hr_email;
    if (!payload.meeting_link) delete payload.meeting_link;

    if (this.parentInterviewId) {
      this.api.scheduleNextRound({
        parent_interview_id: this.parentInterviewId,
        round: payload.round,
        interview_date: payload.interview_date,
        interview_time: payload.interview_time,
        timezone: this.parentInterview?.timezone || 'Asia/Kolkata',
        meeting_link: payload.meeting_link,
        hr_email: payload.hr_email,
        hr_contact: payload.hr_contact,
        additional_remarks: payload.additional_remarks
      }).subscribe({
        next: (interview) => {
          this.interviewId = interview.id;
          localStorage.setItem(this.pendingInterviewKey, String(interview.id));
          this.scheduleForm.disable();
          this.loading = false;
        },
        error: (err) => {
          this.loading = false;
          this.errorMessage = typeof err.error?.detail === 'string' ? err.error.detail : 'Failed to schedule next round';
        }
      });
      return;
    }

    this.api.submitInterview(payload).subscribe({
      next: (interview) => {
        this.interviewId = interview.id;
        localStorage.setItem(this.pendingInterviewKey, String(interview.id));
        this.scheduleForm.disable();
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = typeof err.error?.detail === 'string' ? err.error.detail : 'Failed to schedule interview';
      }
    });
  }

  onAttachmentsComplete(): void {
    this.attachmentsReady = true;
  }

  finalizeInterview(): void {
    if (!this.interviewId || this.finalizing) return;

    this.finalizing = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.api.finalizeInterview(this.interviewId).subscribe({
      next: () => {
        this.finalizing = false;
        localStorage.removeItem(this.pendingInterviewKey);
        this.successMessage = 'Interview finalized successfully. Redirecting to dashboard...';
        this.router.navigate(['/candidate']);
      },
      error: (err) => {
        this.finalizing = false;
        this.errorMessage = typeof err.error?.detail === 'string'
          ? err.error.detail
          : 'Failed to finalize interview. Please ensure both attachments are uploaded.';
      }
    });
  }
}
