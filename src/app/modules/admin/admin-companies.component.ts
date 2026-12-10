import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import { Company } from '../../core/models/isms.models';

@Component({
  selector: 'app-admin-companies',
  template: `
    <div class="page-wrapper">
      <app-page-header
        title="Companies"
        subtitle="Registered hiring organizations">
      </app-page-header>

      <app-alert *ngIf="errorMessage" type="error" [message]="errorMessage"></app-alert>
      <app-spinner *ngIf="loading" label="Loading companies..."></app-spinner>

      <div *ngIf="!loading" class="table-container">
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-[#E4E4E7]">
            <thead class="table-header">
              <tr>
                <th class="px-4 py-2.5 text-left">ID</th>
                <th class="px-4 py-2.5 text-left">Company Name</th>
                <th class="px-4 py-2.5 text-left">Industry</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#E4E4E7]">
              <tr *ngFor="let item of companies" class="table-row">
                <td class="table-cell font-mono text-xs font-semibold text-[#047857]">#{{ item.id }}</td>
                <td class="table-cell font-medium text-[#27272A]">{{ item.name }}</td>
                <td class="table-cell text-[#71717A]">{{ item.industry || 'Technology' }}</td>
              </tr>
              <tr *ngIf="companies.length === 0">
                <td colspan="3">
                  <app-empty-state title="No companies registered" description="Companies added through interviews will appear here."></app-empty-state>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class AdminCompaniesComponent implements OnInit {
  companies: Company[] = [];
  loading = true;
  errorMessage = '';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getCompanies().subscribe({
      next: (res) => {
        this.companies = res.companies || [];
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = err?.error?.detail || 'Failed to load companies.';
        this.loading = false;
      }
    });
  }
}
