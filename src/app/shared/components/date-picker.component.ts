import { Component, Input, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-date-picker',
  template: `
    <input type="date"
           [(ngModel)]="ngModel"
           (ngModelChange)="onChange($event)"
           class="form-input" />
  `
})
export class DatePickerComponent {
  /** Two-way bound value (date string in YYYY-MM-DD format). */
  @Input() ngModel: string | null = null;
  @Output() ngModelChange = new EventEmitter<string>();

  /** Emit when the date changes. */
  @Output() dateChange = new EventEmitter<string>();

  /** Internal handler to keep ngModel sync and emit events. */
  onChange(value: string): void {
    this.ngModel = value;
    this.ngModelChange.emit(value);
    this.dateChange.emit(value);
  }
}
