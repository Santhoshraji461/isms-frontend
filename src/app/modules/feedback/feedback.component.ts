import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { InterviewFeedback } from '../../core/models/isms.models';

@Component({
  selector: 'app-feedback',
  templateUrl: './feedback.component.html',
  styleUrls: ['./feedback.component.css']
})
export class FeedbackComponent implements OnInit {
  interviewId!: number;
  feedbackList: InterviewFeedback[] = [];
  newFeedback: Partial<InterviewFeedback> = {};
  errorMessage = '';
  successMessage = '';

  constructor(private route: ActivatedRoute, private api: ApiService) {}

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('interviewId');
    if (id) {
      this.interviewId = +id;
      this.loadFeedback();
    } else {
      this.errorMessage = 'Interview ID is required to view feedback.';
    }
  }

  loadFeedback(): void {
    this.api.getFeedback(this.interviewId).subscribe({
      next: (fb) => (this.feedbackList = Array.isArray(fb) ? fb : [fb]),
      error: (err) => (this.errorMessage = err.error?.detail || 'Failed to load feedback')
    });
  }

  submit(): void {
    if (!this.interviewId) return;
    const payload = { ...this.newFeedback, interview_id: this.interviewId };
    this.api.submitFeedback(payload).subscribe({
      next: (fb) => {
        this.successMessage = 'Feedback submitted.';
        this.feedbackList.push(fb);
        this.newFeedback = {};
      },
      error: (err) => (this.errorMessage = err.error?.detail || 'Failed to submit feedback')
    });
  }
}
