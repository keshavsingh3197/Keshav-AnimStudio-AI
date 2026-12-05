import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../environments/environment';
import { EngineCapabilityInfo } from '../core/services/animate.service';
import { RenderEnginesService, isRenderEngine } from '../core/services/render-engines.service';
import { EnginePickerComponent } from './engine-picker.component';

const SERVER_ENGINES: EngineCapabilityInfo[] = [
  { engine: 'Auto', id: 'Auto', name: 'Auto', badge: 'Ready', description: 'Picks a ready engine.', isAvailable: true },
  { engine: 'Godot3D', id: 'Godot3D', name: 'Godot 3D', badge: 'Ready', description: 'Rich 3D.', isAvailable: true, isRecommended: true, isDefault: true },
  { engine: 'WebGl3D', id: 'WebGl3D', name: 'WebGL 3D', badge: 'Ready', description: 'Quick 3D.', isAvailable: true },
  { engine: 'CpuFast', id: 'CpuFast', name: 'Fast 2D', badge: 'Ready', description: 'Simple.', isAvailable: true },
  {
    engine: 'Unity3D', id: 'Unity3D', name: 'Unity 3D (experimental)', badge: 'Needs setup', description: 'Unity.',
    isAvailable: false, unavailableReason: 'Unity Editor is not installed on this computer.', setupHint: 'winget install Unity.UnityHub',
  },
];
const ENGINES_URL = `${environment.apiUrl}/api/animate/engines`;

describe('EnginePickerComponent', () => {
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [EnginePickerComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(EnginePickerComponent);
    for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
    backend.expectOne(ENGINES_URL).flush({ success: true, data: SERVER_ENGINES, errors: [] });
    fixture.detectChanges();
    return fixture;
  }

  function cards(el: HTMLElement): HTMLButtonElement[] {
    return Array.from(el.querySelectorAll<HTMLButtonElement>('.ep-card'));
  }

  it('shows every engine from the server, marks the recommended one, and says which need setup', () => {
    const el: HTMLElement = render().nativeElement;
    expect(cards(el).map((c) => c.querySelector('strong')!.textContent!.trim()))
      .toEqual(['Auto', 'Godot 3D', 'WebGL 3D', 'Fast 2D', 'Unity 3D (experimental)']);
    expect(cards(el)[1].querySelector('.ep-rec')?.textContent).toContain('Recommended');
    expect(cards(el)[4].querySelector('.ep-status')!.textContent!.trim()).toBe('Needs setup');
    expect(cards(el)[1].getAttribute('aria-checked')).toBe('true');
  });

  it('explains what to install for an engine that is not ready, and keeps the pick for this video only', () => {
    const fixture = render();
    const el: HTMLElement = fixture.nativeElement;
    cards(el)[4].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.value()).toBe('Unity3D');
    expect(el.querySelector('.ep-setup')!.textContent).toContain('Unity Editor is not installed');
    expect(el.querySelector('.ep-setup code')!.textContent).toBe('winget install Unity.UnityHub');
    expect(TestBed.inject(RenderEnginesService).defaultEngine()).toBe('Godot3D');
  });

  it('opens a fresh box on the default engine, but leaves a saved setting alone', () => {
    const fresh = render({ value: 'Auto' });
    expect(fresh.componentInstance.value()).toBe('Godot3D');

    const editor = TestBed.createComponent(EnginePickerComponent);
    editor.componentRef.setInput('openOnDefault', false);
    editor.componentRef.setInput('value', null);
    editor.detectChanges();
    expect(editor.componentInstance.value()).toBeNull();
    expect(editor.componentInstance.current()).toBe('Auto');
    expect(editor.nativeElement.querySelector('.ep-card.active strong').textContent.trim()).toBe('Auto');
  });

  it('keeps a card picked before the engine list arrives', () => {
    const fixture = TestBed.createComponent(EnginePickerComponent);
    fixture.detectChanges();
    fixture.componentInstance.pick('CpuFast');
    backend.expectOne(ENGINES_URL).flush({ success: true, data: SERVER_ENGINES, errors: [] });
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toBe('CpuFast');
  });

  it('saves a new default and marks it in the shared list', async () => {
    render();
    const svc = TestBed.inject(RenderEnginesService);
    const saving = svc.setDefault('CpuFast');
    const req = backend.expectOne(`${environment.apiUrl}/api/system/render-engine`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ engine: 'CpuFast' });
    req.flush({ success: true, data: 'CpuFast', errors: [] });
    await saving;
    expect(svc.defaultEngine()).toBe('CpuFast');
    expect(svc.engines().filter((e) => e.isDefault).map((e) => e.engine)).toEqual(['CpuFast']);
  });

  it('only accepts the five engine ids', () => {
    expect(isRenderEngine('Godot3D')).toBe(true);
    expect(isRenderEngine('godot')).toBe(false);
    expect(isRenderEngine(null)).toBe(false);
  });
});
