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
  it('/memes opens the effects library on reactions', async () => {
    const url = await landsOn('/memes', [route('memes'), { path: 'effects', component: PageStub }]);
    expect(url).toBe('/effects?show=reactions');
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
});
