import { Component, forwardRef, Input, OnInit } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * 12‑hour time picker component.
 * Emits a string in the format "hh:mm AM/PM".
 */
@Component({
  selector: 'app-time-picker-12h',
  templateUrl: './time-picker-12h.component.html',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TimePicker12hComponent),
      multi: true,
    },
  ],
})
export class TimePicker12hComponent implements ControlValueAccessor, OnInit {
  @Input() placeholder = 'hh:mm AM/PM';

  hourOptions: number[] = [];
  minuteOptions: string[] = [];
  periodOptions = ['AM', 'PM'];

  selectedHour: number = 1;
  selectedMinute: string = '00';
  selectedPeriod: string = 'AM';

  private onChange: any = () => {};
  private onTouched: any = () => {};

  ngOnInit(): void {
    this.hourOptions = Array.from({ length: 12 }, (_, i) => i + 1);
    this.minuteOptions = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'));
  }

  writeValue(value: string): void {
    if (value) {
      const match = value.match(/(\d{1,2}):(\d{2})\s?(AM|PM)/i);
      if (match) {
        this.selectedHour = parseInt(match[1], 10);
        this.selectedMinute = match[2];
        this.selectedPeriod = match[3].toUpperCase();
      }
    }
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState?(isDisabled: boolean): void {
    // No special handling – inputs will respect the disabled attribute from form control
  }

  emitChange(): void {
    const formatted = `${this.selectedHour}:${this.selectedMinute} ${this.selectedPeriod}`;
    this.onChange(formatted);
  }
}
