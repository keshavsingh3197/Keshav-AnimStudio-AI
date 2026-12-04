import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ApiFailure, apiErrorInterceptor } from './api-error.interceptor';

describe('apiErrorInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  const url = '/api/things';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([apiErrorInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  /** Sends one request, answers it with the given error, and resolves with what the caller sees. */
  function failWith(body: object, status: number, responseType: 'json' | 'blob' = 'json'): Promise<ApiFailure> {
    return new Promise((resolve) => {
      const request = responseType === 'blob' ? http.get(url, { responseType: 'blob' }) : http.get(url);
      request.subscribe({ error: (e: ApiFailure) => resolve(e) });
      backend.expectOne(url).flush(body, { status, statusText: 'Error' });
    });
  }

  it('reads the first error of the API envelope, with its hint and detail', async () => {
    const failure = await failWith(
      { errors: [{ message: 'Project not found.', code: 'not_found', hint: 'Open it from the list.', detail: 'id=p1' }] }, 404);

    expect(failure).toBeInstanceOf(ApiFailure);
    expect(failure.message).toBe('Project not found.');
    expect(failure.code).toBe('not_found');
    expect(failure.status).toBe(404);
    expect(failure.hint).toBe('Open it from the list.');
    expect(failure.detail).toBe('id=p1');
  });

  it('reads ASP.NET validation problems', async () => {
    const failure = await failWith({ title: 'One or more validation errors occurred.', errors: { Name: ['Name is required.'] } }, 400);

    expect(failure.message).toBe('Name is required.');
    expect(failure.code).toBe('validation_error');
  });

  it('falls back to a problem title, then to a generic message', async () => {
    expect((await failWith({ title: 'Conflict' }, 409)).message).toBe('Conflict');
    expect((await failWith({}, 500)).message).toBe('Something went wrong.');
  });

  it('reads the envelope out of a failed file download', async () => {
    const blob = new Blob([JSON.stringify({ errors: [{ message: 'Render is not finished.', code: 'not_ready' }] })],
      { type: 'application/json' });

    const failure = await failWith(blob, 409, 'blob');

    expect(failure.message).toBe('Render is not finished.');
    expect(failure.code).toBe('not_ready');
  });

  it('says the API is unreachable when the browser could not connect', async () => {
    const failure = new Promise<ApiFailure>((resolve) => http.get(url).subscribe({ error: resolve }));
    backend.expectOne(url).error(new ProgressEvent('error'), { status: 0 });

    expect((await failure).code).toBe('offline');
  });
});
