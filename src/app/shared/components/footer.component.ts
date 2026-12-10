import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  template: `
    <footer class="border-t border-[#E4E4E7] bg-white px-4 sm:px-6 py-3 mt-auto">
      <div class="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-[#71717A]">
        <span class="font-medium text-[#27272A]">Debugiz Technologies &middot; ISMS</span>
        <span>&copy; 2026 Interview Support Management System</span>
      </div>
    </footer>
  `
})
export class FooterComponent {}
