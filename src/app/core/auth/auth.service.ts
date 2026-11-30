import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, LoginRequest, User } from './auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenKey = 'wattwise_access_token';
  readonly currentUser = signal<User | null>(this.readUser());

  constructor(private http: HttpClient, private router: Router) {}

  // MOCK MODE: accepts any non-empty email/password. Replace with the identity
  // provider's OIDC Authorization Code + PKCE flow or your auth service endpoint.
  login(credentials: LoginRequest): Observable<AuthResponse> {
    if (!credentials.email || !credentials.password) {
      throw new Error('Email and password are required.');
    }
    const mockResponse: AuthResponse = { accessToken: 'mock.jwt.token', expiresIn: 3600 };
    return of(mockResponse).pipe(tap(response => {
      localStorage.setItem(this.tokenKey, response.accessToken);
      const user = { email: credentials.email, displayName: credentials.email.split('@')[0] };
      localStorage.setItem('wattwise_user', JSON.stringify(user));
      this.currentUser.set(user);
    }));
    // Real implementation example:
    // return this.http.post<AuthResponse>(`${environment.apiBaseUrl}/auth/login`, credentials);
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem('wattwise_user');
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  getAccessToken(): string | null { return localStorage.getItem(this.tokenKey); }
  isAuthenticated(): boolean { return !!this.getAccessToken(); }

  private readUser(): User | null {
    try { return JSON.parse(localStorage.getItem('wattwise_user') || 'null') as User | null; }
    catch { return null; }
  }
}
