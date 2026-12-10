import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-alert',
  template: `
    <div *ngIf="message" [ngClass]="containerClass" class="p-3 rounded-md border text-xs font-medium flex items-center gap-2">
      <span>{{ message }}</span>
    </div>
  `
})
export class AlertComponent {
  @Input() type: 'success' | 'error' | 'warning' | 'info' = 'info';
  @Input() message = '';

  get containerClass(): string {
    switch (this.type) {
      case 'success': return 'bg-[#ECFDF5] border-emerald-200 text-[#15803D]';
      case 'error':   return 'bg-red-50 border-red-200 text-[#DC2626]';
      case 'warning': return 'bg-amber-50 border-amber-200 text-[#B45309]';
      default:        return 'bg-[#F7F8F5] border-[#E4E4E7] text-[#27272A]';
    }
  }
}
