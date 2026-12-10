import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { AlertComponent } from './components/alert.component';
import { CardComponent } from './components/card.component';
import { DatePickerComponent } from './components/date-picker.component';
import { SpinnerComponent } from './components/spinner.component';
import { NavbarComponent } from './components/navbar.component';
import { FooterComponent } from './components/footer.component';
import { AttachmentUploadComponent } from './components/attachment-upload.component';
import { TimePicker12hComponent } from './components/time-picker-12h.component';
import { PageHeaderComponent } from './components/page-header.component';
import { KpiCardComponent } from './components/kpi-card.component';
import { StatusBadgeComponent } from './components/status-badge.component';
import { EmptyStateComponent } from './components/empty-state.component';

@NgModule({
  declarations: [
    AlertComponent,
    CardComponent,
    DatePickerComponent,
    SpinnerComponent,
    NavbarComponent,
    FooterComponent,
    AttachmentUploadComponent,
    TimePicker12hComponent,
    PageHeaderComponent,
    KpiCardComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
  ],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule
  ],
  exports: [
    AlertComponent,
    CardComponent,
    DatePickerComponent,
    SpinnerComponent,
    NavbarComponent,
    FooterComponent,
    AttachmentUploadComponent,
    TimePicker12hComponent,
    PageHeaderComponent,
    KpiCardComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    CommonModule,
    FormsModule,
    RouterModule
  ]
})
export class SharedModule {}
