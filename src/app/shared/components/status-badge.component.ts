import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  template: `
    <span [ngClass]="badgeClass">{{ displayLabel }}</span>
  `
})
export class StatusBadgeComponent {
  @Input() status = '';

  get displayLabel(): string {
    const raw = (this.status || '').trim();
    const s = raw.toLowerCase();
    if (s === 'interview_reminder_24h') return '24h Reminder';
    if (s === 'interview_reminder_1h') return '1h Reminder';
    return raw || 'N/A';
  }

  get badgeClass(): string {
    const s = (this.status || '').toLowerCase();
    if (['verified', 'completed', 'selected', 'cleared', 'approved'].includes(s)) {
      return 'badge-success';
    }
    if (['pending', 'pending verification', 'rescheduled', 'correction_required', 'correction required', 'in progress', 'on hold', 'submitted', 'scheduled', 'interview_reminder_1h'].includes(s)) {
      return 'badge-warning';
    }
    if (['rejected', 'cancelled', 'issue', 'no-show', 'failed'].includes(s)) {
      return 'badge-danger';
    }
    if (['assigned', 'interview_reminder_24h'].includes(s)) {
      return 'badge-info';
    }
    return 'badge-neutral';
  }
}
