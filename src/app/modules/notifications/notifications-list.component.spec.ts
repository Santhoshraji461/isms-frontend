import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { of, throwError } from 'rxjs';
import { NotificationsListComponent } from './notifications-list.component';
import { ApiService } from '../../core/services/api.service';
import { NotificationStateService } from '../../core/services/notification-state.service';
import { NotificationItem } from '../../core/models/isms.models';

describe('NotificationsListComponent', () => {
  let component: NotificationsListComponent;
  let fixture: ComponentFixture<NotificationsListComponent>;
  let apiSpy: jasmine.SpyObj<ApiService>;
  let notificationState: NotificationStateService;

  const mockNotifications: NotificationItem[] = [
    {
      id: 1,
      user_id: 10,
      title: 'Interview Reminder (24h) - IBM',
      message: 'Reminder: Your interview with IBM for Technical Round 1 is scheduled tomorrow at 10:00 AM.',
      type: 'INTERVIEW_REMINDER_24H',
      link: '/candidate',
      is_read: false,
      interview_id: 42,
      interview_code: 'INT0042',
      company_name: 'IBM',
      interview_round: 'Technical Round 1',
      interview_date: '2026-12-15',
      interview_time: '10:00 AM',
      reminder_id: 7,
      created_at: '2026-12-14T10:00:00Z'
    },
    {
      id: 2,
      user_id: 10,
      title: 'Welcome',
      message: 'Welcome to ISMS',
      type: 'INFO',
      is_read: true,
      created_at: '2026-12-10T10:00:00Z'
    }
  ];

  beforeEach(async () => {
    apiSpy = jasmine.createSpyObj('ApiService', [
      'getNotifications',
      'getUnreadNotificationCount',
      'markNotificationAsRead',
      'markAllNotificationsAsRead'
    ]);

    apiSpy.getNotifications.and.returnValue(of({
      notifications: mockNotifications.map(n => ({ ...n })),
      total: 2,
      unread_count: 1
    }));
    apiSpy.getUnreadNotificationCount.and.returnValue(of({ unread_count: 1 }));
    apiSpy.markNotificationAsRead.and.returnValue(of({ ...mockNotifications[0], is_read: true }));
    apiSpy.markAllNotificationsAsRead.and.returnValue(of({ message: 'All marked as read' }));

    await TestBed.configureTestingModule({
      declarations: [NotificationsListComponent],
      providers: [
        { provide: ApiService, useValue: apiSpy },
        NotificationStateService
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();

    notificationState = TestBed.inject(NotificationStateService);
    fixture = TestBed.createComponent(NotificationsListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it('should render reminder notification metadata and update unread count', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('IBM');
    expect(compiled.textContent).toContain('Technical Round 1');
    expect(compiled.textContent).toContain('INT0042');
    expect(compiled.textContent).toContain('10:00 AM');
    expect(compiled.textContent).toContain('Reminder: Your interview with IBM for Technical Round 1 is scheduled tomorrow at 10:00 AM.');
    expect(notificationState.currentUnreadCount).toBe(1);
  });

  it('should mark individual notification as read and decrement unread count immediately', () => {
    const unreadItem = component.notifications[0];
    component.markRead(unreadItem);

    expect(apiSpy.markNotificationAsRead).toHaveBeenCalledWith(1);
    expect(unreadItem.is_read).toBeTrue();
    expect(component.unreadCount).toBe(0);
    expect(notificationState.currentUnreadCount).toBe(0);
  });

  it('should mark all notifications as read and clear unread count', () => {
    component.markAllRead();

    expect(apiSpy.markAllNotificationsAsRead).toHaveBeenCalled();
    expect(component.notifications.every(n => n.is_read)).toBeTrue();
    expect(component.unreadCount).toBe(0);
    expect(notificationState.currentUnreadCount).toBe(0);
  });

  it('should surface error message when loading notifications fails', () => {
    apiSpy.getNotifications.and.returnValue(throwError(() => ({ error: { detail: 'Server error' } })));
    component.loadNotifications(true);
    expect(component.errorMessage).toBe('Server error');
    expect(component.loading).toBeFalse();
  });
});
