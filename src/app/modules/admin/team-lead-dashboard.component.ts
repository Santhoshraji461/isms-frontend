import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import { Interview } from '../../core/models/isms.models';

@Component({
  selector: 'app-team-lead-dashboard',
  template: `
    <div class="page-wrapper">
      <app-page-header
        title="Team Lead Dashboard"
        subtitle="Support allocation, pending activities, and upcoming schedule">
        <a routerLink="/team-lead/reporting" class="btn-secondary">Reporting</a>
        <a routerLink="/admin/interviews" class="btn-primary">Manage Interviews</a>
      </app-page-header>

      <!-- 4 Essential Team Lead Metrics -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <app-kpi-card label="Today's Interviews" [value]="analytics.todays_interviews ?? 0" tone="primary"></app-kpi-card>
        <app-kpi-card label="Unassigned Interviews" [value]="analytics.unassigned_interviews ?? 0" tone="danger"></app-kpi-card>
        <app-kpi-card label="Pending Support Activities" [value]="pendingSupportCount" tone="warning"></app-kpi-card>
        <app-kpi-card label="Awaiting Results" [value]="analytics.awaiting_results ?? 0" tone="default"></app-kpi-card>
      </div>

      <app-alert *ngIf="errorMessage" type="error" [message]="errorMessage"></app-alert>
      <app-spinner *ngIf="loading" label="Loading team lead data..."></app-spinner>

      <div *ngIf="!loading" class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <!-- Upcoming & Actionable Interviews -->
        <div class="lg:col-span-2 table-container">
          <div class="px-4 py-3 border-b border-[#E4E4E7] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <h3 class="text-sm font-semibold text-[#27272A]">Upcoming &amp; Active Interviews</h3>
            <div class="flex items-center gap-2.5 w-full sm:w-auto">
              <select [(ngModel)]="supportMemberFilter" (change)="loadTeamInterviews()" class="form-input h-9 py-1.5 text-xs w-full sm:w-44">
                <option value="All">All Support</option>
                <option value="Unassigned">Unassigned Only</option>
                <option *ngFor="let name of supportMemberNames" [value]="name">{{ name }}</option>
              </select>
              <a routerLink="/admin/interviews" class="text-xs font-medium text-[#047857] hover:text-[#065F46] shrink-0 whitespace-nowrap">Open All</a>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-[#E4E4E7]">
              <thead class="table-header">
                <tr>
                  <th class="px-4 py-2.5 text-left">ID</th>
                  <th class="px-4 py-2.5 text-left">Candidate</th>
                  <th class="px-4 py-2.5 text-left">Company &amp; Round</th>
                  <th class="px-4 py-2.5 text-left">Date</th>
                  <th class="px-4 py-2.5 text-left">Support</th>
                  <th class="px-4 py-2.5 text-left">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E4E4E7]">
                <tr *ngFor="let item of recentInterviews" class="table-row">
                  <td class="table-cell align-middle whitespace-nowrap font-mono text-xs font-semibold text-[#047857]">{{ item.interview_id }}</td>
                  <td class="table-cell align-middle font-medium text-[#27272A] max-w-[160px]">
                    <div class="truncate" [title]="item.candidate_name || ('Candidate #' + item.candidate_id)">
                      {{ item.candidate_name || ('Candidate #' + item.candidate_id) }}
                    </div>
                  </td>
                  <td class="table-cell align-middle max-w-[160px]">
                    <div class="text-[#27272A] truncate" [title]="item.company_name || ('Company #' + item.company_id)">
                      {{ item.company_name || ('Company #' + item.company_id) }}
                    </div>
                    <div class="text-xs text-[#71717A]">{{ item.round }}</div>
                  </td>
                  <td class="table-cell align-middle whitespace-nowrap text-xs text-[#71717A]">{{ item.interview_date }}</td>
                  <td class="table-cell align-middle whitespace-nowrap text-xs">
                    <span *ngIf="item.active_assignment?.support_member_name; else tlUnassigned" class="font-medium text-[#27272A]">
                      {{ item.active_assignment?.support_member_name }}
                    </span>
                    <ng-template #tlUnassigned>
                      <span class="badge-danger">Unassigned</span>
                    </ng-template>
                  </td>
                  <td class="table-cell align-middle whitespace-nowrap">
                    <app-status-badge [status]="item.status"></app-status-badge>
                  </td>
                </tr>
                <tr *ngIf="recentInterviews.length === 0">
                  <td colspan="6">
                    <app-empty-state title="No matching interviews" description="Adjust the support filter or check all interviews."></app-empty-state>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Compact Support Workload Table -->
        <div class="table-container">
          <div class="px-4 py-3 border-b border-[#E4E4E7]">
            <h3 class="text-sm font-semibold text-[#27272A]">Support Workload</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-[#E4E4E7] text-xs">
              <thead class="table-header">
                <tr>
                  <th class="px-4 py-2.5 text-left">Member</th>
                  <th class="px-3 py-2.5 text-right">Assigned</th>
                  <th class="px-3 py-2.5 text-right">Done</th>
                  <th class="px-4 py-2.5 text-right">Pending</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E4E4E7]">
                <tr *ngFor="let p of supportWorkload" class="table-row">
                  <td class="px-4 py-2.5 font-medium text-[#27272A]">{{ p.support_member }}</td>
                  <td class="px-3 py-2.5 text-right text-[#27272A]">{{ p.total_assigned }}</td>
                  <td class="px-3 py-2.5 text-right text-[#15803D] font-medium">{{ p.completed_support }}</td>
                  <td class="px-4 py-2.5 text-right text-[#B45309] font-medium">{{ p.pending_support }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `
})
export class TeamLeadDashboardComponent implements OnInit {
  recentInterviews: Interview[] = [];
  supportMemberNames: string[] = ['Siva', 'Dhinakaran', 'Vishwa', 'Raji', 'Santhosh'];
  supportMemberFilter = 'All';
  analytics: any = {};
  loading = true;
  errorMessage = '';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getSupportMembers().subscribe({
      next: (names) => this.supportMemberNames = names,
      error: () => {}
    });
    this.api.getReportingSummary().subscribe({
      next: (res) => { this.analytics = res || {}; },
      error: (err) => { this.errorMessage = err?.error?.detail || 'Failed to load reporting metrics.'; }
    });
    this.loadTeamInterviews();
  }

  get supportWorkload(): any[] {
    return this.analytics?.support_performance || [];
  }

  get pendingSupportCount(): number {
    return this.supportWorkload.reduce((acc, p) => acc + (p.pending_support || 0), 0);
  }

  loadTeamInterviews(): void {
    this.api.getTeamInterviews(1, 20, undefined, undefined, this.supportMemberFilter).subscribe({
      next: (res) => {
        this.recentInterviews = (res.interviews || []).slice(0, 10);
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = err?.error?.detail || 'Failed to load team interviews.';
        this.loading = false;
      }
    });
  }
}
