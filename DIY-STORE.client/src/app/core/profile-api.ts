import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { UserInfo } from './auth.models';

export interface PasswordChange {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

/** Modificarile contului propriu; fiecare raspuns aduce utilizatorul actualizat, pus direct in sesiune. */
@Injectable({ providedIn: 'root' })
export class ProfileApi {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  username(username: string): Observable<UserInfo> {
    return this.http.put<UserInfo>('/api/profile/username', { username }).pipe(tap(u => this.auth.updateUser(u)));
  }

  email(email: string): Observable<UserInfo> {
    return this.http.put<UserInfo>('/api/profile/email', { email }).pipe(tap(u => this.auth.updateUser(u)));
  }

  address(address: string): Observable<UserInfo> {
    return this.http.put<UserInfo>('/api/profile/address', { address }).pipe(tap(u => this.auth.updateUser(u)));
  }

  password(change: PasswordChange): Observable<UserInfo> {
    return this.http.put<UserInfo>('/api/profile/password', change).pipe(tap(u => this.auth.updateUser(u)));
  }

  picture(file: File): Observable<UserInfo> {
    const data = new FormData();
    data.append('Image', file);
    return this.http.put<UserInfo>('/api/profile/picture', data).pipe(tap(u => this.auth.updateUser(u)));
  }

  removePicture(): Observable<UserInfo> {
    return this.http.delete<UserInfo>('/api/profile/picture').pipe(tap(u => this.auth.updateUser(u)));
  }
}
