import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { ApiClient } from '../api/api';
import { AuthService } from './auth';

describe('AuthService', () => {
  let service: AuthService;
  let api: { get: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn>; patch: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    api = { get: vi.fn(), post: vi.fn(), patch: vi.fn() };
    (api as any).baseUrl = 'http://localhost:3001';

    TestBed.configureTestingModule({
      providers: [{ provide: ApiClient, useValue: api }],
    });
    service = TestBed.inject(AuthService);
    service.clearSession();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('login stores session for valid credentials', async () => {
    api.get.mockReturnValue(
      of([
        {
          id: 1,
          name: 'Dr',
          email: 'clinician@demo.com',
          role: 'clinician',
          password: 'Password123!',
        },
      ])
    );

    const user = await service.login('clinician@demo.com', 'Password123!');
    expect(user.role).toBe('clinician');
    expect(service.isAuthenticated()).toBe(true);
    expect(service.currentUser()?.email).toBe('clinician@demo.com');
  });

  it('login rejects invalid password', async () => {
    api.get.mockReturnValue(
      of([
        {
          id: 1,
          name: 'Dr',
          email: 'clinician@demo.com',
          role: 'clinician',
          password: 'Password123!',
        },
      ])
    );

    await expect(service.login('clinician@demo.com', 'wrong')).rejects.toBeTruthy();
    expect(service.isAuthenticated()).toBe(false);
  });
});
