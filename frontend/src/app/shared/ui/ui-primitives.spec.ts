import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { UiMarksService } from '../../core/services/ui-marks.service';
import { UiFilterBarComponent } from './filter-bar.component';
import { UiPaginationComponent } from './pagination.component';

describe('UiMarksService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('toggles stars and persists across instances', () => {
    const svc = TestBed.inject(UiMarksService);
    expect(svc.isStarred('scenes', 's1')).toBe(false);
    expect(svc.toggleStar('scenes', 's1')).toBe(true);
    expect(svc.isStarred('scenes', 's1')).toBe(true);
    expect(svc.starredCount('scenes')).toBe(1);
    expect(svc.hasAnyMark('scenes', 's1')).toBe(true);

    const fresh = new UiMarksService();
    expect(fresh.isStarred('scenes', 's1')).toBe(true);
    expect(fresh.starredCount('scenes')).toBe(1);
  });

  it('cycles workflow marks through ready -> review -> priority -> done -> null', () => {
    const svc = TestBed.inject(UiMarksService);
    expect(svc.cycleMark('projects', 'p1')).toBe('ready');
    expect(svc.cycleMark('projects', 'p1')).toBe('review');
    expect(svc.cycleMark('projects', 'p1')).toBe('priority');
    expect(svc.cycleMark('projects', 'p1')).toBe('done');
    expect(svc.cycleMark('projects', 'p1')).toBeNull();
    expect(svc.markedCount('projects')).toBe(0);
  });

  it('counts distinct items when an item is both starred and workflow-marked', () => {
    const svc = TestBed.inject(UiMarksService);
    svc.setStarred('assets', 'a1', true);
    svc.setMark('assets', 'a1', 'priority');
    svc.setMark('assets', 'a2', 'ready');
    expect(svc.markedCount('assets')).toBe(2);
    expect(svc.starredCount('assets')).toBe(1);

    svc.clearScope('assets');
    expect(svc.markedCount('assets')).toBe(0);
  });
});

describe('UiPaginationComponent', () => {
  it('generates unique keys when both left and right ellipses appear', () => {
    const fixture = TestBed.createComponent(UiPaginationComponent);
    fixture.componentRef.setInput('page', 6);
    fixture.componentRef.setInput('pageSize', 10);
    fixture.componentRef.setInput('total', 120);
    fixture.detectChanges();

    const tokens = fixture.componentInstance.tokens();
    const keys = tokens.map((t) => t.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(tokens.filter((t) => t.kind === 'ellipsis').length).toBe(2);
  });

  it('emits page changes within valid bounds', () => {
    const fixture = TestBed.createComponent(UiPaginationComponent);
    fixture.componentRef.setInput('page', 2);
    fixture.componentRef.setInput('pageSize', 12);
    fixture.componentRef.setInput('total', 40);
    const emitted: number[] = [];
    fixture.componentInstance.pageChange.subscribe((p) => emitted.push(p));
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const page3Btn = host.querySelector('button[aria-label="Page 3"]') as HTMLButtonElement | null;
    const page2Btn = host.querySelector('button[aria-label="Page 2"]') as HTMLButtonElement | null;
    expect(page3Btn).not.toBeNull();
    page3Btn?.click();
    page2Btn?.click();
    expect(emitted).toEqual([3]);
  });
});

describe('UiFilterBarComponent', () => {
  it('renders search input and emits clearFilters when active', () => {
    const fixture = TestBed.createComponent(UiFilterBarComponent);
    fixture.componentRef.setInput('query', 'hanuman');
    fixture.componentRef.setInput('shownCount', 3);
    fixture.componentRef.setInput('totalCount', 10);
    fixture.componentRef.setInput('itemLabel', 'scenes');
    let cleared = 0;
    fixture.componentInstance.clearFilters.subscribe(() => {
      cleared += 1;
    });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('3');
    expect(text).toContain('10');
    const clearBtn = (fixture.nativeElement as HTMLElement).querySelector(
      '.ui-fb-reset',
    ) as HTMLButtonElement | null;
    expect(clearBtn).not.toBeNull();
    clearBtn?.click();
    expect(cleared).toBe(1);
  });
});
