import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { EmployeeService } from '../../employee.service';

@Injectable({
  providedIn: 'root',
})
export class RouteGuardService {

  private readonly ACCESS_TOKEN_KEY = 'access_token';
  private readonly REFRESH_TOKEN_KEY = 'refresh_token';
  private readonly ROLE_KEY = 'role';
  private readonly EMPLOYEE_ID_KEY = 'employee_id';

  // Add a BehaviorSubject to track authentication state changes
  private authState = new BehaviorSubject<boolean>(this.isLoggedIn);
  public authState$ = this.authState.asObservable();

  constructor(
    private http: HttpClient,
    private router: Router,
    private employeeService: EmployeeService
  ) { }

  /* ===============================
     STORE LOGIN DATA
  =============================== */
  storeTokens(
    accessToken: string,
    refreshToken: string | null,
    employee_id: string | null,
    role: string
  ): void {
    localStorage.setItem(this.ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(this.ROLE_KEY, role.toLowerCase()); // ✅ IMPORTANT
    localStorage.setItem(this.EMPLOYEE_ID_KEY, employee_id!);

    if (refreshToken) {
      localStorage.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
    }
    
    // Notify subscribers that user is logged in
    this.authState.next(true);
  }

  login(token: string, role: string): void {
    localStorage.setItem(this.ACCESS_TOKEN_KEY, token);
    localStorage.setItem(this.ROLE_KEY, role.toLowerCase()); // ✅ IMPORTANT
    this.authState.next(true);
  }

  /* ===============================
     LOGOUT
  =============================== */
  logout(): void {
    // 1. Clear Employee Service State
    this.employeeService.clearEmployee();

    // 2. Clear Storage (while preserving attendance)
    const attendanceData: { [key: string]: string } = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('attendance_')) {
        attendanceData[key] = localStorage.getItem(key) || '';
      }
    }

    localStorage.clear();
    sessionStorage.clear();

    // Restore attendance data
    Object.keys(attendanceData).forEach(key => {
      localStorage.setItem(key, attendanceData[key]);
    });

    // Notify subscribers that user is logged out
    this.authState.next(false);
    
    // Force a router navigation instead of window.location.href if possible
    this.router.navigate(['/login']);
  }

  /** Force update components that rely on user state */
  refreshState(): void {
    this.authState.next(this.isLoggedIn);
  }

  /* ===============================
     HELPERS
  =============================== */
  get token(): string | null {
    return localStorage.getItem(this.ACCESS_TOKEN_KEY);
  }

  get refreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_TOKEN_KEY);
  }

  get isLoggedIn(): boolean {
    return !!this.token;
  }

  get userRole(): string | null {
    return localStorage.getItem(this.ROLE_KEY);
  }

  get employeeID(): string | null {
    return localStorage.getItem(this.EMPLOYEE_ID_KEY);
  }
}