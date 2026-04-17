import { TestBed } from '@angular/core/testing';
import { CanActivateFn } from '@angular/router';
import { Router, UrlTree } from '@angular/router';
import { vi } from 'vitest';

import { authGuard } from './auth-guard';
import { AuthService } from '../auth/auth';

describe('authGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => authGuard(...guardParameters));

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { isAuthenticated: () => false } },
        {
          provide: Router,
          useValue: {
            createUrlTree: vi.fn().mockReturnValue({} as UrlTree),
          },
        },
      ],
    });
  });

  it('should be created', () => {
    expect(executeGuard).toBeTruthy();
  });

  it('redirects to /login when not authenticated', () => {
    const router = TestBed.inject(Router) as any;
    const result = executeGuard({} as any, { url: '/dashboard' } as any) as any;
    expect(router.createUrlTree).toHaveBeenCalled();
    expect(result).toBeTruthy();
  });

  it('allows navigation when authenticated', () => {
    TestBed.overrideProvider(AuthService, { useValue: { isAuthenticated: () => true } });
    const result = executeGuard({} as any, { url: '/dashboard' } as any);
    expect(result).toBe(true);
  });
});
