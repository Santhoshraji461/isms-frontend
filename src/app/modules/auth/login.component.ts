import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  template: `
    <div class="w-full max-w-md mx-auto">
      <div class="bg-white p-6 sm:p-8 rounded-lg border border-[#E4E4E7] shadow-card">
        <!-- Minimal Branding -->
        <div class="mb-6">
          <div class="flex items-center gap-2.5 mb-4">
            <div class="w-8 h-8 rounded-md bg-[#047857] text-white font-bold text-xs flex items-center justify-center">
              IS
            </div>
            <span class="text-sm font-semibold text-[#27272A]">Debugiz ISMS</span>
          </div>
          <h1 class="text-xl font-semibold text-[#27272A]">Sign in to your account</h1>
          <p class="text-xs text-[#71717A] mt-1">Interview Support Management System</p>
        </div>

        <!-- Error Message -->
        <div *ngIf="errorMessage" class="mb-4 p-3 bg-red-50 border border-red-200 text-[#DC2626] rounded-md text-xs font-medium">
          {{ errorMessage }}
        </div>

        <!-- Login Form -->
        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="space-y-4">
          <div>
            <label for="loginEmail" class="form-label">Email address</label>
            <input id="loginEmail" type="email" formControlName="email"
              class="form-input"
              placeholder="name@example.com" />
            <div *ngIf="loginForm.get('email')?.touched && loginForm.get('email')?.invalid" class="form-error">
              Valid email is required
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between mb-1">
              <label for="loginPassword" class="form-label mb-0">Password</label>
              <a routerLink="/forgot-password" class="text-xs font-medium text-[#047857] hover:text-[#065F46]">
                Forgot password?
              </a>
            </div>
            <div class="relative">
              <input id="loginPassword" [type]="showPassword ? 'text' : 'password'" formControlName="password"
                class="form-input pr-10"
                placeholder="Enter your password" />
              <button type="button" (click)="showPassword = !showPassword"
                class="absolute inset-y-0 right-0 pr-3 flex items-center text-[#71717A] hover:text-[#27272A]"
                [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'">
                <svg *ngIf="!showPassword" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                </svg>
                <svg *ngIf="showPassword" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/>
                </svg>
              </button>
            </div>
            <div *ngIf="loginForm.get('password')?.touched && loginForm.get('password')?.invalid" class="form-error">
              Password is required
            </div>
          </div>

          <button type="submit" [disabled]="loginForm.invalid || loading" class="btn-primary w-full py-2.5">
            <span *ngIf="!loading">Sign In</span>
            <span *ngIf="loading" class="inline-flex items-center gap-2">
              <svg class="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
              </svg>
              Signing in...
            </span>
          </button>

          <div class="pt-3 border-t border-[#E4E4E7] text-center text-xs text-[#71717A]">
            New candidate?
            <a routerLink="/register" class="font-medium text-[#047857] hover:text-[#065F46] ml-1">
              Create an account
            </a>
          </div>
        </form>
      </div>
    </div>
  `
})
export class LoginComponent {
  loginForm: FormGroup;
  loading = false;
  errorMessage = '';
  returnUrl = '/';
  showPassword = false;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/';
  }

  onSubmit(): void {
    if (this.loginForm.invalid) return;

    this.loading = true;
    this.errorMessage = '';

    this.auth.login(this.loginForm.value).subscribe({
      next: (res) => {
        this.loading = false;
        const role = (res.user?.role || '').toUpperCase();
        if (this.returnUrl && this.returnUrl !== '/') {
          this.router.navigateByUrl(this.returnUrl);
        } else {
          this.router.navigateByUrl(this.auth.getRoleHomePath(role));
        }
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.error?.detail || 'Invalid email or password';
      }
    });
  }
}
