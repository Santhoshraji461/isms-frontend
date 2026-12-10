import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { NotificationStateService } from '../../core/services/notification-state.service';
import { User } from '../../core/models/isms.models';

@Component({
  selector: 'app-navbar',
  template: `
    <div class="min-h-screen flex bg-[#F7F8F5] text-[#27272A] font-sans antialiased">

      <!-- Mobile Drawer Backdrop -->
      <div *ngIf="user && mobileDrawerOpen"
        (click)="mobileDrawerOpen = false"
        class="fixed inset-0 bg-zinc-900/50 z-40 lg:hidden">
      </div>

      <!-- Charcoal Sidebar (authenticated only) -->
      <aside *ngIf="user"
        [ngClass]="[
          sidebarCollapsed ? 'lg:w-16' : 'lg:w-60',
          mobileDrawerOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        ]"
        class="fixed lg:sticky top-0 left-0 z-50 h-screen w-60 bg-[#18181B] text-[#D4D4D8] flex flex-col border-r border-zinc-800 transition-all duration-200 shrink-0">

        <!-- Brand + Collapse Toggle -->
        <div class="h-14 px-3.5 flex items-center justify-between border-b border-zinc-800 shrink-0">
          <button type="button" (click)="navigateHome()"
            class="flex items-center gap-2.5 text-left focus:outline-none">
            <div class="w-7 h-7 rounded-md bg-[#047857] text-white font-bold text-xs flex items-center justify-center shrink-0">
              IS
            </div>
            <span *ngIf="!sidebarCollapsed" class="text-sm font-semibold text-white tracking-tight truncate">
              ISMS Portal
            </span>
          </button>
          <button type="button" (click)="sidebarCollapsed = !sidebarCollapsed"
            class="hidden lg:inline-flex p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800"
            [title]="sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path *ngIf="!sidebarCollapsed" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M11 19l-7-7 7-7m8 14l-7-7 7-7"/>
              <path *ngIf="sidebarCollapsed" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M13 5l7 7-7 7M5 5l7 7-7 7"/>
            </svg>
          </button>
          <button type="button" (click)="mobileDrawerOpen = false"
            class="lg:hidden p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <!-- Role-Specific Navigation -->
        <nav class="flex-1 overflow-y-auto px-2.5 py-3 space-y-1 text-sm">

          <!-- CANDIDATE -->
          <ng-container *ngIf="isRole('CANDIDATE')">
            <a routerLink="/candidate" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium" [routerLinkActiveOptions]="{exact: true}"
              class="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
              </svg>
              <span *ngIf="!sidebarCollapsed" class="truncate">Dashboard</span>
            </a>
            <a routerLink="/candidate/schedule" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium"
              class="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
              <span *ngIf="!sidebarCollapsed" class="truncate">Schedule Interview</span>
            </a>
            <a routerLink="/candidate/journey" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium"
              class="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
              </svg>
              <span *ngIf="!sidebarCollapsed" class="truncate">My Journey</span>
            </a>
          </ng-container>

          <!-- SUPPORT MEMBER -->
          <ng-container *ngIf="isRole('SUPPORT_MEMBER') || isRole('SUPPORT')">
            <a routerLink="/support" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium" [routerLinkActiveOptions]="{exact: true}"
              class="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2m-6 9l2 2 4-4"/>
              </svg>
              <span *ngIf="!sidebarCollapsed" class="truncate">Assigned Interviews</span>
            </a>
          </ng-container>

          <!-- ADMIN -->
          <ng-container *ngIf="isRole('ADMIN')">
            <a routerLink="/admin" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium" [routerLinkActiveOptions]="{exact: true}"
              class="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
              </svg>
              <span *ngIf="!sidebarCollapsed" class="truncate">Dashboard</span>
            </a>
            <a routerLink="/admin/interviews" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium"
              class="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
              <span *ngIf="!sidebarCollapsed" class="truncate">Interviews</span>
            </a>
            <a routerLink="/admin/candidates" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium"
              class="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/>
              </svg>
              <span *ngIf="!sidebarCollapsed" class="truncate">Candidates</span>
            </a>
            <a routerLink="/admin/companies" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium"
              class="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
              </svg>
              <span *ngIf="!sidebarCollapsed" class="truncate">Companies</span>
            </a>
            <a routerLink="/admin/reporting" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium"
              class="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
              </svg>
              <span *ngIf="!sidebarCollapsed" class="truncate">Reporting</span>
            </a>
            <a routerLink="/admin/audit-logs" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium"
              class="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
              </svg>
              <span *ngIf="!sidebarCollapsed" class="truncate">Audit Logs</span>
            </a>
          </ng-container>

          <!-- TEAM LEAD -->
          <ng-container *ngIf="isRole('TEAM_LEAD')">
            <a routerLink="/team-lead" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium" [routerLinkActiveOptions]="{exact: true}"
              class="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
              </svg>
              <span *ngIf="!sidebarCollapsed" class="truncate">Dashboard</span>
            </a>
            <a routerLink="/admin/interviews" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium"
              class="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
              <span *ngIf="!sidebarCollapsed" class="truncate">Interviews</span>
            </a>
            <a routerLink="/admin/candidates" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium"
              class="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/>
              </svg>
              <span *ngIf="!sidebarCollapsed" class="truncate">Candidates</span>
            </a>
            <a routerLink="/team-lead/reporting" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium"
              class="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
              </svg>
              <span *ngIf="!sidebarCollapsed" class="truncate">Reporting</span>
            </a>
            <a routerLink="/admin/audit-logs" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium"
              class="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
              </svg>
              <span *ngIf="!sidebarCollapsed" class="truncate">Audit Logs</span>
            </a>
          </ng-container>

          <!-- HR -->
          <ng-container *ngIf="isRole('HR')">
            <a routerLink="/hr" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium" [routerLinkActiveOptions]="{exact: true}"
              class="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
              </svg>
              <span *ngIf="!sidebarCollapsed" class="truncate">Dashboard</span>
            </a>
            <a routerLink="/hr/candidates" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium"
              class="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/>
              </svg>
              <span *ngIf="!sidebarCollapsed" class="truncate">Candidates</span>
            </a>
          </ng-container>

          <!-- Shared Notifications Link -->
          <div class="pt-2 mt-2 border-t border-zinc-800">
            <a routerLink="/notifications" (click)="mobileDrawerOpen = false"
              routerLinkActive="bg-[#047857] text-white font-medium"
              class="flex items-center justify-between gap-3 px-2.5 py-2 rounded-md hover:bg-zinc-800 hover:text-white transition-colors">
              <span class="flex items-center gap-3 min-w-0">
                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
                </svg>
                <span *ngIf="!sidebarCollapsed" class="truncate">Notifications</span>
              </span>
              <span *ngIf="!sidebarCollapsed && unreadCount > 0"
                class="px-1.5 py-0.5 text-[10px] font-semibold bg-[#047857] text-white rounded">
                {{ unreadCount > 99 ? '99+' : unreadCount }}
              </span>
            </a>
          </div>
        </nav>

        <!-- Sidebar Footer Logout -->
        <div class="p-2.5 border-t border-zinc-800 shrink-0">
          <button type="button" (click)="logout()"
            class="w-full flex items-center gap-3 px-2.5 py-2 rounded-md text-sm text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors">
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
            </svg>
            <span *ngIf="!sidebarCollapsed">Logout</span>
          </button>
        </div>
      </aside>

      <!-- Main Column -->
      <div class="flex-1 flex flex-col min-w-0">

        <!-- Top Bar (authenticated only) -->
        <header *ngIf="user" class="h-14 bg-white border-b border-[#E4E4E7] sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div class="flex items-center gap-3 min-w-0">
            <button type="button" (click)="mobileDrawerOpen = true"
              class="lg:hidden p-1.5 rounded-md text-[#71717A] hover:text-[#27272A] hover:bg-[#F7F8F5]"
              aria-label="Open menu">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M4 6h16M4 12h16M4 18h16"/>
              </svg>
            </button>
            <h1 class="text-base font-semibold text-[#27272A] truncate">{{ pageTitle }}</h1>
          </div>

          <div class="flex items-center gap-2 sm:gap-3 shrink-0">
            <a routerLink="/notifications"
              class="relative p-2 rounded-md text-[#71717A] hover:text-[#27272A] hover:bg-[#F7F8F5] transition-colors"
              title="Notifications">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
              </svg>
              <span *ngIf="unreadCount > 0"
                class="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-[#DC2626] text-white text-[10px] font-semibold rounded-full flex items-center justify-center">
                {{ unreadCount > 9 ? '9+' : unreadCount }}
              </span>
            </a>

            <div class="relative">
              <button type="button" (click)="userMenuOpen = !userMenuOpen"
                class="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-[#F7F8F5] border border-transparent hover:border-[#E4E4E7] transition-colors">
                <div class="w-7 h-7 rounded-md bg-[#ECFDF5] text-[#047857] border border-emerald-200 text-xs font-semibold flex items-center justify-center">
                  {{ userInitials }}
                </div>
                <div class="hidden sm:block text-left">
                  <div class="text-xs font-medium text-[#27272A] leading-tight">{{ user.full_name }}</div>
                  <div class="text-[11px] text-[#71717A] leading-tight">{{ roleBadgeLabel }}</div>
                </div>
                <svg class="w-3.5 h-3.5 text-[#71717A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M19 9l-7 7-7-7"/>
                </svg>
              </button>

              <div *ngIf="userMenuOpen"
                class="absolute right-0 mt-1.5 w-56 bg-white rounded-md border border-[#E4E4E7] shadow-md py-1.5 z-50">
                <div class="px-3 py-2 border-b border-[#E4E4E7]">
                  <div class="text-xs font-semibold text-[#27272A] truncate">{{ user.full_name }}</div>
                  <div class="text-[11px] text-[#71717A] truncate">{{ user.email }}</div>
                </div>
                <button type="button" (click)="openProfileModal()"
                  class="w-full text-left px-3 py-2 text-xs text-[#27272A] hover:bg-[#F7F8F5] flex items-center gap-2">
                  Profile &amp; Change Password
                </button>
                <button type="button" (click)="logout()"
                  class="w-full text-left px-3 py-2 text-xs text-[#DC2626] hover:bg-red-50 flex items-center gap-2">
                  Logout
                </button>
              </div>
            </div>
          </div>
        </header>

        <!-- Single Content Slot (CRITICAL: only one <ng-content> in template so Angular projects router-outlet cleanly) -->
        <main [ngClass]="user ? 'flex-1 p-4 sm:p-6' : 'flex-1 flex flex-col justify-center px-4 py-8'">
          <div [ngClass]="user ? 'max-w-7xl mx-auto w-full' : 'w-full'">
            <ng-content></ng-content>
          </div>
        </main>

        <app-footer></app-footer>
      </div>

      <!-- Profile & Change Password Modal -->
      <div *ngIf="user && profileModalOpen" class="modal-overlay">
        <div class="modal-container max-w-md">
          <div class="flex items-center justify-between border-b border-[#E4E4E7] pb-3">
            <h3 class="text-base font-semibold text-[#27272A]">Account Profile</h3>
            <button type="button" (click)="profileModalOpen = false" class="text-[#71717A] hover:text-[#27272A]">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>

          <div class="grid grid-cols-2 gap-3 text-xs bg-[#F7F8F5] p-3 rounded-md border border-[#E4E4E7]">
            <div>
              <span class="text-[#71717A] block">Name</span>
              <span class="font-medium text-[#27272A]">{{ user.full_name }}</span>
            </div>
            <div>
              <span class="text-[#71717A] block">Role</span>
              <span class="font-medium text-[#27272A]">{{ roleBadgeLabel }}</span>
            </div>
            <div class="col-span-2">
              <span class="text-[#71717A] block">Email</span>
              <span class="font-medium text-[#27272A]">{{ user.email }}</span>
            </div>
          </div>

          <div class="border-t border-[#E4E4E7] pt-3 space-y-3">
            <h4 class="text-xs font-semibold uppercase tracking-wider text-[#71717A]">Change Password</h4>

            <div *ngIf="pwdSuccess" class="p-2.5 rounded-md bg-[#ECFDF5] border border-emerald-200 text-[#15803D] text-xs">
              {{ pwdSuccess }}
            </div>
            <div *ngIf="pwdError" class="p-2.5 rounded-md bg-red-50 border border-red-200 text-[#DC2626] text-xs">
              {{ pwdError }}
            </div>

            <div>
              <label class="form-label">Current Password</label>
              <input [type]="showPwd ? 'text' : 'password'" [(ngModel)]="oldPassword" class="form-input" placeholder="Enter current password" />
            </div>
            <div>
              <label class="form-label">New Password</label>
              <input [type]="showPwd ? 'text' : 'password'" [(ngModel)]="newPassword" class="form-input" placeholder="Minimum 6 characters" />
            </div>
            <div>
              <label class="form-label">Confirm New Password</label>
              <input [type]="showPwd ? 'text' : 'password'" [(ngModel)]="confirmNewPassword" class="form-input" placeholder="Re-enter new password" />
            </div>
            <label class="inline-flex items-center gap-1.5 text-xs text-[#71717A] cursor-pointer">
              <input type="checkbox" [(ngModel)]="showPwd" class="rounded border-[#E4E4E7] text-[#047857] focus:ring-[#047857]" />
              Show passwords
            </label>
          </div>

          <div class="flex justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <button type="button" (click)="profileModalOpen = false" class="btn-secondary">Close</button>
            <button type="button" (click)="submitChangePassword()" [disabled]="pwdLoading" class="btn-primary">
              {{ pwdLoading ? 'Updating...' : 'Update Password' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class NavbarComponent implements OnInit, OnDestroy {
  user: User | null = null;
  unreadCount = 0;
  private subs = new Subscription();
  sidebarCollapsed = false;
  mobileDrawerOpen = false;
  userMenuOpen = false;
  profileModalOpen = false;
  pageTitle = 'ISMS';

  oldPassword = '';
  newPassword = '';
  confirmNewPassword = '';
  showPwd = false;
  pwdLoading = false;
  pwdError = '';
  pwdSuccess = '';

  constructor(
    private auth: AuthService,
    private api: ApiService,
    private notificationState: NotificationStateService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.subs.add(
      this.notificationState.unreadCount$.subscribe(count => {
        this.unreadCount = count;
      })
    );
    this.subs.add(
      this.auth.currentUser$.subscribe(u => {
        this.user = u;
        if (u) {
          this.notificationState.startPolling(30000);
        } else {
          this.notificationState.stopPolling();
          this.notificationState.setUnreadCount(0);
        }
      })
    );
    this.updatePageTitle(this.router.url);
    this.subs.add(
      this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe((e: any) => {
        this.updatePageTitle(e.urlAfterRedirects || e.url);
        this.userMenuOpen = false;
        this.mobileDrawerOpen = false;
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    this.notificationState.stopPolling();
  }

  private updatePageTitle(url: string): void {
    const path = (url || '').split('?')[0];
    if (path === '/admin') this.pageTitle = 'Admin Dashboard';
    else if (path.startsWith('/admin/interviews')) this.pageTitle = 'Interview Management';
    else if (path.startsWith('/admin/candidates') || path.startsWith('/hr/candidates')) this.pageTitle = 'Candidates';
    else if (path.startsWith('/admin/companies')) this.pageTitle = 'Companies';
    else if (path.startsWith('/admin/reporting') || path.startsWith('/team-lead/reporting')) this.pageTitle = 'Reporting & Analytics';
    else if (path.startsWith('/admin/audit-logs')) this.pageTitle = 'Audit Logs';
    else if (path.startsWith('/team-lead')) this.pageTitle = 'Team Lead Dashboard';
    else if (path.startsWith('/hr')) this.pageTitle = 'HR Dashboard';
    else if (path.startsWith('/support')) this.pageTitle = 'Support Queue';
    else if (path === '/candidate' || path === '/candidate/interviews') this.pageTitle = 'Candidate Dashboard';
    else if (path.startsWith('/candidate/schedule')) this.pageTitle = 'Schedule Interview';
    else if (path.startsWith('/candidate/journey')) this.pageTitle = 'My Journey';
    else if (path.startsWith('/notifications')) this.pageTitle = 'Notifications';
    else this.pageTitle = 'ISMS';
  }

  isRole(role: string): boolean {
    return this.auth.hasRole([role]);
  }

  get userInitials(): string {
    const name = (this.user?.full_name || 'U').trim();
    const parts = name.split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  }

  get roleBadgeLabel(): string {
    const r = (this.user?.role || '').toUpperCase();
    switch (r) {
      case 'SUPPORT_MEMBER': return 'Support';
      case 'TEAM_LEAD':      return 'Team Lead';
      case 'ADMIN':          return 'Admin';
      case 'CANDIDATE':      return 'Candidate';
      default:               return r;
    }
  }

  loadUnreadCount(): void {
    this.notificationState.refreshUnreadCount();
  }

  navigateHome(): void {
    if (!this.user) {
      this.router.navigate(['/login']);
      return;
    }
    this.router.navigateByUrl(this.auth.getRoleHomePath());
  }

  openProfileModal(): void {
    this.userMenuOpen = false;
    this.pwdError = '';
    this.pwdSuccess = '';
    this.oldPassword = '';
    this.newPassword = '';
    this.confirmNewPassword = '';
    this.profileModalOpen = true;
  }

  submitChangePassword(): void {
    this.pwdError = '';
    this.pwdSuccess = '';
    if (!this.oldPassword || !this.newPassword || !this.confirmNewPassword) {
      this.pwdError = 'All password fields are required.';
      return;
    }
    if (this.newPassword.length < 6) {
      this.pwdError = 'New password must be at least 6 characters.';
      return;
    }
    if (this.newPassword !== this.confirmNewPassword) {
      this.pwdError = 'New passwords do not match.';
      return;
    }
    this.pwdLoading = true;
    this.api.changePassword(this.oldPassword, this.newPassword, this.confirmNewPassword).subscribe({
      next: (res) => {
        this.pwdLoading = false;
        this.pwdSuccess = res?.message || 'Password updated successfully.';
        this.oldPassword = '';
        this.newPassword = '';
        this.confirmNewPassword = '';
      },
      error: (err) => {
        this.pwdLoading = false;
        this.pwdError = err?.error?.detail || 'Failed to update password.';
      }
    });
  }

  logout(): void {
    this.userMenuOpen = false;
    this.auth.logout();
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('header')) {
      this.userMenuOpen = false;
    }
  }
}
