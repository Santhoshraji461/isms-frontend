import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, User } from '../models/isms.models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly TOKEN_KEY = 'isms_token';
  private readonly USER_KEY = 'isms_user';

  private currentUserSubject = new BehaviorSubject<User | null>(this.getStoredUser());
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient, private router: Router) {}

  public get currentUserValue(): User | null {
    return this.currentUserSubject.value;
  }

  public get token(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  /**
   * Returns true only if a token exists AND is not expired.
   * Expired tokens are silently cleared to prevent ghost sessions.
   */
  public get isAuthenticated(): boolean {
    const token = this.token;
    if (!token) return false;

    // Check JWT expiry without a library by parsing the payload
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.exp && Date.now() / 1000 > payload.exp) {
        // Token has expired — clear session silently
        this.clearSession();
        return false;
      }
    } catch {
      // Malformed token — clear it
      this.clearSession();
      return false;
    }

    return true;
  }

  login(credentials: { email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login`, credentials).pipe(
      tap(res => {
        if (res && res.access_token) {
          localStorage.setItem(this.TOKEN_KEY, res.access_token);
          localStorage.setItem(this.USER_KEY, JSON.stringify(res.user));
          this.currentUserSubject.next(res.user);
        }
      })
    );
  }

  register(data: any): Observable<any> {
    return this.http.post(`${environment.apiUrl}/auth/register`, data);
  }

  logout(): void {
    const token = this.token;
    if (token) {
      this.http.post(`${environment.apiUrl}/auth/logout`, {}).subscribe({
        error: () => {} // ignore error on logout
      });
    }
    this.clearSession();
    this.router.navigate(['/login']);
  }

  /**
   * Clears local authentication state without calling the backend logout endpoint.
   * Used for expired token cleanup.
   */
  private clearSession(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUserSubject.next(null);
  }

  /**
   * Returns the role-based home route for the current user.
   * Used by login redirect and navbar home navigation.
   */
  getRoleHomePath(role?: string): string {
    const r = ((role || this.currentUserValue?.role) || '').toUpperCase();
    switch (r) {
      case 'ADMIN':       return '/admin';
      case 'TEAM_LEAD':   return '/team-lead';
      case 'HR':          return '/hr';
      case 'SUPPORT_MEMBER':
      case 'SUPPORT':     return '/support';
      case 'CANDIDATE':   return '/candidate';
      default:            return '/login';
    }
  }

  /**
   * Checks whether the current user's role is in the given list.
   * Handles SUPPORT / SUPPORT_MEMBER equivalence.
   */
  hasRole(allowedRoles: string[]): boolean {
    const user = this.currentUserValue;
    if (!user) return false;
    const normRole = (user.role || '').toUpperCase();
    return allowedRoles.some(r => {
      const nr = r.toUpperCase();
      if (nr === normRole) return true;
      // Allow SUPPORT and SUPPORT_MEMBER as equivalent
      if ((normRole === 'SUPPORT' || normRole === 'SUPPORT_MEMBER') &&
          (nr === 'SUPPORT' || nr === 'SUPPORT_MEMBER')) return true;
      return false;
    });
  }

  private getStoredUser(): User | null {
    const userJson = localStorage.getItem(this.USER_KEY);
    if (!userJson) return null;
    try {
      return JSON.parse(userJson);
    } catch {
      return null;
    }
  }
}
