import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { Router } from '@angular/router';
import { ForgotPasswordResponse } from '../../core/models/isms.models';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss']
})
export class ForgotPasswordComponent {
  message: string | null = null;
  error: string | null = null;
  loading = false;
  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });

  constructor(private fb: FormBuilder, private api: ApiService, private router: Router) {}

  submit(): void {
    if (this.form.invalid) return;
    this.loading = true;
    this.error = null;
    this.message = null;
    const email = this.form.value.email!;
    this.api.forgotPassword(email).subscribe({
      next: (res: ForgotPasswordResponse) => {
        this.loading = false;
        this.message = res.message;
        setTimeout(() => this.router.navigate(['/login']), 3000);
      },
      error: (err: any) => {
        this.loading = false;
        this.error = err.error?.detail || err.error?.message || 'Failed to request password reset.';
      }
    });
  }
}
