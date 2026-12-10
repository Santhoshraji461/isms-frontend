import { Injectable } from '@angular/core';
import {
  HttpRequest, HttpHandler, HttpEvent, HttpInterceptor, HttpErrorResponse
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * JwtInterceptor — attaches Bearer token to every outgoing HTTP request
 * and handles 401 Unauthorized responses globally.
 *
 * Stage 3 changes:
 * - Skips logout redirect if the failing request is the login endpoint itself
 *   (prevents redirect loops when credentials are simply wrong).
 * - Skips logout redirect if already on /login.
 */
@Injectable()
export class JwtInterceptor implements HttpInterceptor {
  constructor(private authService: AuthService, private router: Router) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const token = this.authService.token;
    if (token) {
      request = request.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });
    }

    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401) {
          // Don't auto-logout if the 401 is from the login endpoint itself
          // (bad credentials, not an expired session).
          const isLoginRequest = request.url.includes('/auth/login');
          const isAlreadyOnLogin = this.router.url === '/login';

          if (!isLoginRequest && !isAlreadyOnLogin) {
            // Expired/invalid token — clear session and redirect to login
            this.authService.logout();
          }
        }
        return throwError(() => error);
      })
    );
  }
}
