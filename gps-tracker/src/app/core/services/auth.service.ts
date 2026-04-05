import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of, tap, catchError } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface User {
  id: string;
  username: string;
  email: string;
  avatar: string | null;
}

interface AuthResponse {
  success: boolean;
  token: string;
  user: User;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private apiUrl = `${environment.apiUrl}/auth`;
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);

  currentUser$ = this.currentUserSubject.asObservable();
  isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  constructor(private http: HttpClient) {
    this.checkAuth();
  }

  get isAuthenticated(): boolean {
    return this.isAuthenticatedSubject.value;
  }

  get currentUser(): User | null {
    return this.currentUserSubject.value;
  }

  getToken(): string | null {
    return localStorage.getItem('gps_token');
  }

  login(email: string, password: string): Observable<AuthResponse> {
    console.log('Attempting login for:', email);
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, { email, password }).pipe(
      tap(res => {
        console.log('Login success:', res);
        if (res.success) {
          this.setSession(res.token, res.user);
        }
      }),
      catchError(err => {
        console.error('Login error:', err);
        throw err;
      })
    );
  }

  register(username: string, email: string, password: string): Observable<AuthResponse> {
    console.log('Attempting registration for:', email);
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, { username, email, password }).pipe(
      tap(res => {
        console.log('Registration success:', res);
        if (res.success) {
          this.setSession(res.token, res.user);
        }
      }),
      catchError(err => {
        console.error('Registration error:', err);
        throw err;
      })
    );
  }

  private setSession(token: string, user: User): void {
    localStorage.setItem('gps_token', token);
    localStorage.setItem('gps_user', JSON.stringify(user));
    this.currentUserSubject.next(user);
    this.isAuthenticatedSubject.next(true);
  }

  logout(): void {
    localStorage.removeItem('gps_token');
    localStorage.removeItem('gps_user');
    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);
  }

  checkAuth(): boolean {
    const token = localStorage.getItem('gps_token');
    const userStr = localStorage.getItem('gps_user');
    
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        this.currentUserSubject.next(user);
        this.isAuthenticatedSubject.next(true);
        return true;
      } catch (e) {
        this.logout();
        return false;
      }
    }
    return false;
  }
}
