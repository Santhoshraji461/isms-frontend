import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  template: `
    <div class="py-10 px-4 text-center">
      <p class="text-sm font-medium text-[#27272A]">{{ title }}</p>
      <p *ngIf="description" class="text-xs text-[#71717A] mt-1">{{ description }}</p>
      <div class="mt-3">
        <ng-content></ng-content>
      </div>
    </div>
  `
})
export class EmptyStateComponent {
  @Input() title = 'No records found';
  @Input() description = '';
}
