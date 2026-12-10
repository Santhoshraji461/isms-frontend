import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  template: `
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#E4E4E7]">
      <div>
        <h2 class="text-lg font-semibold text-[#27272A] tracking-tight">{{ title }}</h2>
        <p *ngIf="subtitle" class="text-xs text-[#71717A] mt-0.5">{{ subtitle }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <ng-content></ng-content>
      </div>
    </div>
  `
})
export class PageHeaderComponent {
  @Input() title = '';
  @Input() subtitle = '';
}
