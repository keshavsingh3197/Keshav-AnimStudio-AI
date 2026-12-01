import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { silentHttpContext } from '../interceptors/loading.interceptor';
import { ApiResponse } from '../models/api.models';
import { CloudGpuConnection, CloudGpuStatus } from '../models/cloud-gpu.models';

/** The admin-only Cloud GPU machine: status and cost, start/stop, and its Google sign-in. */
@Injectable({ providedIn: 'root' })
export class CloudGpuService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/api/admin/cloud-gpu`;

  /** `silent` for the background poll, so it doesn't flash the global loading bar. */
  status(silent = false): Observable<CloudGpuStatus> {
    return this.http
      .get<ApiResponse<CloudGpuStatus>>(`${this.base}/status`, silent ? { context: silentHttpContext() } : {})
      .pipe(map((r) => r.data as CloudGpuStatus));
  }

  start(): Observable<CloudGpuStatus> {
    return this.http.post<ApiResponse<CloudGpuStatus>>(`${this.base}/start`, {}).pipe(map((r) => r.data as CloudGpuStatus));
  }

  stop(force = false): Observable<CloudGpuStatus> {
    return this.http.post<ApiResponse<CloudGpuStatus>>(`${this.base}/stop`, { force }).pipe(map((r) => r.data as CloudGpuStatus));
  }

  /** Ephemeral lifecycle: delete the VM (disk included) now, or cancel a zone search in progress. */
  deleteVm(force = false): Observable<CloudGpuStatus> {
    return this.http.post<ApiResponse<CloudGpuStatus>>(`${this.base}/delete`, { force }).pipe(map((r) => r.data as CloudGpuStatus));
  }

  updateSettings(body: { autoStopEnabled?: boolean; idleStopMinutes?: number }): Observable<CloudGpuStatus> {
    return this.http.put<ApiResponse<CloudGpuStatus>>(`${this.base}/settings`, body).pipe(map((r) => r.data as CloudGpuStatus));
  }

  /** Where to send the browser to approve Compute Engine access; Google returns to /youtube/callback. */
  startConnect(): Observable<string> {
    return this.http
      .post<ApiResponse<{ authorizationUrl: string }>>(`${this.base}/oauth/start`, {})
      .pipe(map((r) => r.data!.authorizationUrl));
  }

  completeConnect(code: string, state: string): Observable<{ connection: CloudGpuConnection; returnPath: string }> {
    return this.http
      .post<ApiResponse<{ connection: CloudGpuConnection; returnPath: string }>>(`${this.base}/oauth/complete`, { code, state })
      .pipe(map((r) => r.data!));
  }

  disconnect(): Observable<CloudGpuConnection> {
    return this.http.delete<ApiResponse<CloudGpuConnection>>(`${this.base}/connection`).pipe(map((r) => r.data as CloudGpuConnection));
  }
}
