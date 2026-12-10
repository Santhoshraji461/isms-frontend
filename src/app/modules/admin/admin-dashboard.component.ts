import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import { Interview } from '../../core/models/isms.models';

@Component({
  selector: 'app-admin-dashboard',
  template: `
    <div class="page-wrapper">
      <app-page-header
        title="Admin Dashboard"
        subtitle="Immediate operational priorities and upcoming schedule">
        <a routerLink="/admin/reporting" class="btn-secondary">Reporting</a>
        <a routerLink="/admin/interviews" class="btn-primary">Manage Interviews</a>
      </app-page-header>

      <!-- 4 Primary Operational KPIs -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <app-kpi-card label="Total Interviews" [value]="analytics.total_interviews ?? 0" tone="default"></app-kpi-card>
        <app-kpi-card label="Today's Interviews" [value]="analytics.todays_interviews ?? 0" tone="primary"></app-kpi-card>
        <app-kpi-card label="Pending Verification" [value]="analytics.pending_verification ?? 0" tone="warning"></app-kpi-card>
        <app-kpi-card label="Awaiting Results" [value]="analytics.awaiting_results ?? 0" tone="default"></app-kpi-card>
      </div>

      <app-alert *ngIf="errorMessage" type="error" [message]="errorMessage"></app-alert>
      <app-spinner *ngIf="loading" label="Loading dashboard data..."></app-spinner>

      <div *ngIf="!loading" class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <!-- Upcoming Interviews -->
        <div class="lg:col-span-2 table-container">
          <div class="px-4 py-3 border-b border-[#E4E4E7] flex items-center justify-between">
            <h3 class="text-sm font-semibold text-[#27272A]">Upcoming Interviews</h3>
            <a routerLink="/admin/interviews" class="text-xs font-medium text-[#047857] hover:text-[#065F46]">View all</a>
          </div>
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-[#E4E4E7]">
              <thead class="table-header">
                <tr>
                  <th class="px-4 py-2.5 text-left">ID</th>
                  <th class="px-4 py-2.5 text-left">Candidate</th>
                  <th class="px-4 py-2.5 text-left">Company &amp; Round</th>
                  <th class="px-4 py-2.5 text-left">Scheduled</th>
                  <th class="px-4 py-2.5 text-left">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E4E4E7]">
                <tr *ngFor="let item of upcomingInterviews" class="table-row">
                  <td class="table-cell font-mono text-xs font-semibold text-[#047857]">{{ item.interview_id }}</td>
                  <td class="table-cell font-medium text-[#27272A]">{{ item.candidate_name || ('Candidate #' + item.candidate_id) }}</td>
                  <td class="table-cell">
                    <div class="text-[#27272A]">{{ item.company_name || ('Company #' + item.company_id) }}</div>
                    <div class="text-xs text-[#71717A]">{{ item.round }} &middot; {{ item.job_role }}</div>
                  </td>
                  <td class="table-cell text-xs text-[#71717A]">
                    <div class="font-medium text-[#27272A]">{{ item.interview_date }}</div>
                    <div>{{ item.interview_time }}</div>
                  </td>
                  <td class="table-cell">
                    <app-status-badge [status]="item.status"></app-status-badge>
                  </td>
                </tr>
                <tr *ngIf="upcomingInterviews.length === 0">
                  <td colspan="5">
                    <app-empty-state title="No upcoming interviews" description="Scheduled interviews will appear here."></app-empty-state>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Requires Attention -->
        <div class="bg-white rounded-lg border border-[#E4E4E7] shadow-card flex flex-col">
          <div class="px-4 py-3 border-b border-[#E4E4E7] flex items-center justify-between">
            <h3 class="text-sm font-semibold text-[#27272A]">Requires Attention</h3>
            <span class="badge-warning">{{ attentionItems.length }}</span>
          </div>
          <div class="divide-y divide-[#E4E4E7] flex-1">
            <div *ngFor="let item of attentionItems" class="p-3.5 flex items-start justify-between gap-3">
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="font-mono text-xs font-semibold text-[#047857]">{{ item.interview_id }}</span>
                  <span *ngIf="!item.active_assignment?.support_member_name" class="badge-danger">Unassigned</span>
                  <span *ngIf="item.status === 'Pending Verification' || item.status === 'Submitted'" class="badge-warning">Needs Verification</span>
                </div>
                <div class="text-xs font-medium text-[#27272A] mt-1 truncate">
                  {{ item.candidate_name || ('Candidate #' + item.candidate_id) }} &middot; {{ item.company_name }}
                </div>
                <div class="text-[11px] text-[#71717A]">{{ item.interview_date }} &middot; {{ item.round }}</div>
              </div>
              <a routerLink="/admin/interviews" class="text-xs font-medium text-[#047857] hover:text-[#065F46] shrink-0">
                Review
              </a>
            </div>
            <app-empty-state *ngIf="attentionItems.length === 0"
              title="All clear"
              description="No unassigned or pending verification items.">
            </app-empty-state>
          </div>
        </div>
      </div>
    </div>
  `
})
export class AdminDashboardComponent implements OnInit {
  analytics: any = {};
  upcomingInterviews: Interview[] = [];
  attentionItems: Interview[] = [];
  loading = true;
  errorMessage = '';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getReportingSummary().subscribe({
      next: (res) => { this.analytics = res || {}; },
      error: (err) => { this.errorMessage = err?.error?.detail || 'Failed to load dashboard summary.'; }
    });

    this.api.getInterviews().subscribe({
      next: (res) => {
        const list: Interview[] = res.interviews || [];
        const today = new Date().toISOString().slice(0, 10);
        this.upcomingInterviews = list
          .filter(i => i.status !== 'Cancelled' && i.status !== 'Completed' && i.interview_date >= today)
          .slice(0, 8);
        this.attentionItems = list
          .filter(i =>
            i.status !== 'Cancelled' && (
              !i.active_assignment?.support_member_name ||
              i.status === 'Pending Verification' ||
              i.status === 'Submitted'
            )
          )
          .slice(0, 6);
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = err?.error?.detail || 'Failed to load interviews.';
        this.loading = false;
      }
    });
  }
}
