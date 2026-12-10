import { Component } from '@angular/core';

@Component({
  selector: 'app-card',
  template: `
    <div class="bg-white rounded-lg border border-[#E4E4E7] shadow-card p-5">
      <ng-content></ng-content>
    </div>
  `
})
export class CardComponent {}
