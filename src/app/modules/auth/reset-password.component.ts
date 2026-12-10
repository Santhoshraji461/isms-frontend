import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.scss']
})
export class ResetPasswordComponent implements OnInit {
  token: string | null = null;
  message: string | null = null;
  error: string | null = null;
  loading = false;
  showPassword = false;
  form = this.fb.group({
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]]
  }, { validator: this.passwordMatchValidator });

  constructor(private fb: FormBuilder, private route: ActivatedRoute, private api: ApiService, private router: Router) {}

  ngOnInit(): void {
    this.token = this.route.snapshot.paramMap.get('token');
  }

  passwordMatchValidator(formGroup: any) {
    const pw = formGroup.get('newPassword')?.value;
    const cpw = formGroup.get('confirmPassword')?.value;
    return pw === cpw ? null : { mismatch: true };
  }

  submit(): void {
    if (this.form.invalid || !this.token) return;
    this.loading = true;
    this.error = null;
    this.message = null;
    const newPassword = this.form.value.newPassword!;
    const confirmPassword = this.form.value.confirmPassword!;
    this.api.resetPassword(this.token, newPassword, confirmPassword).subscribe({
      next: (res: any) => {
        this.loading = false;
        this.message = res.message || 'Password reset successful.';
        setTimeout(() => this.router.navigate(['/login']), 3000);
      },
      error: (err: any) => {
        this.loading = false;
        this.error = err.error?.detail || err.error?.message || 'Failed to reset password.';
      }
    });
  }
}
