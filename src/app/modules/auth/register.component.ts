import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

export function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirm_password')?.value;
  if (password && confirmPassword && password !== confirmPassword) {
    return { passwordMismatch: true };
  }
  return null;
}

@Component({
  selector: 'app-register',
  template: `
    <div class="w-full max-w-xl mx-auto">
      <div class="bg-white p-6 sm:p-8 rounded-lg border border-[#E4E4E7] shadow-card">
        <!-- Minimal Branding -->
        <div class="mb-6">
          <div class="flex items-center gap-2.5 mb-3">
            <div class="w-8 h-8 rounded-md bg-[#047857] text-white font-bold text-xs flex items-center justify-center">
              IS
            </div>
            <span class="text-sm font-semibold text-[#27272A]">Debugiz ISMS</span>
          </div>
          <h1 class="text-xl font-semibold text-[#27272A]">Candidate Registration</h1>
          <p class="text-xs text-[#71717A] mt-1">Create your candidate profile to schedule interviews</p>
        </div>

        <div *ngIf="errorMessage" class="mb-4 p-3 bg-red-50 border border-red-200 text-[#DC2626] rounded-md text-xs font-medium">
          {{ errorMessage }}
        </div>
        <div *ngIf="successMessage" class="mb-4 p-3 bg-[#ECFDF5] border border-emerald-200 text-[#15803D] rounded-md text-xs font-medium">
          {{ successMessage }}
        </div>

        <form [formGroup]="regForm" (ngSubmit)="onSubmit()" class="space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="form-label">Full Name *</label>
              <input type="text" formControlName="full_name" class="form-input" placeholder="Deepak Sharma" />
              <div *ngIf="regForm.get('full_name')?.touched && regForm.get('full_name')?.invalid" class="form-error">Full name is required (min 2 characters)</div>
            </div>
            <div>
              <label class="form-label">Email *</label>
              <input type="email" formControlName="email" class="form-input" placeholder="deepak@example.com" />
              <div *ngIf="regForm.get('email')?.touched && regForm.get('email')?.invalid" class="form-error">Valid email address is required</div>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="form-label">Mobile Number *</label>
              <input type="text" formControlName="mobile_number" class="form-input" placeholder="9876543210" />
              <div *ngIf="regForm.get('mobile_number')?.touched && regForm.get('mobile_number')?.invalid" class="form-error">At least 10 valid digits required</div>
            </div>
            <div>
              <label class="form-label">Years of Experience</label>
              <input type="number" step="0.5" min="0" max="50" formControlName="experience_years" class="form-input" placeholder="3.5" />
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="form-label">Primary Technology *</label>
              <input type="text" formControlName="primary_tech" class="form-input" placeholder="e.g. Java, Python, Angular" />
              <div *ngIf="regForm.get('primary_tech')?.touched && regForm.get('primary_tech')?.invalid" class="form-error">Primary technology is required</div>
            </div>
            <div>
              <label class="form-label">Secondary Technology</label>
              <input type="text" formControlName="secondary_tech" class="form-input" placeholder="e.g. Docker, Kubernetes, AWS" />
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="form-label">Password *</label>
              <div class="relative">
                <input [type]="showPassword ? 'text' : 'password'" formControlName="password" class="form-input pr-10" placeholder="Minimum 6 characters" />
                <button type="button" (click)="showPassword = !showPassword"
                  [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'"
                  class="absolute inset-y-0 right-0 pr-3 flex items-center text-[#71717A] hover:text-[#27272A]">
                  <svg *ngIf="!showPassword" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                  <svg *ngIf="showPassword" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/></svg>
                </button>
              </div>
              <div *ngIf="regForm.get('password')?.touched && regForm.get('password')?.invalid" class="form-error">Password must be at least 6 characters</div>
            </div>
            <div>
              <label class="form-label">Confirm Password *</label>
              <input [type]="showPassword ? 'text' : 'password'" formControlName="confirm_password" class="form-input" placeholder="Re-enter password" />
              <div *ngIf="regForm.errors?.['passwordMismatch'] && (regForm.get('confirm_password')?.touched || regForm.get('password')?.touched)" class="form-error">Passwords do not match</div>
            </div>
          </div>

          <button type="submit" [disabled]="regForm.invalid || loading" class="btn-primary w-full py-2.5">
            <span *ngIf="!loading">Register Candidate Profile</span>
            <span *ngIf="loading">Creating profile...</span>
          </button>

          <div class="pt-3 border-t border-[#E4E4E7] text-center text-xs text-[#71717A]">
            Already registered?
            <a routerLink="/login" class="font-medium text-[#047857] hover:text-[#065F46] ml-1">Sign in</a>
          </div>
        </form>
      </div>
    </div>
  `
})
export class RegisterComponent {
  regForm: FormGroup;
  loading = false;
  errorMessage = '';
  successMessage = '';
  showPassword = false;

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {
    this.regForm = this.fb.group({
      full_name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      mobile_number: ['', [Validators.required, Validators.minLength(10)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirm_password: ['', [Validators.required, Validators.minLength(6)]],
      primary_tech: ['', [Validators.required, Validators.minLength(2)]],
      secondary_tech: [''],
      experience_years: [0.0, [Validators.min(0), Validators.max(50)]]
    }, { validators: passwordMatchValidator });
  }

  onSubmit(): void {
    if (this.regForm.invalid) return;

    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const val = this.regForm.value;
    const payload = {
      full_name: val.full_name,
      email: val.email,
      mobile_number: val.mobile_number,
      password: val.password,
      confirm_password: val.confirm_password,
      primary_tech: val.primary_tech,
      secondary_tech: val.secondary_tech || null,
      experience_years: Number(val.experience_years) || 0.0
    };

    this.auth.register(payload).subscribe({
      next: () => {
        this.loading = false;
        this.successMessage = 'Candidate registered successfully! Redirecting to login...';
        setTimeout(() => this.router.navigate(['/login']), 1500);
      },
      error: (err) => {
        this.loading = false;
        if (err.error?.detail && Array.isArray(err.error.detail)) {
          this.errorMessage = err.error.detail.map((d: any) => `${d.loc?.join('.')}: ${d.msg}`).join(', ');
        } else {
          this.errorMessage = err.error?.detail || 'Failed to complete registration';
        }
      }
    });
  }
}
