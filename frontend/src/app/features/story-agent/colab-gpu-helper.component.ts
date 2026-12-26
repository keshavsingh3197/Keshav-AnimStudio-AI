import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../environments/environment';

interface ColabOutputItem {
  file: string;
  kind: string;
  sizeKb: number;
  url: string;
}

@Component({
  selector: 'app-colab-gpu-helper',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <details class="card cgh-card">
      <summary class="cgh-summary">
        <span>⚡ Colab Pro GPU Helper <span class="muted sm-tiny">— Backgrounds, Characters, Hindi Lip-Sync &amp; 2× HD (auto-stops after 10m idle)</span></span>
        @if (gpuLabel()) {
          <span class="cgh-pill on">● {{ gpuLabel() }}</span>
        } @else {
          <span class="cgh-pill off">○ Disconnected (0 credits used)</span>
        }
      </summary>

      <div class="cgh-body">
        <div class="cgh-bar">
          <button type="button" class="secondary sm-small" (click)="downloadWorker()">
            📥 Download Colab Worker (.ipynb)
          </button>
          <input
            class="cgh-input"
            type="text"
            placeholder="Paste live https://xxxx.trycloudflare.com URL from Colab Cell 2…"
            [ngModel]="colabUrl()"
            (ngModelChange)="colabUrl.set($event)"
          />
          <button type="button" class="sm-small" (click)="connect()" [disabled]="busy()">
            {{ busy() ? 'Working…' : '⚡ Connect GPU' }}
          </button>
          @if (gpuLabel()) {
            <button type="button" class="cgh-stop sm-small" (click)="stopColab()" [disabled]="busy()" title="Stops the Colab server right now so you don't burn idle compute units">
              🛑 Stop Colab GPU
            </button>
          }
        </div>

        @if (statusMsg()) {
          <div class="cgh-status">{{ statusMsg() }}</div>
        }

        <div class="cgh-grid">
          <div class="cgh-box">
            <h3>🎨 Character Sheet &amp; 🏞️ Scene Background</h3>
            <div class="cgh-row2">
              <select class="cgh-input" [ngModel]="assetKind()" (ngModelChange)="assetKind.set($event)">
                <option value="background">🏞️ 16:9 Scene Background</option>
                <option value="character">🧑 Character Turnaround Sheet</option>
              </select>
              <select class="cgh-input" [ngModel]="assetStyle()" (ngModelChange)="assetStyle.set($event)">
                <option value="3d-pixar">3D Pixar / DreamWorks</option>
                <option value="2d-cartoon">2D Indian Comedy Cartoon</option>
              </select>
            </div>
            <input
              class="cgh-input"
              type="text"
              placeholder="e.g. Indian village temple courtyard at sunset with glowing torches"
              [ngModel]="assetPrompt()"
              (ngModelChange)="assetPrompt.set($event)"
            />
            <button type="button" (click)="generateAsset()" [disabled]="busy()">
              {{ busy() ? 'Generating…' : '✨ Generate on Colab GPU (~8s)' }}
            </button>
          </div>

          <div class="cgh-box">
            <h3>🗣️ Hindi Talking Character / Lip-Sync (1080p MP4)</h3>
            <div class="cgh-row2">
              <select class="cgh-input" [ngModel]="lipSyncSource()" (ngModelChange)="lipSyncSource.set($event)">
                @for (d of designs(); track d.file) {
                  <option [value]="'designs:' + d.file">Cast: {{ d.label }}</option>
                }
                @for (o of imageOutputs(); track o.file) {
                  <option [value]="'outputs:' + o.file">Generated: {{ o.file }}</option>
                }
              </select>
              <select class="cgh-input" [ngModel]="voice()" (ngModelChange)="voice.set($event)">
                <option value="hi-IN-MadhurNeural">Hindi Male (Hero / Villain)</option>
                <option value="hi-IN-SwaraNeural">Hindi Female / Narrator</option>
              </select>
            </div>
            <input
              class="cgh-input"
              type="text"
              placeholder="Hindi dialogue, e.g. मैं झुकेगा नहीं साला!"
              [ngModel]="dialogue()"
              (ngModelChange)="dialogue.set($event)"
            />
            <button type="button" (click)="generateLipSync()" [disabled]="busy()">
              {{ busy() ? 'Rendering 1080p Clip…' : '🎬 Generate Talking Clip (~15s)' }}
            </button>
          </div>
        </div>

        @if (outputs().length > 0) {
          <div class="cgh-gallery">
            @for (o of outputs(); track o.file) {
              <figure class="cgh-tile">
                @if (o.kind === 'video') {
                  <video [src]="origin + o.url" controls></video>
                } @else {
                  <img [src]="origin + o.url" [alt]="o.file" />
                }
                <figcaption class="cgh-foot">
                  <span class="cgh-name">{{ o.file }} ({{ o.sizeKb }} KB)</span>
                  <div class="cgh-actions">
                    @if (o.kind === 'image') {
                      <button type="button" class="cgh-mini" (click)="upscale(o.file)" [disabled]="busy()">✨ 2× HD</button>
                    }
                    <a class="cgh-mini" [href]="origin + o.url" [download]="o.file">⬇</a>
                  </div>
                </figcaption>
              </figure>
            }
          </div>
        }
      </div>
    </details>
  `,
  styles: [`
    .cgh-card { margin-bottom: 14px; border: 1px solid rgba(59, 130, 246, 0.35); }
    .cgh-summary { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; cursor: pointer; font-weight: 600; list-style: none; }
    .cgh-pill { font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; font-weight: 600; }
    .cgh-pill.on { background: #14532d; color: #dcfce7; border: 1px solid #22c55e; }
    .cgh-pill.off { background: #1e293b; color: #94a3b8; border: 1px solid #334155; }
    .cgh-body { display: flex; flex-direction: column; gap: 12px; margin-top: 12px; }
    .cgh-bar { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .cgh-bar .cgh-input { flex: 1; min-width: 240px; }
    .cgh-input { width: 100%; min-width: 0; background: #0f172a; color: #f8fafc; border: 1px solid #334155; border-radius: 8px; padding: 8px 10px; font-size: 0.86rem; }
    .cgh-stop { background: #991b1b !important; color: #fee2e2 !important; border: 1px solid #ef4444 !important; }
    .cgh-status { background: #0f172a; border: 1px solid #38bdf8; color: #e0f2fe; padding: 8px 12px; border-radius: 8px; font-size: 0.85rem; }
    .cgh-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 12px; }
    .cgh-box { background: rgba(2, 6, 23, 0.6); border: 1px solid #1e293b; border-radius: 10px; padding: 12px; display: flex; flex-direction: column; gap: 9px; }
    .cgh-box h3 { margin: 0; font-size: 0.92rem; color: #f1f5f9; }
    .cgh-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .cgh-gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
    .cgh-tile { margin: 0; background: #020617; border: 1px solid #1e293b; border-radius: 10px; overflow: hidden; }
    .cgh-tile img, .cgh-tile video { width: 100%; height: 150px; object-fit: cover; display: block; background: #000; }
    .cgh-foot { display: flex; justify-content: space-between; align-items: center; gap: 6px; padding: 6px 8px; font-size: 0.78rem; color: #cbd5e1; }
    .cgh-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cgh-actions { display: flex; gap: 5px; flex-shrink: 0; }
    .cgh-mini { background: #1e293b; color: #e2e8f0; border: 1px solid #334155; border-radius: 6px; padding: 3px 7px; font-size: 0.75rem; cursor: pointer; text-decoration: none; }
  `],
})
export class ColabGpuHelperComponent implements OnInit {
  private readonly http = inject(HttpClient);
  readonly origin = environment.apiUrl;
  readonly colabBase = `${environment.apiUrl}/api/colab-gpu`;
  readonly presetsBase = `${environment.apiUrl}/api/world-presets`;

  readonly colabUrl = signal('');
  readonly gpuLabel = signal('');
  readonly busy = signal(false);
  readonly statusMsg = signal('');
  readonly assetKind = signal<'background' | 'character'>('background');
  readonly assetStyle = signal<'3d-pixar' | '2d-cartoon'>('3d-pixar');
  readonly assetPrompt = signal('Indian village temple courtyard at sunset with glowing torches and stone pillars');
  readonly designs = signal<{ file: string; label: string }[]>([]);
  readonly lipSyncSource = signal('');
  readonly voice = signal('hi-IN-MadhurNeural');
  readonly dialogue = signal('मैं झुकेगा नहीं साला!');
  readonly outputs = signal<ColabOutputItem[]>([]);
  readonly imageOutputs = computed(() => this.outputs().filter((o) => o.kind === 'image'));

  ngOnInit(): void {
    this.http.get<{ colabUrl: string; outputs: ColabOutputItem[] }>(`${this.colabBase}/config`).subscribe({
      next: (cfg) => {
        if (cfg.colabUrl) this.colabUrl.set(cfg.colabUrl);
        this.outputs.set(cfg.outputs ?? []);
      },
      error: () => {},
    });
    this.http.get<{ file: string; label: string }[]>(`${this.presetsBase}/character-designs`).subscribe({
      next: (list) => {
        this.designs.set(list);
        if (!this.lipSyncSource() && list.length > 0) this.lipSyncSource.set('designs:' + list[0].file);
      },
      error: () => {},
    });
  }

  downloadWorker(): void {
    window.open(`${this.colabBase}/notebook`, '_blank');
    this.statusMsg.set('✓ Downloaded AnimStudio_Colab_Pro_GPU_Server.ipynb — open in Colab on T4/L4 GPU, Run All, and paste the URL (auto-stops after 10m idle).');
  }

  connect(): void {
    const url = this.colabUrl().trim();
    if (!url) return;
    this.busy.set(true);
    this.http.post<{ connected: boolean; health?: { gpu?: string; vramGb?: number } }>(`${this.colabBase}/connect`, { url }).subscribe({
      next: (res) => {
        this.busy.set(false);
        const gpu = res.health?.gpu ?? 'Colab GPU';
        const vram = res.health?.vramGb ? ` (${res.health.vramGb} GB)` : '';
        this.gpuLabel.set(`${gpu}${vram}`);
        this.statusMsg.set(`✓ Connected to ${gpu}${vram}. Click "🛑 Stop Colab GPU" when done so 0 idle credits are used.`);
      },
      error: (err) => {
        this.busy.set(false);
        this.gpuLabel.set('');
        this.statusMsg.set(err?.error?.error ?? 'Could not reach Colab GPU server — make sure Cell 2 is running in Colab.');
      },
    });
  }

  stopColab(): void {
    this.busy.set(true);
    this.http.post<{ message: string }>(`${this.colabBase}/shutdown`, {}).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.gpuLabel.set('');
        this.colabUrl.set('');
        this.statusMsg.set(`✓ ${res.message}`);
      },
      error: () => {
        this.busy.set(false);
        this.gpuLabel.set('');
        this.statusMsg.set('✓ Disconnected locally. Remember to click "Disconnect and delete runtime" in Colab.');
      },
    });
  }

  generateAsset(): void {
    const prompt = this.assetPrompt().trim();
    if (!prompt) return;
    this.busy.set(true);
    this.statusMsg.set(`Generating ${this.assetKind() === 'background' ? '16:9 cartoon background' : 'character sheet'} on Colab GPU…`);
    this.http.post<ColabOutputItem>(`${this.colabBase}/generate-asset`, {
      kind: this.assetKind(),
      style: this.assetStyle(),
      prompt,
    }).subscribe({
      next: (out) => {
        this.busy.set(false);
        this.outputs.update((list) => [out, ...list]);
        this.statusMsg.set(`✓ Ready: ${out.file} (${out.sizeKb} KB) — download or click "Import artwork pack" in Script above!`);
      },
      error: (err) => {
        this.busy.set(false);
        this.statusMsg.set(err?.error?.error ?? 'Connect your Colab Pro GPU URL first.');
      },
    });
  }

  generateLipSync(): void {
    const src = this.lipSyncSource();
    const dialogue = this.dialogue().trim();
    if (!src || !dialogue) return;
    const [sourceBucket, sourceFile] = src.split(':');
    this.busy.set(true);
    this.statusMsg.set('Rendering 1080p Hindi talking clip on Colab GPU…');
    this.http.post<ColabOutputItem & { durationSec?: number }>(`${this.colabBase}/lip-sync`, {
      sourceBucket,
      sourceFile,
      dialogue,
      voice: this.voice(),
    }).subscribe({
      next: (out) => {
        this.busy.set(false);
        this.outputs.update((list) => [out, ...list]);
        this.statusMsg.set(`✓ 1080p talking clip ready: ${out.file} (${out.durationSec ?? ''}s)!`);
      },
      error: (err) => {
        this.busy.set(false);
        this.statusMsg.set(err?.error?.error ?? 'Connect your Colab Pro GPU URL first.');
      },
    });
  }

  upscale(fileName: string): void {
    this.busy.set(true);
    this.statusMsg.set(`Upscaling ${fileName} to 2× HD on Colab GPU…`);
    this.http.post<ColabOutputItem>(`${this.colabBase}/upscale`, { fileName, scale: 2 }).subscribe({
      next: (out) => {
        this.busy.set(false);
        this.outputs.update((list) => [out, ...list]);
        this.statusMsg.set(`✓ Upscaled to 2× HD: ${out.file} (${out.sizeKb} KB)!`);
      },
      error: (err) => {
        this.busy.set(false);
        this.statusMsg.set(err?.error?.error ?? 'Upscale failed.');
      },
    });
  }
}
