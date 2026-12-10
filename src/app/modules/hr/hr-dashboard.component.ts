import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import { Candidate } from '../../core/models/isms.models';

@Component({
  selector: 'app-hr-dashboard',
  template: `
    <div class="page-wrapper">
      <app-page-header
        title="HR Dashboard"
        subtitle="Candidate directory and coordination status">
        <input type="text" [(ngModel)]="searchTerm" (input)="filterCandidates()" placeholder="Search candidates..."
          class="form-input py-1.5 text-xs w-56" />
      </app-page-header>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <app-kpi-card label="Total Candidates" [value]="stats.totalCandidates" tone="primary"></app-kpi-card>
        <app-kpi-card label="Unread Notifications" [value]="unreadCount" tone="warning"></app-kpi-card>
        <app-kpi-card label="Directory Results" [value]="filteredCandidates.length"></app-kpi-card>
      </div>

      <app-alert *ngIf="errorMessage" type="error" [message]="errorMessage"></app-alert>
      <app-spinner *ngIf="loading" label="Loading candidates..."></app-spinner>

      <div *ngIf="!loading" class="table-container">
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-[#E4E4E7]">
            <thead class="table-header">
              <tr>
                <th class="px-4 py-2.5 text-left">Code</th>
                <th class="px-4 py-2.5 text-left">Name</th>
                <th class="px-4 py-2.5 text-left">Email</th>
                <th class="px-4 py-2.5 text-left">Skill</th>
                <th class="px-4 py-2.5 text-left">Experience</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#E4E4E7]">
              <tr *ngFor="let c of filteredCandidates" class="table-row">
                <td class="table-cell font-mono text-xs font-semibold text-[#047857]">{{ c.candidate_id }}</td>
                <td class="table-cell font-medium text-[#27272A]">{{ c.full_name }}</td>
                <td class="table-cell text-xs text-[#71717A]">{{ c.email }}</td>
                <td class="table-cell text-[#27272A]">{{ c.primary_skill || 'N/A' }}</td>
                <td class="table-cell text-[#71717A]">{{ c.experience_years ? c.experience_years + ' yrs' : 'Fresher' }}</td>
              </tr>
              <tr *ngIf="filteredCandidates.length === 0">
                <td colspan="5">
                  <app-empty-state [title]="searchTerm ? 'No matching candidates' : 'No candidates available'"></app-empty-state>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class HrDashboardComponent implements OnInit {
  candidates: Candidate[] = [];
  filteredCandidates: Candidate[] = [];
  searchTerm = '';
  unreadCount = 0;
  loading = true;
  errorMessage = '';
  stats = { totalCandidates: 0 };

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.loadCandidates();
    this.loadUnreadCount();
  }

  loadCandidates(): void {
    this.api.getCandidates(1, 100).subscribe({
      next: (res) => {
        this.candidates = res.candidates || [];
        this.filteredCandidates = this.candidates;
        this.stats.totalCandidates = res.total || this.candidates.length;
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = err?.error?.detail || 'Failed to load candidates.';
        this.loading = false;
      }
    });
  }

  loadUnreadCount(): void {
    this.api.getUnreadNotificationCount().subscribe({
      next: (res) => this.unreadCount = res.unread_count,
      error: () => {}
    });
  }

  filterCandidates(): void {
    const term = this.searchTerm.toLowerCase();
    this.filteredCandidates = this.candidates.filter(c =>
      c.full_name?.toLowerCase().includes(term) ||
      c.email?.toLowerCase().includes(term) ||
      c.candidate_id?.toLowerCase().includes(term)
    );
  }
}
