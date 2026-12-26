import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AiLabNavComponent } from '../../shared/ui/ai-lab-nav.component';
import {
  OmniSwapEnvStatus,
  OmniSwapJob,
  OmniSwapService,
} from '../../core/services/omni-swap.service';

@Component({
  selector: 'app-omni-swap',
  imports: [CommonModule, FormsModule, AiLabNavComponent],
  templateUrl: './omni-swap.component.html',
  styleUrl: './omni-swap.component.css',
})
export class OmniSwapComponent implements OnInit, OnDestroy {
  private readonly api = inject(OmniSwapService);
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  protected readonly envStatus = signal<OmniSwapEnvStatus | null>(null);
  protected readonly jobs = signal<OmniSwapJob[]>([]);
  protected readonly selectedJob = signal<OmniSwapJob | null>(null);
  protected readonly submitting = signal(false);
  protected readonly errorMsg = signal<string | null>(null);

  protected inputMode: 'url' | 'file' = 'url';
  protected sourceUrl = '';
  protected title = '';
  protected selectedFile: File | null = null;
  protected refPrompt1 = '';
  protected refPrompt2 = '';
  protected swapPrompt =
    'Replace the main characters with the characters from the reference images. Keep the exact motion, poses, camera movement, and timing. Keep everything else the same.';
  protected backgroundPrompt = '';
  protected aspectRatio = 'auto';
  protected chunkSeconds = 12;
  protected concurrency = 3;
  protected cropTextBars = true;
  protected thumbTopText = '';
  protected thumbBottomText = '';

  ngOnInit(): void {
    this.api.getStatus().subscribe({
      next: (s) => this.envStatus.set(s),
      error: () => this.envStatus.set(null),
    });
    this.refreshJobs();
    this.pollTimer = setInterval(() => this.pollActiveJobs(), 3000);
  }

  ngOnDestroy(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] ?? null;
    if (this.selectedFile && !this.title) {
      this.title = this.selectedFile.name.replace(/\.[^.]+$/, '');
    }
  }

  protected applyPreset(kind: 'thor-doom' | 'hanuman-makardhwaj'): void {
    if (kind === 'thor-doom') {
      this.refPrompt1 =
        'Original fictional Norse thunder warrior in dark steel armor with blue lightning runes, winged silver helmet, braided blond beard, and crimson cape. Realistic live-action photo, plain gray background, no text.';
      this.refPrompt2 =
        'Armored royal sorcerer-knight in a dark emerald green hooded cloak over brushed silver plate armor and a metallic silver faceplate mask. Realistic live-action photo, plain gray background, no text.';
      this.swapPrompt =
        'Replace the person on the right with the character in the first image. Replace the person on the left with the character in the second image. Keep the exact motion, poses, and timing.';
      this.backgroundPrompt =
        'Empty ultra-modern high-tech glass command room overlooking a twilight city skyline with a glowing cyan holographic display wall and reflective dark marble floor. No text, no people.';
      this.thumbTopText = 'THOR vs DOOM';
      this.thumbBottomText = 'HOMEWORK WHERE?!';
    } else {
      this.refPrompt1 =
        'Radiant hand-painted anime Lord Hanuman with jeweled golden crown, sacred orange tilak, muscular golden-bronze physique, flowing saffron scarf, rudraksha beads, and glowing golden gada mace against pale mountain sky. No text.';
      this.refPrompt2 =
        'Hand-painted anime Makardhwaj, half vanara warrior and half makara dragon guardian with emerald-teal scales, dragon shoulder armor, golden headband crown, massive scaled tail, and blue-rune battle staff against mountain sky. No text.';
      this.swapPrompt =
        'Reimagine this animated mountain battle with crisp painted anime detail: replace the orange warrior with the golden-crowned deity in the first image, and the dark opponent with the emerald-scaled dragon-tailed warrior in the second image.';
      this.backgroundPrompt = '';
      this.thumbTopText = 'HANUMAN VS MAKARDHWAJ';
      this.thumbBottomText = 'FATHER VS SON! EPIC CLASH';
    }
  }

  protected startJob(): void {
    this.errorMsg.set(null);
    const refPrompts = [this.refPrompt1, this.refPrompt2]
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    if (this.inputMode === 'url' && !this.sourceUrl.trim()) {
      this.errorMsg.set('Paste a YouTube URL first.');
      return;
    }
    if (this.inputMode === 'file' && !this.selectedFile) {
      this.errorMsg.set('Select an MP4 video file first.');
      return;
    }

    const common = {
      title: this.title.trim() || undefined,
      referencePrompts: refPrompts,
      swapPrompt: this.swapPrompt.trim() || undefined,
      backgroundPrompt: this.backgroundPrompt.trim() || undefined,
      aspectRatio: this.aspectRatio,
      chunkSeconds: this.chunkSeconds,
      concurrency: this.concurrency,
      cropTextBars: this.cropTextBars,
      thumbTopText: this.thumbTopText.trim() || undefined,
      thumbBottomText: this.thumbBottomText.trim() || undefined,
    };

    this.submitting.set(true);
    const obs =
      this.inputMode === 'url'
        ? this.api.startFromUrl({ sourceUrl: this.sourceUrl.trim(), ...common })
        : this.api.startFromUpload(this.selectedFile!, common);

    obs.subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.refreshJobs(res.jobId);
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMsg.set(err?.error?.message ?? 'Failed to start Omni Video Swap job.');
      },
    });
  }

  protected selectJob(job: OmniSwapJob): void {
    this.selectedJob.set(job);
  }

  protected mediaUrl(jobId: string, fileName: string): string {
    return this.api.mediaUrl(jobId, fileName);
  }

  protected isActive(stage: string): boolean {
    return stage !== 'done' && stage !== 'failed';
  }

  private refreshJobs(selectId?: string): void {
    this.api.listJobs().subscribe({
      next: (list) => {
        this.jobs.set(list);
        if (selectId) {
          const found = list.find((j) => j.jobId === selectId);
          if (found) this.selectedJob.set(found);
        } else if (!this.selectedJob() && list.length > 0) {
          this.selectedJob.set(list[0]);
        } else if (this.selectedJob()) {
          const updated = list.find((j) => j.jobId === this.selectedJob()!.jobId);
          if (updated) this.selectedJob.set(updated);
        }
      },
    });
  }

  private pollActiveJobs(): void {
    const hasActive = this.jobs().some((j) => this.isActive(j.stage));
    if (hasActive) {
      this.refreshJobs();
    }
  }
}
