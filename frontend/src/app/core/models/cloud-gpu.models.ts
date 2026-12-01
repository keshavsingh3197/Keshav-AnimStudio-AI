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
  /** user | auto-idle | auto-max | external | failed | google-limit */
  stoppedBy: string | null;
  reason: string | null;
  runSeconds: number;
  estimatedUsd: number;
  /** The zone the VM ran in (ephemeral); null for older sessions. */
  zone: string | null;
  /** created | discovered | deleted | failed-no-capacity | failed; null for persistent sessions. */
  outcome: string | null;
  zonesTried: number;
}

export type CloudGpuLifecycle = 'Ephemeral' | 'Persistent';

export type CloudGpuProvisioningState = 'idle' | 'searching' | 'creating' | 'ready' | 'failed';

/** Where the search for a zone with a free GPU stands (ephemeral lifecycle). */
export interface CloudGpuProvisioning {
  state: CloudGpuProvisioningState | string;
  /** The zone being tried, or where the VM landed when ready. */
  currentZone: string | null;
  zonesTried: number;
  zoneCount: number;
  round: number;
  message: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  nextRoundAt: string | null;
  giveUpAt: string | null;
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
  lifecycle: CloudGpuLifecycle | string;
  /** The zone the VM is in now (ephemeral), or the configured zone (persistent). */
  vmZone: string | null;
  /** What it costs per month while nothing runs: 0 ephemeral, the disk persistent. */
  idleMonthlyUsd: number;
  provisioning: CloudGpuProvisioning;
  candidateZoneCount: number;
  provisionWaitMinutes: number;
}

export interface CloudGpuConnection {
  connected: boolean;
  needsReconnect: boolean;
  accountEmail: string | null;
  connectedAt: string | null;
}
