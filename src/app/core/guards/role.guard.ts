import { Injectable } from '@angular/core';
import { Router, CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * RoleGuard — strict role-based route guard.
 *
 * Usage in routes:
 *   { path: 'support', component: ..., canActivate: [RoleGuard], data: { roles: ['SUPPORT_MEMBER', 'SUPPORT'] } }
 *
 * Unlike the existing AuthGuard which allows broad access, RoleGuard enforces
 * that ONLY the listed roles may enter the route. Any other authenticated role
 * is redirected to their own dashboard instead of getting a blank page.
 *
 * Also handles expired/invalid JWT: if isAuthenticated is false, redirects to /login.
 */
@Injectable({
  providedIn: 'root'
})
export class RoleGuard implements CanActivate {
  constructor(private router: Router, private authService: AuthService) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    // Not logged in → go to login
    if (!this.authService.isAuthenticated) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
      return false;
    }

    const user = this.authService.currentUserValue;
    if (!user) {
      this.authService.logout();
      return false;
    }

    const allowedRoles: string[] = route.data['roles'] || [];
    if (allowedRoles.length === 0) {
      // No role restriction — just needs login
      return true;
    }

    if (this.authService.hasRole(allowedRoles)) {
      return true;
    }

    // Wrong role → redirect to their own home
    this.redirectToRoleHome(user.role);
    return false;
  }

  private redirectToRoleHome(role: string): void {
    const r = (role || '').toUpperCase();
    switch (r) {
      case 'ADMIN':       this.router.navigate(['/admin']); break;
      case 'TEAM_LEAD':   this.router.navigate(['/team-lead']); break;
      case 'HR':          this.router.navigate(['/hr']); break;
      case 'SUPPORT_MEMBER':
      case 'SUPPORT':     this.router.navigate(['/support']); break;
      case 'CANDIDATE':   this.router.navigate(['/candidate']); break;
      default:            this.router.navigate(['/login']); break;
    }
  }
}
