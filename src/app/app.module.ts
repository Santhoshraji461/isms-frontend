
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { JwtInterceptor } from './core/interceptors/jwt.interceptor';

// Shared
import { SharedModule } from './shared/shared.module';

// Auth
import { LoginComponent } from './modules/auth/login.component';
import { RegisterComponent } from './modules/auth/register.component';
import { ForgotPasswordComponent } from './modules/auth/forgot-password.component';
import { ResetPasswordComponent } from './modules/auth/reset-password.component';

// Admin
import { AdminDashboardComponent } from './modules/admin/admin-dashboard.component';
import { AdminInterviewsComponent } from './modules/admin/admin-interviews.component';
import { AdminCompaniesComponent } from './modules/admin/admin-companies.component';
import { AdminCandidatesComponent } from './modules/admin/admin-candidates.component';
import { AdminAuditLogsComponent } from './modules/admin/admin-audit-logs.component';
import { TeamLeadDashboardComponent } from './modules/admin/team-lead-dashboard.component';
import { ReportingAdminComponent } from './modules/admin/reporting-admin.component';
import { ReportingTeamLeadComponent } from './modules/admin/reporting-team-lead.component';

// HR
import { HrDashboardComponent } from './modules/hr/hr-dashboard.component';

// Support
import { SupportDashboardComponent } from './modules/support/support-dashboard.component';

// Candidate
import { CandidateDashboardComponent } from './modules/candidate/candidate-dashboard.component';
import { CandidateScheduleComponent } from './modules/candidate/candidate-schedule.component';
import { CandidateJourneyComponent } from './modules/candidate/candidate-journey.component';

// Notifications
import { NotificationsListComponent } from './modules/notifications/notifications-list.component';

// Standalone Reporting Component
import { ReportingComponent } from './reporting/reporting.component';

@NgModule({
  declarations: [
    AppComponent,

    // Auth
    LoginComponent,
    RegisterComponent,
    ForgotPasswordComponent,
    ResetPasswordComponent,

    // Admin
    AdminDashboardComponent,
    AdminInterviewsComponent,
    AdminCompaniesComponent,
    AdminCandidatesComponent,
    AdminAuditLogsComponent,
    TeamLeadDashboardComponent,
    ReportingAdminComponent,
    ReportingTeamLeadComponent,

    // HR
    HrDashboardComponent,

    // Candidate
    CandidateDashboardComponent,
    CandidateScheduleComponent,
    CandidateJourneyComponent,

    // Notifications
    NotificationsListComponent
  ],

  imports: [
    BrowserModule,
    RouterModule,
    AppRoutingModule,
    HttpClientModule,
    FormsModule,
    ReactiveFormsModule,
    CommonModule,
    SharedModule,

    // Standalone components must be imported, not declared
    SupportDashboardComponent,
    ReportingComponent
  ],

  providers: [
    {
      provide: HTTP_INTERCEPTORS,
      useClass: JwtInterceptor,
      multi: true
    }
  ],

  bootstrap: [AppComponent]
})
export class AppModule {}
