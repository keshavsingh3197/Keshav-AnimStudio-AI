import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.models';
import { silentHttpContext } from '../interceptors/loading.interceptor';
import { EngineCapabilityInfo, ProceduralRenderEngine } from './animate.service';

/**
 * Shown until the server answers (or when it can't be reached). It only names the engines; whether each one is
 * ready on this computer always comes from the server, so nothing but Auto and Fast 2D claims to be ready here.
 */
export const FALLBACK_RENDER_ENGINES: readonly EngineCapabilityInfo[] = [
  { engine: 'Auto', id: 'Auto', name: 'Auto', badge: 'Ready', description: 'Uses Godot 3D when it is set up on this computer, otherwise the fast CPU renderer.', isAvailable: true },
  { engine: 'Godot3D', id: 'Godot3D', name: 'Godot 3D', badge: 'Checking…', description: 'The richest 3D: natural acting, soft lighting and fog, and the only engine that uses your own 3D characters from the 3D Kit.', isAvailable: false, isRecommended: true },
  { engine: 'WebGl3D', id: 'WebGl3D', name: 'WebGL 3D', badge: 'Checking…', description: 'Quick 3D drawn in a hidden browser: camera cuts, comedy gags, props and particles.', isAvailable: false },
  { engine: 'CpuFast', id: 'CpuFast', name: 'Fast 2D', badge: 'Ready', description: 'The quickest and simplest look, with nothing to install. Good for daily Panchang and Rashifal batches.', isAvailable: true },
  { engine: 'Unity3D', id: 'Unity3D', name: 'Unity 3D (experimental)', badge: 'Checking…', description: 'Renders through the Unity Editor. Needs Unity and a signed-in (free Personal) licence on this computer.', isAvailable: false },
];

const ENGINE_IDS: readonly ProceduralRenderEngine[] = ['Auto', 'Godot3D', 'WebGl3D', 'CpuFast', 'Unity3D'];

/** True for one of the five engine ids; anything else (an old value, a typo) is not an engine. */
export function isRenderEngine(value: unknown): value is ProceduralRenderEngine {
  return typeof value === 'string' && (ENGINE_IDS as readonly string[]).includes(value);
}

/**
 * The one list of video engines every screen shows, read once from the server and shared. The server also says
 * which engine is the default (set once in Settings → Video engine), and every "make a video" box opens on it.
 */
@Injectable({ providedIn: 'root' })
export class RenderEnginesService {
  private readonly http = inject(HttpClient);
  private readonly loadedEngines = signal<readonly EngineCapabilityInfo[] | null>(null);
  private requested = false;

  /** The engines in the order to show them: the server's list once it answers, the fallback names until then. */
  readonly engines = computed(() => this.loadedEngines() ?? FALLBACK_RENDER_ENGINES);
  /** True once the server has said which engines are ready. */
  readonly loaded = computed(() => this.loadedEngines() !== null);
  /** The engine new boxes open on; Auto until the server answers or when it names none. */
  readonly defaultEngine = computed<ProceduralRenderEngine>(
    () => this.loadedEngines()?.find((e) => e.isDefault)?.engine ?? 'Auto',
  );

  /** Asks the server once per page load; later calls are free. A failed request may be retried by the next call. */
  load(): void {
    if (this.requested) return;
    this.requested = true;
    this.http
      .get<ApiResponse<EngineCapabilityInfo[]>>(`${environment.apiUrl}/api/animate/engines`, { context: silentHttpContext() })
      .subscribe({
        next: (res) => {
          const list = (res?.data ?? []).filter((e) => isRenderEngine(e?.engine));
          if (list.length > 0) this.loadedEngines.set(list);
        },
        error: () => {
          this.requested = false;
        },
      });
  }

  /** The engine's entry, or undefined for an unknown id. */
  find(engine: string | null | undefined): EngineCapabilityInfo | undefined {
    return this.engines().find((e) => e.engine === engine);
  }

  /** Saves the default engine for everyone (admins only) and shows it at once in every open box's list. */
  async setDefault(engine: ProceduralRenderEngine): Promise<void> {
    const res = await firstValueFrom(
      this.http.put<ApiResponse<string>>(`${environment.apiUrl}/api/system/render-engine`, { engine }),
    );
    const saved = isRenderEngine(res?.data) ? res.data : engine;
    this.loadedEngines.update((list) => list?.map((e) => ({ ...e, isDefault: e.engine === saved })) ?? list);
  }
}
