/** Compute Engine's word for the VM's state, plus NOT_FOUND / UNKNOWN from the server. */
export type CloudGpuVmStatus =
  | 'RUNNING' | 'TERMINATED' | 'STOPPED' | 'STOPPING' | 'PROVISIONING' | 'STAGING'
  | 'SUSPENDING' | 'SUSPENDED' | 'REPAIRING' | 'NOT_FOUND' | 'UNKNOWN' | string;

export interface CloudGpuSession {
  id: string;
  startedAt: string;
  stoppedAt: string | null;
  /** user | app | external */
  startedBy: string;
  /** user | auto-idle | auto-max | external | failed */
  stoppedBy: string | null;
  reason: string | null;
  runSeconds: number;
  estimatedUsd: number;
}

/** Everything the Cloud GPU page shows. All money is an estimate from the configured rates. */
export interface CloudGpuStatus {
  enabled: boolean;
  connected: boolean;
  needsReconnect: boolean;
  accountEmail: string | null;
  connectedAt: string | null;
  vmStatus: CloudGpuVmStatus;
  machineType: string | null;
  gpu: string | null;
  currentSessionStartedAt: string | null;
  currentSessionMinutes: number;
  currentSessionUsd: number;
  idleMinutes: number;
  autoStopAt: string | null;
  activeLeases: number;
  monthComputeUsd: number;
  monthDiskUsd: number;
  monthTotalUsd: number;
  monthTotalInr: number;
  hourlyRunningUsd: number;
  monthlyStoppedUsd: number;
  gpuHourlyUsd: number;
  vmHourlyUsd: number;
  diskGb: number;
  usdToInr: number;
  autoStopEnabled: boolean;
  idleStopMinutes: number;
  maxSessionHours: number;
  projectId: string;
  zone: string;
  instanceName: string;
  lastError: string | null;
  checkedAt: string | null;
  recentSessions: CloudGpuSession[];
  consoleUrl: string;
  billingUrl: string;
}

export interface CloudGpuConnection {
  connected: boolean;
  needsReconnect: boolean;
  accountEmail: string | null;
  connectedAt: string | null;
}
