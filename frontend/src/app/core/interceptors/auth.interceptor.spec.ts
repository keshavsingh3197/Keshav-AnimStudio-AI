import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

/** Just the parts of AuthService the interceptor reads. Tokens here are synthetic test strings. */
class FakeAuth {
  readonly accessToken = signal<string | null>(null);
  readonly guestId = signal('guest-test-1');
  expired = false;
  refresh: () => Observable<{ accessToken: string }> = () => of({ accessToken: 'fresh-token' });
  cleared = 0;

  isTokenExpired = (_token: string) => this.expired;
  refreshSession = () => this.refresh();
  isAuthRejection = (err: unknown) => err instanceof HttpErrorResponse && err.status === 401;
  clearLocalSession = () => { this.cleared++; };
}

describe('authInterceptor', () => {
  let auth: FakeAuth;
  let http: HttpClient;
  let backend: HttpTestingController;
  const api = `${environment.apiUrl}/api/projects`;

  beforeEach(() => {
    auth = new FakeAuth();
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: auth },
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('never sends the token or guest id to another host', () => {
    auth.accessToken.set('signed-in-token');

    http.get('https://example.com/data.json').subscribe();

    const sent = backend.expectOne('https://example.com/data.json').request;
    expect(sent.headers.has('Authorization')).toBe(false);
    expect(sent.headers.has('X-Guest-Id')).toBe(false);
    expect(sent.withCredentials).toBe(false);
  });

  it('sends the bearer token, and not the guest id, to the API when signed in', () => {
    auth.accessToken.set('signed-in-token');

    http.get(api).subscribe();

    const sent = backend.expectOne(api).request;
    expect(sent.headers.get('Authorization')).toBe('Bearer signed-in-token');
    expect(sent.headers.has('X-Guest-Id')).toBe(false);
    expect(sent.withCredentials).toBe(true);
  });

  it('sends only the guest id when nobody is signed in', () => {
    http.get(api).subscribe();

    const sent = backend.expectOne(api).request;
    expect(sent.headers.has('Authorization')).toBe(false);
    expect(sent.headers.get('X-Guest-Id')).toBe('guest-test-1');
  });

  it('refreshes an expired token before the request goes out', () => {
    auth.accessToken.set('old-token');
    auth.expired = true;

    http.get(api).subscribe();

    expect(backend.expectOne(api).request.headers.get('Authorization')).toBe('Bearer fresh-token');
  });

  it('retries once with a fresh token after a 401', () => {
    auth.accessToken.set('old-token');
    let body: unknown;

    http.get(api).subscribe((b) => (body = b));
    backend.expectOne(api).flush(null, { status: 401, statusText: 'Unauthorized' });

    const retry = backend.expectOne(api);
    expect(retry.request.headers.get('Authorization')).toBe('Bearer fresh-token');
    retry.flush({ ok: true });
    expect(body).toEqual({ ok: true });
  });

  it('clears the session when the refresh itself is rejected', () => {
    auth.accessToken.set('old-token');
    auth.refresh = () => throwError(() => new HttpErrorResponse({ status: 401 }));
    let failed: unknown;

    http.get(api).subscribe({ error: (e) => (failed = e) });
    backend.expectOne(api).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.cleared).toBe(1);
    expect((failed as HttpErrorResponse).status).toBe(401);
  });

  it('does not try to refresh after a 401 from the sign-in routes', () => {
    auth.accessToken.set('old-token');
    const signIn = `${environment.apiUrl}/api/auth/login`;
    let failed: unknown;

    http.post(signIn, {}).subscribe({ error: (e) => (failed = e) });
    backend.expectOne(signIn).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect((failed as HttpErrorResponse).status).toBe(401);
  });
});
