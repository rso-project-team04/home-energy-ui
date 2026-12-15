import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-login', standalone: true, imports: [FormsModule],
  template: `
  <main class="login-page"><div class="login-art"><div class="login-brand"><span class="brand-mark">w</span> Home Energy</div><div class="art-copy"><span class="eyebrow">A MORE CONSCIOUS HOME</span><h1>Make energy<br>work <em>smarter.</em></h1><p>One clear view of your home's energy. Better habits start here.</p><div class="art-stats"><div><b>24/7</b><small>Home monitoring</small></div><div><b>One view</b><small>Every connected device</small></div></div></div><div class="art-orb orb-one"></div><div class="art-orb orb-two"></div></div>
  <div class="login-panel"><form class="login-card" (ngSubmit)="submit()"><span class="eyebrow">WELCOME BACK</span><h2>Sign in to your home</h2><p class="muted">Enter your details to access your energy dashboard.</p>
    <label>Email address</label><input type="email" name="email" [(ngModel)]="email" placeholder="you@example.com" required>
    <label>Password</label><input type="password" name="password" [(ngModel)]="password" placeholder="Enter your password" required>
    @if (error) { <p class="form-error">{{ error }}</p> }
    <button class="primary-button login-button" type="submit">Sign in <span>→</span></button>
    <p class="demo-note">Demo mode: use any email and password.</p>
  </form><span class="login-foot">SECURE SMART HOME ACCESS</span></div></main>`
})
export class LoginComponent {
  email = ''; password = ''; error = '';
  constructor(private auth: AuthService, private router: Router) {}
  submit(): void {
    if (!this.email || !this.password) { this.error = 'Please enter an email and password.'; return; }
    this.auth.login({ email: this.email, password: this.password }).subscribe({
      next: () => this.router.navigate(['/devices']),
      error: () => this.error = 'Unable to sign in. Please try again.'
    });
  }
}
