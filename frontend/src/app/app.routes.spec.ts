import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Route, Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from './app.routes';

@Component({ template: '' })
class PageStub {}

/** One of the app's real routes, found by path (children searched too). */
function route(path: string, list: Route[] = routes): Route {
  for (const r of list) {
    if (r.path === path) return r;
    const child = r.children ? findIn(path, r.children) : undefined;
    if (child) return child;
  }
  throw new Error(`No route ${path}`);
}

function findIn(path: string, list: Route[]): Route | undefined {
  try {
    return route(path, list);
  } catch {
    return undefined;
  }
}

async function landsOn(url: string, config: Route[]): Promise<string> {
  TestBed.configureTestingModule({ providers: [provideRouter(config)] });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  return TestBed.inject(Router).url;
}

describe('old addresses of merged pages', () => {
  it('/memes opens Creative Vault Effects on reactions', async () => {
    const url = await landsOn('/memes', [route('memes'), { path: 'studio-vault', component: PageStub }]);
    expect(url).toBe('/studio-vault?tab=effects&show=reactions');
  });

  it('/effects opens Creative Vault on the effects tab', async () => {
    const url = await landsOn('/effects?show=reactions', [route('effects'), { path: 'studio-vault', component: PageStub }]);
    expect(url).toBe('/studio-vault?show=reactions&tab=effects');
  });

  it("a project's /prompt opens its import page with the AI helper", async () => {
    const url = await landsOn('/projects/p1/prompt', [
      { path: 'projects/:projectId', children: [route('prompt'), { path: 'import', component: PageStub }] },
    ]);
    expect(url).toBe('/projects/p1/import?mode=ai');
  });

  it('/comedy opens the Comedy studio inside Auto Post, keeping a sign-in return query', async () => {
    const url = await landsOn('/comedy?youtube=connected', [route('comedy'), { path: 'automation/comedy', component: PageStub }]);
    expect(url).toBe('/automation/comedy?youtube=connected');
  });

  it('the Comedy studio stays open to guests, unlike the rest of Auto Post', () => {
    expect(route('automation/comedy').canActivate).toBeUndefined();
    expect(route('automation').canActivate?.length).toBe(1);
  });

  it('protects admin logs and member-only pages with route guards', () => {
    expect(route('admin').canActivate?.length).toBe(1);
    expect(route('admin').canActivateChild?.length).toBe(1);
    expect(route('calendar').canActivate?.length).toBe(1);
    expect(route('calendar/links').canActivate?.length).toBe(1);
    expect(route('songs').canActivate?.length).toBe(1);
    expect(route('collab').canActivate?.length).toBe(1);
  });

  it('marks the OBS live quiz overlay as chromeless', () => {
    expect(route('live/quiz-overlay').data?.['chromeless']).toBe(true);
  });

  it("a project's /media-tools redirects to /tools preserving query params and projectId", async () => {
    const url = await landsOn('/projects/p1/media-tools?tab=chunker', [
      { path: 'projects/:projectId', children: [route('media-tools')] },
      { path: 'tools', component: PageStub },
    ]);
    expect(url).toBe('/tools?tab=chunker&projectId=p1');
  });

  it('/logs redirects inside the Admin console', async () => {
    const logsRoute = route('logs');
    expect(logsRoute.redirectTo).toBe('/admin/logs');
    // Angular refuses a guard on a redirect; the /admin route it lands on is guarded instead.
    expect(logsRoute.canActivate).toBeUndefined();
  });
});

describe('the route table', () => {
  it('is a configuration the Router accepts (it throws at app start otherwise)', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    expect(() => TestBed.inject(Router).resetConfig(routes)).not.toThrow();
  });
});
