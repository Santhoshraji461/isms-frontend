
import {
  Component, EventEmitter, Input, Output,
  OnChanges, OnDestroy, SimpleChanges
} from '@angular/core';

import { ApiService } from '../../core/services/api.service';
import { HttpEventType } from '@angular/common/http';
import { Subscription } from 'rxjs';

type AttachmentType = 'candidate_email' | 'hr_invitation';

@Component({
  selector: 'app-attachment-upload',
  templateUrl: './attachment-upload.component.html',
  styleUrls: ['./attachment-upload.component.css']
})
export class AttachmentUploadComponent implements OnChanges, OnDestroy {

  @Input() interviewId!: number;
  @Output() allUploaded = new EventEmitter<void>();

  candidateEmailFile: File | null = null;
  hrInvitationFile: File | null = null;

  candidateUploaded = false;
  hrUploaded = false;

  candidateProgress = 0;
  hrProgress = 0;

  candidatePreviewUrl = '';
  hrPreviewUrl = '';

  uploadInProgress = false;
  loadingAttachments = false;
  statusLoaded = false;
  uploadSuccess = false;
  errorMessage = '';

  private requests = new Subscription();

  constructor(private api: ApiService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['interviewId']) {
      this.requests.unsubscribe();
      this.requests = new Subscription();

      this.clearPreviews();

      this.candidateEmailFile = null;
      this.hrInvitationFile = null;
      this.candidateUploaded = false;
      this.hrUploaded = false;
      this.candidateProgress = 0;
      this.hrProgress = 0;
      this.uploadSuccess = false;
      this.uploadInProgress = false;
      this.loadingAttachments = false;
      this.statusLoaded = false;
      this.errorMessage = '';

      if (this.interviewId > 0) {
        this.loadAttachments();
      }
    }
  }

  loadAttachments(): void {
    if (!this.interviewId || this.loadingAttachments || this.uploadInProgress) {
      return;
    }

    this.loadingAttachments = true;
    this.statusLoaded = false;
    this.errorMessage = '';

    this.requests.add(
      this.api.listAttachments(this.interviewId).subscribe({
        next: attachments => {
          this.candidateUploaded = attachments.some(
            item => item.type === 'candidate_email'
          );

          this.hrUploaded = attachments.some(
            item => item.type === 'hr_invitation'
          );

          this.candidateProgress = this.candidateUploaded ? 100 : 0;
          this.hrProgress = this.hrUploaded ? 100 : 0;

          this.loadingAttachments = false;
          this.statusLoaded = true;

          this.checkCompletion();
        },
        error: () => {
          this.loadingAttachments = false;
          this.errorMessage = 'Unable to load attachment status. Please retry.';
        }
      })
    );
  }

  private isValidFile(file: File): boolean {
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      this.errorMessage = 'Only JPG and PNG images are allowed.';
      return false;
    }

    if (file.size === 0) {
      this.errorMessage = 'Empty files are not allowed.';
      return false;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.errorMessage = 'Maximum file size is 5 MiB.';
      return false;
    }

    return true;
  }

  onCandidateFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    this.errorMessage = '';

    if (this.candidatePreviewUrl) {
      URL.revokeObjectURL(this.candidatePreviewUrl);
    }

    this.candidatePreviewUrl = '';
    this.candidateEmailFile = null;

    if (file && this.isValidFile(file)) {
      this.candidateEmailFile = file;
      this.candidatePreviewUrl = URL.createObjectURL(file);
    } else {
      input.value = '';
    }
  }

  onHrFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    this.errorMessage = '';

    if (this.hrPreviewUrl) {
      URL.revokeObjectURL(this.hrPreviewUrl);
    }

    this.hrPreviewUrl = '';
    this.hrInvitationFile = null;

    if (file && this.isValidFile(file)) {
      this.hrInvitationFile = file;
      this.hrPreviewUrl = URL.createObjectURL(file);
    } else {
      input.value = '';
    }
  }

  get canUpload(): boolean {
    return this.interviewId > 0 &&
      this.statusLoaded &&
      !this.loadingAttachments &&
      !this.uploadInProgress &&
      !this.uploadSuccess &&
      (this.candidateUploaded || !!this.candidateEmailFile) &&
      (this.hrUploaded || !!this.hrInvitationFile);
  }

  uploadAll(): void {
    if (!this.canUpload) {
      return;
    }

    this.errorMessage = '';
    this.uploadInProgress = true;
    this.uploadNext();
  }

  private uploadNext(): void {
    if (!this.candidateUploaded && this.candidateEmailFile) {
      this.uploadFile('candidate_email', this.candidateEmailFile);
      return;
    }

    if (!this.hrUploaded && this.hrInvitationFile) {
      this.uploadFile('hr_invitation', this.hrInvitationFile);
      return;
    }

    this.uploadInProgress = false;
    this.checkCompletion();
  }

  private uploadFile(type: AttachmentType, file: File): void {
    this.requests.add(
      this.api.uploadAttachment(type, this.interviewId, file)
        .subscribe({
          next: event => {
            if (event.type === HttpEventType.UploadProgress && event.total) {
              const progress = Math.round(
                100 * event.loaded / event.total
              );

              if (type === 'candidate_email') {
                this.candidateProgress = progress;
              } else {
                this.hrProgress = progress;
              }
            }

            if (event.type === HttpEventType.Response) {
              if (type === 'candidate_email') {
                this.candidateUploaded = true;
                this.candidateProgress = 100;
              } else {
                this.hrUploaded = true;
                this.hrProgress = 100;
              }

              this.uploadNext();
            }
          },
          error: err => {
            this.uploadInProgress = false;

            if (type === 'candidate_email') {
              this.candidateProgress = 0;
            } else {
              this.hrProgress = 0;
            }

            if (err.status === 409) {
              this.loadAttachments();
            } else if (err.status === 413) {
              this.errorMessage = 'File exceeds the 5 MiB limit.';
            } else if (err.status === 415) {
              this.errorMessage = 'Unsupported file type.';
            } else {
              this.errorMessage =
                typeof err.error?.detail === 'string'
                  ? err.error.detail
                  : 'Upload failed. Please retry.';
            }
          }
        })
    );
  }

  private checkCompletion(): void {
    const complete = this.candidateUploaded && this.hrUploaded;

    if (complete && !this.uploadSuccess) {
      this.uploadSuccess = true;
      this.allUploaded.emit();
    } else if (!complete) {
      this.uploadSuccess = false;
    }
  }

  private clearPreviews(): void {
    if (this.candidatePreviewUrl) {
      URL.revokeObjectURL(this.candidatePreviewUrl);
    }

    if (this.hrPreviewUrl) {
      URL.revokeObjectURL(this.hrPreviewUrl);
    }

    this.candidatePreviewUrl = '';
    this.hrPreviewUrl = '';
  }

  ngOnDestroy(): void {
    this.requests.unsubscribe();
    this.clearPreviews();
  }
}
