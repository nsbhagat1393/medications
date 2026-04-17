import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiClient } from '../api/api';

export type UserRole = 'clinician' | 'nurse';

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
};

type AuthSession = {
  token: string;
  user: AuthUser;
};

type UserRecord = AuthUser & { password: string };

const SESSION_STORAGE_KEY = 'medications.session';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly api = inject(ApiClient);
  private readonly session = signal<AuthSession | null>(this.readSession());

  readonly currentUser = computed(() => this.session()?.user ?? null);
  readonly isAuthenticated = computed(() => this.session() !== null);

  setSession(session: AuthSession) {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    this.session.set(session);
  }

  clearSession() {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    this.session.set(null);
  }

  async login(email: string, password: string): Promise<AuthUser> {
    const users = await firstValueFrom(
      this.api.get<UserRecord[]>(`/users?email=${encodeURIComponent(email)}`)
    );

    const record = users[0];
    if (!record) throw new Error('Invalid email or password');
    if (record.password !== password) throw new Error('Invalid email or password');

    const user: AuthUser = {
      id: record.id,
      name: record.name,
      email: record.email,
      role: record.role,
    };

    this.setSession({ token: crypto.randomUUID(), user });
    return user;
  }

  private readSession(): AuthSession | null {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthSession;
    } catch {
      return null;
    }
  }
}
