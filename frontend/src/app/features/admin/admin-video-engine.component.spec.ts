import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { EngineCapabilityInfo } from '../../core/services/animate.service';
import { AdminVideoEngineComponent } from './admin-video-engine.component';

const ENGINES: EngineCapabilityInfo[] = [
  { engine: 'Auto', id: 'Auto', name: 'Auto', badge: 'Ready', description: '', isAvailable: true },
  { engine: 'Godot3D', id: 'Godot3D', name: 'Godot 3D', badge: 'Ready', description: '', isAvailable: true, isDefault: true },
  { engine: 'CpuFast', id: 'CpuFast', name: 'Fast 2D', badge: 'Ready', description: '', isAvailable: true },
];

describe('AdminVideoEngineComponent', () => {
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AdminVideoEngineComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    // The UI-language service fetches its text bundle on start; this spec is not about that.
    backend.match((r) => r.url.includes('/api/i18n/bundle/'));
    backend.verify();
  });

  function open() {
    const fixture = TestBed.createComponent(AdminVideoEngineComponent);
    fixture.detectChanges();
    backend.expectOne(`${environment.apiUrl}/api/animate/engines`).flush({ success: true, data: ENGINES, errors: [] });
    fixture.detectChanges();
    return fixture;
  }

  const checked = (el: HTMLElement) => el.querySelector('.ep-card[aria-checked="true"] strong')?.textContent?.trim();

  it('shows the saved default as chosen', () => {
    expect(checked(open().nativeElement)).toBe('Godot 3D');
  });

  it('saves a picked card as the new default', async () => {
    const fixture = open();
    const saving = fixture.componentInstance.save('CpuFast');
    backend.expectOne(`${environment.apiUrl}/api/system/render-engine`).flush({ success: true, data: 'CpuFast', errors: [] });
    await saving;
    fixture.detectChanges();
    expect(checked(fixture.nativeElement)).toBe('Fast 2D');
    expect(fixture.nativeElement.querySelector('.ve-status').textContent).toContain('New videos now start with Fast 2D');
  });

  it('goes back to the saved default when saving fails', async () => {
    const fixture = open();
    const saving = fixture.componentInstance.save('CpuFast');
    backend.expectOne(`${environment.apiUrl}/api/system/render-engine`)
      .flush({ success: false, message: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });
    await saving;
    fixture.detectChanges();
    expect(checked(fixture.nativeElement)).toBe('Godot 3D');
    expect(fixture.nativeElement.querySelector('.ve-error')).not.toBeNull();
  });
});
