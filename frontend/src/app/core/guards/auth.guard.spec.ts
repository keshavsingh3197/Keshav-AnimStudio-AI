import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot, UrlTree } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { StatusService } from '../services/status.service';
import { adminGuard, memberGuard, sensitiveFeatureGuard } from './auth.guard';

/** Just what the guards read from AuthService. */
class FakeAuth {
  readonly isAdmin = signal(false);
  readonly isAuthenticated = signal(false);
  modalOpened = 0;
  openAuthModal = () => { this.modalOpened++; };
}

class FakeStatus {
  errors: string[] = [];
  notices: string[] = [];
  showError = (m: string) => { this.errors.push(m); };
  showNotice = (m: string) => { this.notices.push(m); };
}

describe('route guards', () => {
  let auth: FakeAuth;
  let status: FakeStatus;
  let router: Router;

  beforeEach(() => {
    auth = new FakeAuth();
    status = new FakeStatus();
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: auth },
        { provide: StatusService, useValue: status },
      ],
    });
    router = TestBed.inject(Router);
  });

  const run = (guard: CanActivateFn) =>
    TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));

  const path = (result: unknown) => router.serializeUrl(result as UrlTree);

  describe('adminGuard', () => {
    it('lets an admin through', () => {
      auth.isAdmin.set(true);

      expect(run(adminGuard)).toBe(true);
      expect(status.errors).toEqual([]);
    });

    it('sends a signed-in member who is not an admin to not-found', () => {
      auth.isAuthenticated.set(true);

      const result = run(adminGuard);

      expect(result).toBeInstanceOf(UrlTree);
      expect(path(result)).toBe('/not-found');
      expect(status.errors).toHaveLength(1);
    });

    it('does not ask a stranger to sign in, so it does not reveal the admin area', () => {
      expect(path(run(adminGuard))).toBe('/not-found');
      expect(auth.modalOpened).toBe(0);
    });
  });

  for (const [name, guard] of [['memberGuard', memberGuard], ['sensitiveFeatureGuard', sensitiveFeatureGuard]] as const) {
    describe(name, () => {
      it('lets a signed-in user through without prompting', () => {
        auth.isAuthenticated.set(true);

        expect(run(guard)).toBe(true);
        expect(auth.modalOpened).toBe(0);
      });

      it('opens sign-in and sends a guest to projects', () => {
        const result = run(guard);

        expect(path(result)).toBe('/projects');
        expect(auth.modalOpened).toBe(1);
        expect(status.notices).toHaveLength(1);
      });
    });
  }
});
