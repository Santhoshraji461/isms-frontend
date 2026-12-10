import { Injectable } from '@angular/core';
import { Router, CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * AuthGuard — authenticates that the user is logged in and optionally
 * checks that they have one of the allowed roles in route.data.roles.
 *
 * Updated for Stage 3:
 * - Handles expired/invalid JWT by clearing local storage and redirecting to login.
 * - Redirects authenticated users with wrong roles to their own role home
 *   instead of silently failing.
 * - Supports HR role in role mapping.
 */
@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(private router: Router, private authService: AuthService) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    if (!this.authService.isAuthenticated) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
      return false;
    }

    const user = this.authService.currentUserValue;
    if (!user) {
      // Token exists but user data missing — session corrupted, force re-login
      this.authService.logout();
      return false;
    }

    const allowedRoles = route.data['roles'] as Array<string>;
    if (allowedRoles && allowedRoles.length > 0) {
      if (!this.authService.hasRole(allowedRoles)) {
        // Role not permitted → redirect to role-appropriate home
        this.redirectBasedOnRole(user.role);
        return false;
      }
    }
    return true;
  }

  private redirectBasedOnRole(role: string): void {
    const r = (role || '').toUpperCase();
    switch (r) {
      case 'ADMIN':       this.router.navigate(['/admin']); break;
      case 'TEAM_LEAD':   this.router.navigate(['/team-lead']); break;
      case 'HR':          this.router.navigate(['/hr']); break;
      case 'SUPPORT_MEMBER':
      case 'SUPPORT':     this.router.navigate(['/support']); break;
      default:            this.router.navigate(['/candidate']); break;
    }
  }
}
