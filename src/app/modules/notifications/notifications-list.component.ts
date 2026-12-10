import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription, interval } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { NotificationStateService } from '../../core/services/notification-state.service';
import { NotificationItem } from '../../core/models/isms.models';

@Component({
  selector: 'app-notifications-list',
  template: `
    <div class="page-wrapper">
      <app-page-header
        title="Notifications"
        subtitle="Interview reminders, updates, assignment notices, and verification alerts">
        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex rounded-md border border-[#E4E4E7] bg-white p-0.5 text-xs">
            <button
              type="button"
              (click)="setFilter(false)"
              [ngClass]="!unreadOnly ? 'bg-[#047857] text-white' : 'text-[#71717A] hover:text-[#27272A]'"
              class="px-2.5 py-1 rounded font-medium transition-colors">
              All
            </button>
            <button
              type="button"
              (click)="setFilter(true)"
              [ngClass]="unreadOnly ? 'bg-[#047857] text-white' : 'text-[#71717A] hover:text-[#27272A]'"
              class="px-2.5 py-1 rounded font-medium transition-colors">
              Unread ({{ unreadCount }})
            </button>
          </div>
          <button type="button" (click)="refresh()" [disabled]="loading || refreshing" class="btn-secondary text-xs">
            {{ refreshing ? 'Refreshing...' : 'Refresh' }}
          </button>
          <button type="button" (click)="markAllRead()" [disabled]="unreadCount === 0 || markingAll" class="btn-secondary text-xs">
            {{ markingAll ? 'Updating...' : 'Mark All Read' }}
          </button>
        </div>
      </app-page-header>

      <app-alert *ngIf="errorMessage" type="error" [message]="errorMessage"></app-alert>
      <app-spinner *ngIf="loading" label="Loading notifications..."></app-spinner>

      <div *ngIf="!loading" class="space-y-2.5">
        <div *ngFor="let item of notifications"
          class="p-4 rounded-lg border transition-colors"
          [ngClass]="item.is_read ? 'bg-white border-[#E4E4E7] text-[#71717A]' : 'bg-[#ECFDF5]/60 border-emerald-200 text-[#27272A]'">
          <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div class="space-y-1.5 min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span *ngIf="!item.is_read"
                  class="w-2 h-2 rounded-full bg-[#047857] shrink-0"
                  title="Unread"></span>
                <app-status-badge [status]="item.type"></app-status-badge>
                <span *ngIf="item.interview_code"
                  class="px-2 py-0.5 rounded bg-zinc-100 border border-[#E4E4E7] font-mono text-[11px] font-semibold text-[#047857]">
                  {{ item.interview_code }}
                </span>
                <h3 class="text-sm font-semibold text-[#27272A]">{{ item.title }}</h3>
                <span
                  class="text-[10px] font-medium px-1.5 py-0.5 rounded"
                  [ngClass]="item.is_read ? 'bg-zinc-100 text-[#71717A]' : 'bg-emerald-100 text-[#047857]'">
                  {{ item.is_read ? 'Read' : 'Unread' }}
                </span>
              </div>

              <p class="text-xs leading-relaxed" [ngClass]="item.is_read ? 'text-[#52525B]' : 'text-[#27272A] font-medium'">
                {{ item.message }}
              </p>

              <!-- Structured Interview Reminder Metadata -->
              <div *ngIf="hasReminderDetails(item)"
                class="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] text-[#52525B]">
                <span *ngIf="item.company_name">
                  <strong class="font-medium text-[#27272A]">Company:</strong> {{ item.company_name }}
                </span>
                <span *ngIf="item.interview_round">
                  <strong class="font-medium text-[#27272A]">Round:</strong> {{ item.interview_round }}
                </span>
                <span *ngIf="item.interview_date">
                  <strong class="font-medium text-[#27272A]">Date:</strong> {{ item.interview_date | date:'mediumDate' }}
                </span>
                <span *ngIf="item.interview_time">
                  <strong class="font-medium text-[#27272A]">Time:</strong> {{ item.interview_time }}
                </span>
              </div>

              <div class="text-[11px] text-[#71717A]">
                Received {{ item.created_at | date:'medium' }}
              </div>
            </div>

            <button *ngIf="!item.is_read" type="button" (click)="markRead(item)" class="btn-ghost py-1 px-2.5 text-xs shrink-0 self-start">
              Mark Read
            </button>
          </div>
        </div>

        <div *ngIf="notifications.length === 0" class="bg-white rounded-lg border border-[#E4E4E7]">
          <app-empty-state
            [title]="unreadOnly ? 'No unread notifications' : 'No notifications'"
            [description]="unreadOnly ? 'All notifications have been read.' : 'You are all caught up.'">
          </app-empty-state>
        </div>
      </div>
    </div>
  `
})
export class NotificationsListComponent implements OnInit, OnDestroy {
  notifications: NotificationItem[] = [];
  unreadCount = 0;
  unreadOnly = false;
  loading = true;
  refreshing = false;
  markingAll = false;
  errorMessage = '';

