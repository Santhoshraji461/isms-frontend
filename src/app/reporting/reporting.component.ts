import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/services/api.service';
import { SharedModule } from '../shared/shared.module';

@Component({
  selector: 'app-reporting',
  standalone: true,
  imports: [CommonModule, FormsModule, SharedModule],
  templateUrl: './reporting.component.html',
})
export class ReportingComponent implements OnInit {
  @Input() role: 'ADMIN' | 'TEAM_LEAD' = 'ADMIN';

  summary: any = null;
  trends: { date: string; count: number }[] = [];
  candidates: any[] = [];
  companies: any[] = [];

  datePreset: 'all' | 'today' | 'week' | 'month' | 'custom' = 'all';
  filters = {
    start_date: '',
    end_date: '',
    candidate_id: '',
    company_id: '',
    support_member: '',
    round: '',
    result_status: '',
  };

  supportMembers = ['Siva', 'Dhinakaran', 'Vishwa', 'Raji', 'Santhosh'];
  rounds = ['L1', 'L2', 'L3', 'Technical', 'Managerial', 'HR', 'Final'];
  resultStatuses = ['Selected', 'Cleared', 'Rejected', 'On Hold', 'Awaiting', 'Pending Verification'];

  loading = false;
  exporting = false;
  error = '';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.loadFilterOptions();
    this.applyFilters();
  }

  loadFilterOptions(): void {
    this.api.getCandidates().subscribe({
      next: (res: any) => {
        this.candidates = Array.isArray(res) ? res : (res?.candidates || []);
      },
    });
    this.api.getCompanies().subscribe({
      next: (res: any) => {
        this.companies = Array.isArray(res) ? res : (res?.companies || []);
      },
    });
  }

  onPresetChange(preset: 'all' | 'today' | 'week' | 'month' | 'custom'): void {
    this.datePreset = preset;
    const today = new Date();
    const fmt = (d: Date) => d.toISOString().slice(0, 10);

    if (preset === 'all') {
      this.filters.start_date = '';
      this.filters.end_date = '';
    } else if (preset === 'today') {
      const t = fmt(today);
      this.filters.start_date = t;
      this.filters.end_date = t;
    } else if (preset === 'week') {
      const start = new Date(today);
      start.setDate(today.getDate() - today.getDay());
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      this.filters.start_date = fmt(start);
      this.filters.end_date = fmt(end);
    } else if (preset === 'month') {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      this.filters.start_date = fmt(start);
      this.filters.end_date = fmt(end);
    }

    if (preset !== 'custom') {
      this.applyFilters();
    }
  }

  resetFilters(): void {
    this.datePreset = 'all';
    this.filters = {
      start_date: '',
      end_date: '',
      candidate_id: '',
      company_id: '',
      support_member: '',
      round: '',
      result_status: '',
    };
    this.applyFilters();
  }

  applyFilters(): void {
    this.loading = true;
    this.error = '';

    const activeFilters: Record<string, any> = {};
    for (const [k, v] of Object.entries(this.filters)) {
      if (v !== '' && v !== null && v !== undefined) {
        activeFilters[k] = v;
      }
    }

    this.api.getReportingSummary(activeFilters).subscribe({
      next: (res) => {
        this.summary = res;
        this.loading = false;
      },
      error: (err) => {
        this.error = err?.error?.detail || 'Failed to load reporting summary.';
        this.loading = false;
      },
    });

    const today = new Date();
    const defaultEnd = today.toISOString().slice(0, 10);
    const past = new Date(today);
    past.setDate(today.getDate() - 30);
    const defaultStart = past.toISOString().slice(0, 10);

    const trendStart = this.filters.start_date || defaultStart;
    const trendEnd = this.filters.end_date || defaultEnd;

    this.api.getTrends(trendStart, trendEnd, activeFilters).subscribe({
      next: (res) => {
        this.trends = Array.isArray(res) ? res : [];
      },
      error: () => {
        this.trends = [];
      },
    });
  }

  exportCsv(): void {
    this.exporting = true;
    const activeFilters: Record<string, any> = {};
    for (const [k, v] of Object.entries(this.filters)) {
      if (v !== '' && v !== null && v !== undefined) {
        activeFilters[k] = v;
      }
    }

    this.api.exportReportingCsv(activeFilters).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `isms_report_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
        this.exporting = false;
      },
      error: () => {
        this.error = 'Failed to export CSV report.';
        this.exporting = false;
      },
    });
  }

  getMaxTrendCount(): number {
    if (!this.trends.length) return 1;
    return Math.max(...this.trends.map((t) => t.count), 1);
  }

  getMaxResultCount(): number {
    const dist = this.summary?.result_distribution || [];
    if (!dist.length) return 1;
    return Math.max(...dist.map((d: any) => d.count), 1);
  }

  getMaxWorkloadCount(): number {
    const perf = this.summary?.support_performance || [];
    if (!perf.length) return 1;
    return Math.max(...perf.map((p: any) => p.total_assigned), 1);
  }

  getBarPercent(value: number, max: number): number {
    if (!max || max <= 0) return 0;
    return Math.round((value / max) * 100);
  }
}
