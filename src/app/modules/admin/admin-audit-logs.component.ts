import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import { AuditLogItem } from '../../core/models/isms.models';

@Component({
  selector: 'app-admin-audit-logs',
  template: `
    <div class="page-wrapper">
      <app-page-header
        title="Audit Logs"
        subtitle="System activity and user action trail">
      </app-page-header>

      <app-alert *ngIf="errorMessage" type="error" [message]="errorMessage"></app-alert>
      <app-spinner *ngIf="loading" label="Loading audit logs..."></app-spinner>

      <div *ngIf="!loading" class="table-container">
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-[#E4E4E7]">
            <thead class="table-header">
              <tr>
                <th class="px-4 py-2.5 text-left">Timestamp</th>
                <th class="px-4 py-2.5 text-left">User</th>
                <th class="px-4 py-2.5 text-left">Role</th>
                <th class="px-4 py-2.5 text-left">Action</th>
                <th class="px-4 py-2.5 text-left">Module</th>
                <th class="px-4 py-2.5 text-left">Record</th>
                <th class="px-4 py-2.5 text-left">Details</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#E4E4E7]">
              <tr *ngFor="let log of auditLogs" class="table-row">
                <td class="table-cell text-xs text-[#71717A] whitespace-nowrap">{{ log.created_at | date:'short' }}</td>
                <td class="table-cell text-xs text-[#27272A]">{{ log.user_id ?? 'System' }}</td>
                <td class="table-cell text-xs text-[#71717A]">{{ log.user_role || '-' }}</td>
                <td class="table-cell text-xs font-medium text-[#047857]">{{ log.action }}</td>
                <td class="table-cell text-xs text-[#27272A]">{{ log.module }}</td>
                <td class="table-cell text-xs font-mono text-[#71717A]">{{ log.record_id || '-' }}</td>
                <td class="table-cell text-xs text-[#71717A] max-w-xs truncate">
                  <ng-container *ngIf="log.previous_value || log.new_value; else noDetails">
                    <span *ngIf="log.previous_value">Prev: {{ log.previous_value }} </span>
                    <span *ngIf="log.new_value">New: {{ log.new_value }}</span>
                  </ng-container>
                  <ng-template #noDetails>-</ng-template>
                </td>
              </tr>
              <tr *ngIf="auditLogs.length === 0">
                <td colspan="7">
                  <app-empty-state title="No audit logs available"></app-empty-state>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class AdminAuditLogsComponent implements OnInit {
  auditLogs: AuditLogItem[] = [];
  loading = true;
  errorMessage = '';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getAuditLogs().subscribe({
      next: (res) => {
        this.auditLogs = res.logs || [];
        this.loading = false;
      },
      error: (err) => {
        this.auditLogs = [];
        this.errorMessage = err?.error?.detail || 'Failed to load audit logs.';
        this.loading = false;
      }
    });
  }
}