  private pollSub: Subscription | null = null;

  constructor(
    private api: ApiService,
    private notificationState: NotificationStateService
  ) {}

  ngOnInit(): void {
    this.loadNotifications(true);
    this.pollSub = interval(30000).subscribe(() => {
      this.loadNotifications(false);
    });
  }

  ngOnDestroy(): void {
    if (this.pollSub) {
      this.pollSub.unsubscribe();
      this.pollSub = null;
    }
  }

  hasReminderDetails(item: NotificationItem): boolean {
    return Boolean(
      item.company_name || item.interview_round || item.interview_date || item.interview_time
    );
  }

  setFilter(unreadOnly: boolean): void {
    if (this.unreadOnly === unreadOnly) return;
    this.unreadOnly = unreadOnly;
    this.loadNotifications(true);
  }

  refresh(): void {
    this.refreshing = true;
    this.loadNotifications(false);
  }

  loadNotifications(showSpinner: boolean): void {
    if (showSpinner) {
      this.loading = true;
    }
    this.errorMessage = '';
    this.api.getNotifications(this.unreadOnly).subscribe({
      next: (res) => {
        this.notifications = res.notifications || [];
        this.unreadCount = res.unread_count ?? this.notifications.filter(n => !n.is_read).length;
        this.notificationState.setUnreadCount(this.unreadCount);
        this.loading = false;
        this.refreshing = false;
      },
      error: (err) => {
        this.errorMessage = err?.error?.detail || 'Failed to load notifications.';
        this.loading = false;
        this.refreshing = false;
      }
    });
  }

  markRead(item: NotificationItem): void {
    if (item.is_read) return;
    this.errorMessage = '';
    this.api.markNotificationAsRead(item.id).subscribe({
      next: () => {
        item.is_read = true;
        if (this.unreadOnly) {
          this.notifications = this.notifications.filter(n => n.id !== item.id);
        }
        this.unreadCount = Math.max(0, this.unreadCount - 1);
        this.notificationState.setUnreadCount(this.unreadCount);
      },
      error: (err) => {
        this.errorMessage = err?.error?.detail || 'Failed to mark notification as read.';
      }
    });
  }

  markAllRead(): void {
    if (this.unreadCount === 0 || this.markingAll) return;
    this.markingAll = true;
    this.errorMessage = '';
    this.api.markAllNotificationsAsRead().subscribe({
      next: () => {
        this.markingAll = false;
        this.notifications.forEach(n => { n.is_read = true; });
        if (this.unreadOnly) {
          this.notifications = [];
        }
        this.unreadCount = 0;
        this.notificationState.setUnreadCount(0);
      },
      error: (err) => {
        this.markingAll = false;
        this.errorMessage = err?.error?.detail || 'Failed to mark all notifications as read.';
      }
    });
  }
}
