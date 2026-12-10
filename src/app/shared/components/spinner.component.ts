import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-spinner',
  template: `
    <div class="flex items-center justify-center gap-2 py-6 text-xs text-[#71717A]">
      <svg class="animate-spin w-4 h-4 text-[#047857]" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
      </svg>
      <span>{{ label }}</span>
    </div>
  `
})
export class SpinnerComponent {
  @Input() label = 'Loading...';
}
