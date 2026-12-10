import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-kpi-card',
  template: `
    <div class="bg-white p-4 rounded-lg border border-[#E4E4E7] shadow-card flex flex-col justify-between">
      <div class="text-xs font-medium text-[#71717A]">{{ label }}</div>
      <div class="text-2xl font-semibold mt-1" [ngClass]="valueClass">{{ value }}</div>
      <div *ngIf="hint" class="text-[11px] text-[#71717A] mt-1">{{ hint }}</div>
    </div>
  `
})
export class KpiCardComponent {
  @Input() label = '';
  @Input() value: string | number = 0;
  @Input() hint = '';
  @Input() tone: 'default' | 'primary' | 'success' | 'warning' | 'danger' = 'default';

  get valueClass(): string {
    switch (this.tone) {
      case 'primary': return 'text-[#047857]';
      case 'success': return 'text-[#15803D]';
      case 'warning': return 'text-[#B45309]';
      case 'danger':  return 'text-[#DC2626]';
      default:        return 'text-[#27272A]';
    }
  }
}
