import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { AuthGuard } from './core/guards/auth.guard';
import { RoleGuard } from './core/guards/role.guard';
import { LoginComponent } from './modules/auth/login.component';
import { RegisterComponent } from './modules/auth/register.component';
import { ForgotPasswordComponent } from './modules/auth/forgot-password.component';
import { ResetPasswordComponent } from './modules/auth/reset-password.component';

// Admin components
import { AdminDashboardComponent } from './modules/admin/admin-dashboard.component';
import { AdminInterviewsComponent } from './modules/admin/admin-interviews.component';
import { AdminCompaniesComponent } from './modules/admin/admin-companies.component';
import { AdminCandidatesComponent } from './modules/admin/admin-candidates.component';
import { AdminAuditLogsComponent } from './modules/admin/admin-audit-logs.component';
import { TeamLeadDashboardComponent } from './modules/admin/team-lead-dashboard.component';
import { ReportingAdminComponent } from './modules/admin/reporting-admin.component';
import { ReportingTeamLeadComponent } from './modules/admin/reporting-team-lead.component';

// HR components
import { HrDashboardComponent } from './modules/hr/hr-dashboard.component';

// Support
import { SupportDashboardComponent } from './modules/support/support-dashboard.component';

// Candidate
import { CandidateDashboardComponent } from './modules/candidate/candidate-dashboard.component';
import { CandidateScheduleComponent } from './modules/candidate/candidate-schedule.component';
import { CandidateJourneyComponent } from './modules/candidate/candidate-journey.component';

// Shared
import { NotificationsListComponent } from './modules/notifications/notifications-list.component';

const routes: Routes = [
  // ─────────────────────────────────────────────────────────────────────────
  // Public routes (no guard)
  // ─────────────────────────────────────────────────────────────────────────
  { path: 'login',    component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password/:token', component: ResetPasswordComponent },

  // ─────────────────────────────────────────────────────────────────────────
  // ADMIN-ONLY routes
  // ─────────────────────────────────────────────────────────────────────────
  {
    path: 'admin',
    component: AdminDashboardComponent,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN'] }
  },
  {
    path: 'admin/interviews',
    component: AdminInterviewsComponent,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN', 'TEAM_LEAD'] }   // Team Lead can access interview list for verification
  },
  {
    path: 'admin/companies',
    component: AdminCompaniesComponent,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN', 'TEAM_LEAD'] }
  },
  {
    path: 'admin/candidates',
    component: AdminCandidatesComponent,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN', 'TEAM_LEAD', 'HR'] }  // HR can view candidate list
  },
  {
    path: 'admin/audit-logs',
    component: AdminAuditLogsComponent,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN', 'TEAM_LEAD'] }   // Team Lead can read audit logs
  },
  {
    path: 'admin/reporting',
    component: ReportingAdminComponent,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN'] }
  },

  // ─────────────────────────────────────────────────────────────────────────
  // TEAM LEAD — dedicated dashboard (not shared with Admin)
  // ─────────────────────────────────────────────────────────────────────────
  {
    path: 'team-lead',
    component: TeamLeadDashboardComponent,
    canActivate: [RoleGuard],
    data: { roles: ['TEAM_LEAD'] }   // Team Lead ONLY
  },
  {
    path: 'team-lead/reporting',
    component: ReportingTeamLeadComponent,
    canActivate: [RoleGuard],
    data: { roles: ['TEAM_LEAD'] }
  },

  // ─────────────────────────────────────────────────────────────────────────
  // HR — dedicated dashboard and pages
  // ─────────────────────────────────────────────────────────────────────────
  {
    path: 'hr',
    component: HrDashboardComponent,
    canActivate: [RoleGuard],
    data: { roles: ['HR'] }
  },
  {
    path: 'hr/candidates',
    component: AdminCandidatesComponent,  // Reuse admin candidates view (read-only)
    canActivate: [RoleGuard],
    data: { roles: ['HR'] }
  },

  // ─────────────────────────────────────────────────────────────────────────
  // SUPPORT MEMBER — strictly SUPPORT_MEMBER / SUPPORT only
  // ─────────────────────────────────────────────────────────────────────────
  {
    path: 'support',
    component: SupportDashboardComponent,
    canActivate: [RoleGuard],
    data: { roles: ['SUPPORT_MEMBER', 'SUPPORT'] }   // ADMIN and TEAM_LEAD must NOT enter
  },

  // ─────────────────────────────────────────────────────────────────────────
  // CANDIDATE — strictly CANDIDATE only
  // ─────────────────────────────────────────────────────────────────────────
  {
    path: 'candidate',
    component: CandidateDashboardComponent,
    canActivate: [RoleGuard],
    data: { roles: ['CANDIDATE'] }
  },
  {
    path: 'candidate/interviews',
    component: CandidateDashboardComponent,
    canActivate: [RoleGuard],
    data: { roles: ['CANDIDATE'] }
  },
  {
    path: 'candidate/schedule',
    component: CandidateScheduleComponent,
    canActivate: [RoleGuard],
    data: { roles: ['CANDIDATE'] }
  },
  {
    path: 'candidate/journey',
    component: CandidateJourneyComponent,
    canActivate: [RoleGuard],
    data: { roles: ['CANDIDATE'] }
  },

  // ─────────────────────────────────────────────────────────────────────────
  // SHARED — notifications accessible to all authenticated users
  // ─────────────────────────────────────────────────────────────────────────
  {
    path: 'notifications',
    component: NotificationsListComponent,
    canActivate: [AuthGuard]
  },

  // ─────────────────────────────────────────────────────────────────────────
  // Fallback
  // ─────────────────────────────────────────────────────────────────────────
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
