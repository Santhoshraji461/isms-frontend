import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Subscription, interval } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({
  providedIn: 'root'
})
export class NotificationStateService implements OnDestroy {
  private readonly unreadCountSubject = new BehaviorSubject<number>(0);
  public readonly unreadCount$ = this.unreadCountSubject.asObservable();

  private pollSub: Subscription | null = null;
  private isFetching = false;

  constructor(private api: ApiService) {}

  get currentUnreadCount(): number {
    return this.unreadCountSubject.value;
  }

  setUnreadCount(count: number): void {
    const normalized = Math.max(0, Number.isFinite(count) ? count : 0);
    this.unreadCountSubject.next(normalized);
  }

  decrementUnreadCount(): void {
    this.setUnreadCount(this.unreadCountSubject.value - 1);
  }

  refreshUnreadCount(): void {
    if (this.isFetching) return;
    this.isFetching = true;
    this.api.getUnreadNotificationCount().subscribe({
      next: (res) => {
        this.isFetching = false;
        this.setUnreadCount(res?.unread_count ?? 0);
      },
      error: () => {
        this.isFetching = false;
      }
    });
  }

  startPolling(intervalMs = 30000): void {
    this.stopPolling();
    this.refreshUnreadCount();
    this.pollSub = interval(intervalMs).subscribe(() => {
      this.refreshUnreadCount();
    });
  }

  stopPolling(): void {
    if (this.pollSub) {
      this.pollSub.unsubscribe();
      this.pollSub = null;
    }
    this.isFetching = false;
  }

  ngOnDestroy(): void {
    this.stopPolling();
  }
}
