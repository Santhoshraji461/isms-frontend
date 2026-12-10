import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import { Candidate } from '../../core/models/isms.models';

@Component({
  selector: 'app-admin-candidates',
  template: `
    <div class="page-wrapper">
      <app-page-header
        title="Candidates"
        subtitle="Registered candidate profiles and skill records">
        <input type="text" [(ngModel)]="searchTerm" placeholder="Search name or email..."
          class="form-input py-1.5 text-xs w-56" />
      </app-page-header>

      <app-alert *ngIf="errorMessage" type="error" [message]="errorMessage"></app-alert>
      <app-spinner *ngIf="loading" label="Loading candidates..."></app-spinner>

      <div *ngIf="!loading" class="table-container">
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-[#E4E4E7]">
            <thead class="table-header">
              <tr>
                <th class="px-4 py-2.5 text-left">Code</th>
                <th class="px-4 py-2.5 text-left">Candidate</th>
                <th class="px-4 py-2.5 text-left">Contact</th>
                <th class="px-4 py-2.5 text-left">Primary Skill</th>
                <th class="px-4 py-2.5 text-left">Experience</th>
                <th class="px-4 py-2.5 text-left">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#E4E4E7]">
              <tr *ngFor="let item of filteredCandidates" class="table-row">
                <td class="table-cell font-mono text-xs font-semibold text-[#047857]">{{ item.candidate_id }}</td>
                <td class="table-cell font-medium text-[#27272A]">{{ item.full_name }}</td>
                <td class="table-cell text-xs">
                  <div class="text-[#27272A]">{{ item.email }}</div>
                  <div class="text-[#71717A]">{{ item.mobile_number }}</div>
                </td>
                <td class="table-cell text-[#27272A]">{{ item.primary_tech || item.primary_skill || 'N/A' }}</td>
                <td class="table-cell text-[#71717A]">{{ item.experience_years ? item.experience_years + ' yrs' : 'Fresher' }}</td>
                <td class="table-cell">
                  <app-status-badge [status]="item.status || 'Active'"></app-status-badge>
                </td>
              </tr>
              <tr *ngIf="filteredCandidates.length === 0">
                <td colspan="6">
                  <app-empty-state title="No candidates found" description="Registered candidates will appear here."></app-empty-state>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class AdminCandidatesComponent implements OnInit {
  candidates: any[] = [];
  searchTerm = '';
  loading = true;
  errorMessage = '';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getCandidates().subscribe({
      next: (res) => {
        this.candidates = res.candidates || [];
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = err?.error?.detail || 'Failed to load candidates.';
        this.loading = false;
      }
    });
  }

  get filteredCandidates(): any[] {
    const q = this.searchTerm.trim().toLowerCase();
    if (!q) return this.candidates;
    return this.candidates.filter(c =>
      (c.full_name || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.candidate_id || '').toLowerCase().includes(q)
    );
  }
}
