import { Component, computed, effect, inject, model, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { Router, RouterLink } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ApiService } from '../core/services/api.service';
import { AuthService } from '../core/services/auth.service';
import { Project, BrandChannel, HubPreset, HubQuickStart, HubTemplate, StorageSummary, WatermarkBody, DEFAULT_BRAND_CHANNEL, formatBytes } from '../core/models/api.models';
import { StatusService } from '../core/services/status.service';
import { FileDropDirective } from '../shared/file-drop.directive';
import { optimizeThumbnailImage } from '../core/utils/image-utils';
import { WatermarkPreviewComponent } from '../shared/watermark-preview.component';
import { ChannelPickerComponent } from '../shared/channel-picker.component';
import { LoadingStateComponent } from '../shared/loading-state.component';

@Component({
  selector: 'app-project-hub-modal',
  standalone: true,
  imports: [DatePipe, DecimalPipe, FileDropDirective, RouterLink, WatermarkPreviewComponent, ChannelPickerComponent, LoadingStateComponent],
  template: `
    @if (isOpen()) {
      <div class="modal-backdrop" (click)="close()" (keydown.escape)="close()" tabindex="0" style="position: fixed; inset: 0; background: rgba(0,0,0,0.7); z-index: 9999; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(4px);">
        <div class="fe-panel hub-modal" (click)="$event.stopPropagation()">
          
          <div class="hub-header">
            <h2 style="margin: 0; font-size: 1.25rem; display: flex; align-items: center; gap: 8px;">
              <span>🎬</span> Project Hub
            </h2>
            <div style="display: flex; gap: 1rem; align-items: center;">
              
              
              @if (storage(); as s) {
                @if (auth.isAdmin()) {
                  <a class="storage-bar" routerLink="/admin/storage" (click)="close()"
                     [class.warn]="storagePercent() >= 85" [class.full]="storagePercent() >= 100"
                     [title]="storageTitle()">
                    @if (s.isMeasurable) {
                      <div class="storage-track">
                        <div class="storage-fill" [style.width.%]="Math.min(100, storagePercent())"></div>
                      </div>
                      <span class="storage-text">
                        {{ bytes(s.usedBytes) }}@if (s.capacityBytes) { / {{ bytes(s.capacityBytes) }} }
                      </span>
                    } @else {
                      <span class="storage-text">{{ s.provider }} storage</span>
                    }
                  </a>
                } @else {
                  <div class="storage-bar"
                     [class.warn]="storagePercent() >= 85" [class.full]="storagePercent() >= 100"
                     [title]="storageTitle()">
                    @if (s.isMeasurable) {
                      <div class="storage-track">
                        <div class="storage-fill" [style.width.%]="Math.min(100, storagePercent())"></div>
                      </div>
                      <span class="storage-text">
                        {{ bytes(s.usedBytes) }}@if (s.capacityBytes) { / {{ bytes(s.capacityBytes) }} }
                      </span>
                    } @else {
                      <span class="storage-text">{{ s.provider }} storage</span>
                    }
                  </div>
                }
              }
              <button class="icon close-btn" type="button" (click)="close()">&times;</button>
            </div>
          </div>

          <div class="hub-body">
            <!-- Left Side: Project List -->
            <div class="hub-list-section">
              <div class="list-controls">
                <div style="display: flex; gap: 8px;">
                  <input #searchBox type="text" placeholder="Search projects..." class="search-input" (input)="searchQuery.set(searchBox.value)" style="flex:1" />
                  <button class="secondary" (click)="importProject()" title="Import Project (.zip, .xml)">📥 Import</button>
                </div>
                <div class="filters">
                  <button [class.active]="activeFilter() === 'All'" (click)="activeFilter.set('All')">All</button>
                  <button [class.active]="activeFilter() === '9:16'" (click)="activeFilter.set('9:16')">9:16 Shorts</button>
                  <button [class.active]="activeFilter() === '16:9'" (click)="activeFilter.set('16:9')">16:9 Landscape</button>
                  <button [class.active]="activeFilter() === 'Drafts'" (click)="activeFilter.set('Drafts')">Drafts</button>
                </div>
                
                <div class="sort-view-controls">
                  @if (selectedIds().size > 0) {
                    <div class="bulk-actions">
                      <span class="muted" style="font-size:0.8rem; margin-right:8px;">{{ selectedIds().size }} selected</span>
                      <button (click)="bulkExport()">Export All</button>
                      <button (click)="bulkArchive()">Archive</button>
                      <button class="danger" (click)="bulkDelete()">Delete</button>
                    </div>
                  } @else {
                    <select #sortSelect (change)="activeSort.set($any(sortSelect.value))" class="sort-select">
                      <option value="recent">Recently Opened</option>
                      <option value="created">Date Created</option>
                      <option value="alpha">Alphabetical</option>
                    </select>
                  }
                  
                  <div style="flex:1"></div>
                  <button class="icon" [class.active]="viewMode() === 'list'" (click)="viewMode.set('list')">📄</button>
                  <button class="icon" [class.active]="viewMode() === 'grid'" (click)="viewMode.set('grid')">🔲</button>
                </div>
              </div>

              <div class="projects-container" [class.grid-view]="viewMode() === 'grid'">
                @if (loadingProjects() && projects().length === 0) {
                  <app-loading-state mode="list" [count]="4" [compact]="true" title="Loading studio projects…" />
                } @else if (filteredProjects().length === 0) {
                  <div class="empty-state">No projects found.</div>
                }
                @for (p of filteredProjects(); track p.id) {
                  <div class="project-card" [class.selected]="selectedIds().has(p.id)" tabindex="0" (keydown.enter)="openProject(p.id)" (click)="openProject(p.id)">
                    
                    <input type="checkbox" class="card-checkbox" [checked]="selectedIds().has(p.id)" (click)="toggleSelect($event, p)" />
                    
                    <button class="icon card-pin" [class.active]="pinnedIds().has(p.id)" (click)="togglePin($event, p)" title="Pin Project">
                      {{ pinnedIds().has(p.id) ? '⭐' : '☆' }}
                    </button>

                    <!-- Make sure aspect ratio is respected in grid view -->
                    <div class="thumb-preview" [style.aspect-ratio]="viewMode() === 'grid' ? (p.width + '/' + p.height) : '16/9'"
                         appFileDrop="image/*" (filesDropped)="setThumbnail($event[0], p)">
                       @if (getCustomThumb(p.id); as customThumb) {
                         <img [src]="customThumb" loading="lazy" decoding="async" style="width:100%; height:100%; object-fit:cover; border-radius:4px;" />
                       } @else {
                         <div class="thumb-placeholder" [style.background]="getThumbColor(p.id)"></div>
                       }
                       <span class="dur-badge">{{ (p.fps * 10) / 30 | number:'1.0-0' }}:00</span>
                       
                       <label class="upload-thumb-btn" (click)="$event.stopPropagation()" title="Upload Thumbnail">
                         📷
                         <input type="file" accept="image/*" style="display:none" (change)="onUploadThumbnail($event, p)" />
                       </label>
                    </div>

                    <div class="project-info">
                      <div class="p-title">{{ p.name }}</div>
                      <div class="p-meta">
                        {{ p.width }}&times;{{ p.height }} &bull; {{ p.fps }}fps
                        @if (p.subProjectCount) {
                          &bull; {{ p.subProjectCount }} sub-project{{ p.subProjectCount > 1 ? 's' : '' }}
                        }
                      </div>
                      <div class="p-time">Edited {{ p.updatedAt | date:'mediumDate' }}</div>
                    </div>
                    <div class="project-actions" (click)="$event.stopPropagation()">
                      <button class="icon menu-btn">⋮</button>
                      <div class="context-menu">
                        <button (click)="renameProject(p)">Rename</button>
                        <button (click)="duplicateProject(p)">Duplicate</button>
                        <button (click)="exportProject(p)">Export Data</button>
                        <button (click)="versionHistory(p)">Version History</button>
                        <button class="danger" (click)="deleteProject(p)">Delete</button>
                      </div>
                    </div>
                  </div>
                }
              </div>
            </div>

            <!-- Right Side: Create New -->
            <div class="hub-create-section">
              <h3>Create New Project</h3>
              
              <div class="creation-tabs">
                <button [class.active]="creationTab() === 'blank'" (click)="creationTab.set('blank')">Blank</button>
                <button [class.active]="creationTab() === 'template'" (click)="creationTab.set('template')">Templates</button>
              </div>

              <div class="hub-create-content">
                @if (creationTab() === 'blank') {
                  
                  
                  <div class="ai-quick-starts">
                    @for (qs of hubQuickStarts(); track qs.id) {
                      <button class="ai-btn" (click)="quickStart(qs.id)" [title]="qs.tooltip">{{ qs.icon }} {{ qs.label }}</button>
                    }
                  </div>

                  <div class="form-group" style="margin-top:1rem">
                    <label>Project Name</label>
                    <input #newName type="text" placeholder="My Awesome Video" [value]="newProjectName()" (input)="newProjectName.set(newName.value)" />
                  </div>

                  <div class="form-group">
                    <label>Format / Aspect Ratio</label>
                    <div class="preset-grid">
                      @for (preset of presets(); track preset.label) {
                        <div class="preset-card" [class.active]="selectedPreset() === preset" (click)="selectedPreset.set(preset)">
                          <div class="aspect-box-container">
                            <div class="aspect-box" [style.aspect-ratio]="preset.width + '/' + preset.height"></div>
                          </div>
                          <span class="preset-label">{{ preset.label }}</span>
                        </div>
                      }
                    </div>
                  </div>

                  @if (channels().length > 1) {
                    <div class="form-group">
                      <label>Channel &amp; watermark</label>
                      <!-- Chips for a handful of channels; past that, a searchable picker. -->
                      @if (channels().length <= 6) {
                        <div class="channel-chips">
                          @for (c of channels(); track c.id) {
                            <button type="button" class="channel-chip" [class.active]="selectedChannelId() === c.id"
                                    (click)="selectedChannelId.set(c.id)">
                              {{ c.name }}
                              <small>{{ watermarkSummary(c) }}</small>
                            </button>
                          }
                        </div>
                      } @else {
                        <app-channel-picker [channels]="channels()" [selectedId]="selectedChannelId()"
                                            (selectedIdChange)="selectedChannelId.set($event)" />
                      }
                      <div class="mark-mode">
                        <button type="button" [class.active]="!noWatermark()" (click)="noWatermark.set(false)">Channel watermark</button>
                        <button type="button" [class.active]="noWatermark()" (click)="noWatermark.set(true)">No watermark</button>
                      </div>
                      <div class="mark-preview">
                        <app-watermark-preview
                          [watermark]="previewWatermark()"
                          [width]="selectedPreset()?.width ?? 1920"
                          [height]="selectedPreset()?.height ?? 1080"
                          [logoUrl]="previewLogoUrl()"
                          [boxHeight]="128" />
                        <p class="mark-hint">
                          Exactly where the export draws it. The end card comes from the same channel;
                          both can be changed per project later@if (auth.isAdmin()) {, or for every project in
                          <a routerLink="/admin/branding/watermark" (click)="close()">Settings › Watermark</a>}.
                        </p>
                      </div>
                    </div>
                  }

                } @else {
                  <div class="templates-grid">
                    @for (t of hubTemplates(); track t.id) {
                      <div class="rich-template-card" (click)="selectTemplate(t.name)">
                        <div class="template-visual">
                          <div class="wireframe {{ t.wireframeClass }}"></div>
                          <div class="template-hover-btn">Preview</div>
                        </div>
                        <div class="template-meta">
                          <h4>{{ t.name }}</h4>
                          @for (tag of t.tags; track tag) {
                            <span class="template-tag">{{ tag }}</span>
                          }
                        </div>
                      </div>
                    }
                  </div>
                }
              </div>

              <!-- Fixed Footer CTA -->
              <div class="hub-create-footer">
                <button class="primary create-btn" (click)="createAndOpen()">
                  {{ creationTab() === 'template' ? 'Start with Template' : 'Create Project' }}
                </button>
              </div>

            </div>
        </div>
      </div>
      </div>
    }
  `,
  styles: [`
    .hub-modal {
      width: 1040px;
      max-width: 95vw;
      background: var(--surface);
      border: 1px solid var(--border-bright);
      border-radius: 16px;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.06);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      outline: none;
    }
    .hub-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 1.4rem;
      border-bottom: 1px solid var(--border);
      background: linear-gradient(180deg, var(--surface-2) 0%, var(--surface) 100%);
    }
    .storage-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      padding: 5px 10px;
      border-radius: 99px;
      transition: border-color 0.15s ease;
    }
    .storage-bar:hover {
      border-color: var(--brand);
    }
    .storage-track {
      width: 64px;
      height: 6px;
      background: var(--bg);
      border-radius: 99px;
      overflow: hidden;
    }
    .storage-fill { height: 100%; background: linear-gradient(90deg, var(--brand-dim), var(--brand)); }
    .storage-text { font-size: 0.72rem; font-weight: 600; color: var(--text-dim); white-space: nowrap; }

    .cloud-indicator {
      font-size: 0.75rem;
      background: color-mix(in srgb, var(--brand) 15%, transparent);
      color: var(--brand-glow);
      padding: 4px 8px;
      border-radius: 99px;
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .close-btn {
      width: 2rem;
      height: 2rem;
      padding: 0;
      font-size: 1.25rem;
      cursor: pointer;
      color: var(--muted);
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 8px;
    }
    .close-btn:hover {
      color: var(--text);
      border-color: var(--border-bright);
      background: var(--surface-3);
    }
    .hub-body {
      display: flex;
      height: min(600px, 78vh);
    }
    @media (max-width: 820px) {
      .hub-body {
        flex-direction: column;
        height: 85vh;
      }
    }
    .hub-list-section {
      flex: 6;
      min-width: 0;
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      background: var(--bg);
    }
    .list-controls {
      padding: 1rem 1.15rem;
      display: flex;
      flex-direction: column;
      gap: 10px;
      border-bottom: 1px solid var(--border);
      background: color-mix(in srgb, var(--surface) 92%, transparent);
    }
    .search-input {
      padding: 8px 12px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 8px;
      color: var(--text);
    }
    .filters, .sort-view-controls {
      display: flex;
      gap: 6px;
      align-items: center;
      flex-wrap: wrap;
    }
    .filters button {
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--muted);
      border-radius: 99px;
      padding: 4px 12px;
      font-size: 0.76rem;
      font-weight: 600;
      cursor: pointer;
      box-shadow: none;
    }
    .filters button:hover {
      color: var(--text);
      border-color: var(--border-bright);
    }
    .filters button.active {
      background: linear-gradient(135deg, var(--brand) 0%, var(--brand-dim) 100%);
      color: #fff;
      border-color: var(--ov-5);
      box-shadow: 0 2px 8px rgba(61, 98, 230, 0.3);
    }
    .bulk-actions {
      display: flex;
      gap: 6px;
      align-items: center;
    }
    .bulk-actions button {
      font-size: 0.75rem;
      padding: 4px 9px;
    }
    .sort-select {
      background: var(--surface-2);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 7px;
      padding: 5px 10px;
      font-size: 0.78rem;
      width: auto;
      outline: none;
    }
    .projects-container {
      flex: 1;
      overflow-y: auto;
      padding: 1rem 1.15rem;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .projects-container.grid-view {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(185px, 1fr));
      gap: 12px;
      align-items: start;
    }
    .project-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 9px 11px;
      border-radius: 10px;
      background: color-mix(in srgb, var(--surface) 70%, transparent);
      border: 1px solid var(--border);
      cursor: pointer;
      transition: transform 0.16s ease, background 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
      position: relative;
    }
    .project-card:hover, .project-card:focus {
      background: var(--surface-2);
      border-color: color-mix(in srgb, var(--brand) 55%, var(--border));
      transform: translateY(-1px);
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
      outline: none;
    }
    .project-card.selected {
      border-color: var(--brand);
      background: color-mix(in srgb, var(--brand) 12%, var(--surface-2));
    }

    .card-checkbox {
      position: absolute;
      top: 8px;
      left: 8px;
      z-index: 10;
      cursor: pointer;
      opacity: 0;
      transition: opacity 0.2s;
    }
    .project-card:hover .card-checkbox, .card-checkbox:checked, .project-card.selected .card-checkbox {
      opacity: 1;
    }

    .card-pin {
      position: absolute;
      top: 8px;
      right: 32px;
      z-index: 10;
      cursor: pointer;
      opacity: 0;
      color: rgba(255, 255, 255, 0.62);
      background: rgba(0,0,0,0.65);
      border: none;
      border-radius: 6px;
      padding: 4px;
    }
    .project-card:hover .card-pin, .card-pin.active {
      opacity: 1;
    }
    .card-pin.active { color: var(--c-orange); }

    .projects-container.grid-view .project-card {
      flex-direction: column;
      align-items: stretch;
      padding: 12px;
      background: var(--surface);
      border: 1px solid var(--border);
    }
    .thumb-preview {
      width: 84px;
      height: 48px;
      border-radius: 6px;
      border: 1px solid var(--border);
      overflow: hidden;
      flex-shrink: 0;
      position: relative;
    }
    .projects-container.grid-view .thumb-preview {
      width: 100%;
      height: auto;
      max-height: 200px;
      background: #000;
    }
    .thumb-placeholder {
      width: 100%;
      height: 100%;
      position: relative;
      background: linear-gradient(135deg, var(--surface-elevated), var(--surface-2));
    }
    .dur-badge {
      position: absolute;
      bottom: 3px;
      right: 3px;
      background: color-mix(in srgb, var(--bg) 85%, transparent);
      color: var(--text);
      font-size: 0.62rem;
      font-family: ui-monospace, monospace;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: 4px;
    }
    .upload-thumb-btn {
      position: absolute;
      top: 4px;
      left: 32px;
      background: rgba(0,0,0,0.65);
      border-radius: 4px;
      padding: 4px;
      font-size: 0.8rem;
      cursor: pointer;
      opacity: 0;
      transition: opacity 0.2s;
      z-index: 10;
    }
    .thumb-preview:hover .upload-thumb-btn {
      opacity: 1;
    }
    .project-info {
      flex: 1;
      min-width: 0;
    }
    .p-title {
      font-weight: 700;
      font-size: 0.9rem;
      color: var(--text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .p-meta {
      font-size: 0.72rem;
      color: var(--text-dim);
      font-family: ui-monospace, monospace;
      margin-top: 2px;
    }
    .p-time {
      font-size: 0.7rem;
      color: var(--muted);
      margin-top: 2px;
    }
    .project-actions {
      position: relative;
      align-self: center;
    }
    .projects-container.grid-view .project-actions {
      position: absolute;
      top: 8px;
      right: 8px;
    }
    .menu-btn {
      padding: 4px 6px;
      border-radius: 6px;
      color: var(--muted);
    }
    .project-card:hover .menu-btn { color: var(--text); }

    .context-menu {
      display: none;
      position: absolute;
      right: 0;
      top: 100%;
      background: var(--surface-2);
      border: 1px solid var(--border-bright);
      border-radius: 8px;
      padding: 4px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.6);
      z-index: 100;
      flex-direction: column;
      min-width: 148px;
    }
    .project-actions:hover .context-menu {
      display: flex;
    }
    .context-menu button {
      background: transparent;
      border: none;
      border-radius: 5px;
      padding: 7px 10px;
      text-align: left;
      justify-content: flex-start;
      color: var(--text);
      font-size: 0.8rem;
      cursor: pointer;
      box-shadow: none;
    }
    .context-menu button:hover { background: var(--surface-3); transform: none; box-shadow: none; }
    .context-menu button.danger { color: var(--err); }
    .context-menu button.danger:hover { background: rgba(244, 67, 80, 0.12); }

    .hub-create-section {
      flex: 4.3;
      min-width: 0;
      padding: 1.35rem;
      display: flex;
      flex-direction: column;
      background: var(--surface);
      overflow: hidden;
    }
    .hub-create-section h3 {
      margin: 0 0 0.85rem;
      font-size: 1.05rem;
      font-weight: 800;
    }
    .creation-tabs {
      display: flex;
      gap: 4px;
      padding: 3px;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 9px;
      margin-bottom: 1rem;
    }
    .creation-tabs button {
      flex: 1;
      padding: 6px;
      background: transparent;
      border: none;
      color: var(--muted);
      border-radius: 6px;
      font-size: 0.82rem;
      cursor: pointer;
      box-shadow: none;
    }
    .creation-tabs button.active {
      background: var(--surface-3);
      color: var(--text);
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
    }

    .hub-create-content {
      flex: 1;
      overflow-y: auto;
      padding-right: 4px;
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }
    .hub-create-content::-webkit-scrollbar { width: 4px; }
    .hub-create-content::-webkit-scrollbar-thumb { background: var(--border); border-radius: 4px; }

    .ai-quick-starts {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      padding-bottom: 4px;
    }
    .ai-btn {
      flex-shrink: 0;
      background: linear-gradient(180deg, var(--surface-2), var(--surface-3));
      border: 1px solid var(--border);
      color: var(--text);
      padding: 5px 11px;
      border-radius: 99px;
      font-size: 0.74rem;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 5px;
      box-shadow: none;
    }
    .ai-btn:hover { border-color: var(--brand); color: var(--text); }

    .form-group label {
      display: block;
      font-size: 0.74rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
      margin-bottom: 6px;
    }
    .form-group input {
      width: 100%;
      padding: 8px 10px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 7px;
      color: var(--text);
    }
    .preset-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 6px;
    }
    .preset-card {
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 8px 4px;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      transition: all 0.15s ease;
    }
    .preset-card:hover {
      border-color: var(--border-bright);
    }
    .preset-card.active {
      border-color: var(--brand);
      background: color-mix(in srgb, var(--brand) 14%, transparent);
      box-shadow: inset 0 0 0 1px rgba(108, 140, 255, 0.25);
    }
    .aspect-box-container {
      width: 26px;
      height: 26px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .aspect-box {
      background: var(--brand-dim);
      max-width: 100%;
      max-height: 100%;
      width: 100%;
      border-radius: 2px;
      border: 1px solid var(--ov-5);
    }
    .preset-label { font-size: 0.68rem; font-weight: 600; text-align: center; line-height: 1.2; }
    .channel-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .channel-chip {
      display: flex; flex-direction: column; align-items: flex-start; gap: 1px;
      padding: 6px 10px; border-radius: 8px; border: 1px solid var(--border);
      background: var(--bg); color: var(--text); font-size: 0.78rem; cursor: pointer;
      box-shadow: none;
    }
    .channel-chip small { color: var(--muted); font-size: 0.66rem; }
    .channel-chip.active { border-color: var(--brand); background: color-mix(in srgb, var(--brand) 14%, transparent); }
    .mark-mode { display: inline-flex; margin-top: 8px; border: 1px solid var(--border); border-radius: 7px; overflow: hidden; background: var(--bg); padding: 2px; gap: 2px; }
    .mark-mode button { background: transparent; border: none; border-radius: 5px; color: var(--muted); padding: 4px 10px; font-size: 0.75rem; cursor: pointer; box-shadow: none; }
    .mark-mode button.active { background: var(--brand); color: #fff; }
    .mark-preview { display: flex; gap: 12px; align-items: flex-start; margin-top: 10px; }
    .mark-hint { margin: 0; font-size: 0.72rem; color: var(--muted); line-height: 1.45; }
    .mark-hint a { color: var(--brand-bright, var(--brand)); }
    a.storage-bar { text-decoration: none; color: inherit; }
    .storage-bar.warn .storage-fill { background: #f59e0b; }
    .storage-bar.full .storage-fill { background: #ef4444; }

    .hub-create-footer {
      padding-top: 1rem;
      border-top: 1px solid var(--border);
      margin-top: auto;
    }
    .create-btn {
      width: 100%;
      padding: 10px;
      font-size: 0.94rem;
      font-weight: 700;
      background: linear-gradient(135deg, var(--brand) 0%, var(--brand-dim) 100%);
      color: #fff;
      border: 1px solid var(--ov-4);
      border-radius: 8px;
      cursor: pointer;
    }

    .templates-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .rich-template-card {
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 9px;
      overflow: hidden;
      cursor: pointer;
      transition: border-color 0.2s, transform 0.15s ease;
    }
    .rich-template-card:hover { border-color: var(--brand); transform: translateY(-2px); }
    .template-visual {
      height: 80px;
      background: var(--surface-2);
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .template-hover-btn {
      position: absolute;
      inset: 0;
      background: rgba(0,0,0,0.65);
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.8rem;
      font-weight: 600;
      opacity: 0;
      transition: opacity 0.2s;
    }
    .rich-template-card:hover .template-hover-btn { opacity: 1; }

    /* Mock Wireframes */
    .wireframe { border: 2px solid var(--muted); border-radius: 4px; }
    .wireframe.talking-head { width: 30px; height: 53px; position: relative; }
    .wireframe.talking-head::after { content: ''; position: absolute; bottom: 8px; left: 4px; right: 4px; height: 6px; background: var(--brand); border-radius: 2px; }
    .wireframe.cinematic { width: 60px; height: 34px; background: #000; }
    .wireframe.split-screen { width: 40px; height: 53px; border-top-width: 26px; }

    .template-meta { padding: 8px 10px; }
    .template-meta h4 { margin: 0 0 4px 0; font-size: 0.8rem; }
    .template-tag {
      font-size: 0.62rem;
      padding: 2px 6px;
      background: var(--surface-3);
      color: var(--text-dim);
      border-radius: 4px;
      display: inline-block;
      margin-right: 4px;
    }
    .empty-state {
      padding: 2.5rem 1.5rem;
      text-align: center;
      color: var(--muted);
      font-size: 0.88rem;
      border: 1px dashed var(--border-bright);
      border-radius: 10px;
    }
  `]
})
export class ProjectHubModalComponent {
  isOpen = model(false);
  
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly status = inject(StatusService);
  readonly auth = inject(AuthService);

  readonly projects = signal<Project[]>([]);
  readonly loadingProjects = signal(true);
  
  // Filters
  readonly searchQuery = signal('');
  readonly activeFilter = signal<'All' | '16:9' | '9:16' | 'Drafts'>('All');
  readonly activeSort = signal<'recent' | 'created' | 'alpha'>('recent');
  readonly viewMode = signal<'list' | 'grid'>('list');

  readonly hubTemplates = signal<HubTemplate[]>([]);
  readonly hubQuickStarts = signal<HubQuickStart[]>([]);
  readonly Math = Math;
  readonly bytes = formatBytes;

  /** Measured on the server; null until it answers, and the bar is then simply not shown. */
  readonly storage = signal<StorageSummary | null>(null);
  readonly storagePercent = computed(() => {
    const s = this.storage();
    return s?.capacityBytes ? (s.usedBytes / s.capacityBytes) * 100 : 0;
  });
  readonly storageTitle = computed(() => {
    const s = this.storage();
    if (!s) return '';
    if (!s.isMeasurable) return `${s.provider} storage: usage cannot be measured from here.`;
    const of = s.capacitySource === 'quota' ? 'of the quota set in Settings › Storage'
      : s.capacitySource === 'disk' ? 'of the drive (no quota set)' : '';
    return `${formatBytes(s.usedBytes)} used ${of}${s.capacityBytes ? ` - ${this.storagePercent().toFixed(0)}%` : ''}. Click to manage.`;
  });

  // Channel & watermark for the new project
  readonly channels = signal<BrandChannel[]>([]);
  readonly selectedChannelId = signal<string>(DEFAULT_BRAND_CHANNEL);
  readonly noWatermark = signal(false);
  readonly selectedChannel = computed(() =>
    this.channels().find((c) => c.id === this.selectedChannelId()) ?? null);
  readonly previewWatermark = computed<WatermarkBody | null>(() =>
    this.noWatermark() ? null : this.selectedChannel()?.watermark ?? null);
  readonly previewLogoUrl = computed(() =>
    this.previewWatermark()?.kind === 'Logo' ? this.api.globalLogoUrl(this.selectedChannelId()) : null);


  // Management State
  readonly selectedIds = signal<Set<string>>(new Set());
  readonly pinnedIds = computed(() => {
    return new Set(this.projects().filter(p => p.isPinned).map(p => p.id));
  });

  // Creation
  readonly creationTab = signal<'blank' | 'template'>('blank');
  readonly newProjectName = signal('');
  
  // Enhanced Presets: Replacing duplicate 16:9 with 4:5 Portrait
  readonly presets = signal<HubPreset[]>([]);
  readonly selectedPreset = signal<HubPreset | null>(null);

  readonly filteredProjects = computed(() => {
    let list = this.projects().filter(p => !p.parentProjectId);
    
    // Search
    const q = this.searchQuery().toLowerCase();
    if (q) {
      list = list.filter(p => p.name.toLowerCase().includes(q) || this.projects().some(sub => sub.parentProjectId === p.id && sub.name.toLowerCase().includes(q)));
    }
    
    // Tags
    const filter = this.activeFilter();
    if (filter === '16:9') list = list.filter(p => p.width > p.height);
    if (filter === '9:16') list = list.filter(p => p.height > p.width);
    if (filter === 'Drafts') list = list.filter(p => p.status === 'Draft' || p.status === 'Ready'); // Assuming Drafts
    
    // Sort
    const sort = this.activeSort();
    list.sort((a, b) => {
      const aPin = this.pinnedIds().has(a.id);
      const bPin = this.pinnedIds().has(b.id);
      if (aPin && !bPin) return -1;
      if (!aPin && bPin) return 1;

      if (sort === 'alpha') return a.name.localeCompare(b.name);
      if (sort === 'created') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
    
    return list;
  });

  constructor() {
    effect(() => {
      
      if (this.isOpen()) {
        this.loadingProjects.set(true);
        this.api.listProjects()
          .pipe(finalize(() => this.loadingProjects.set(false)))
          .subscribe({ next: p => this.projects.set(p), error: () => {} });
        this.api.storageSummary().subscribe({
          next: (s) => this.storage.set(s),
          error: () => this.storage.set(null),
        });
        this.api.listBrandChannels().subscribe({
          next: (list) => {
            this.channels.set(list);
            if (!list.some((c) => c.id === this.selectedChannelId())) {
              this.selectedChannelId.set(list.find((c) => c.isDefault)?.id ?? DEFAULT_BRAND_CHANNEL);
            }
          },
          error: () => this.channels.set([]),
        });
        this.api.getHubConfig().subscribe(config => {
          this.presets.set(config.presets);
          this.hubTemplates.set(config.templates);
          this.hubQuickStarts.set(config.quickStarts);
          if (config.presets.length > 0) {
            this.selectedPreset.set(config.presets[0]);
          }
        });
      }

    });
  }

  close() {
    this.isOpen.set(false);
  }

  openProject(id: string) {
    this.close();
    this.router.navigate(['/projects', id, 'clips']);
  }

  getCustomThumb(id: string): string | null {
    const p = this.projects().find(x => x.id === id);
    return p?.customThumbnail || null;
  }

  onUploadThumbnail(event: Event, p: Project): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) void this.setThumbnail(file, p);
  }

  async setThumbnail(file: File, p: Project): Promise<void> {
    try {
      const b64 = await optimizeThumbnailImage(file);
      this.status.run(
        this.api.updateProject(p.id, {
          name: p.name,
          description: p.description,
          width: p.width,
          height: p.height,
          fps: p.fps,
          isPinned: p.isPinned,
          customThumbnail: b64,
          distributionIntent: p.distributionIntent,
          acceptShareAlikeObligation: p.acceptShareAlikeObligation,
          backgroundMusicVolume: p.backgroundMusicVolume
        }),
        (updated) => {
          this.projects.update(list => list.map(x => x.id === p.id ? updated : x));
          this.status.notify(['Thumbnail updated successfully.']);
        }
      );
    } catch {
      this.status.notify(['Failed to process image for thumbnail.']);
    }
  }

  getThumbColor(id: string) {
    const colors = ['#2b3040', '#3b2f4c', '#2c3a44', '#3d302b', '#263b36'];
    const idx = id.charCodeAt(0) % colors.length;
    return colors[idx] || colors[0];
  }

  // --- Actions ---

  toggleSelect(e: Event, p: Project) {
    e.stopPropagation();
    const set = new Set(this.selectedIds());
    if (set.has(p.id)) set.delete(p.id);
    else set.add(p.id);
    this.selectedIds.set(set);
  }

  togglePin(e: Event, p: Project) {
    e.stopPropagation();
    const newValue = !p.isPinned;
    this.status.run(
      this.api.updateProject(p.id, {
        name: p.name, width: p.width, height: p.height, fps: p.fps,
        isPinned: newValue,
        distributionIntent: p.distributionIntent,
        acceptShareAlikeObligation: p.acceptShareAlikeObligation,
        backgroundMusicVolume: p.backgroundMusicVolume
      }),
      (updated) => {
        this.projects.update(list => list.map(x => x.id === p.id ? updated : x));
      }
    );
  }

  importProject() {
    this.status.run(
      this.api.createProject({
        name: 'Imported Bundle Project',
        width: 1920,
        height: 1080,
        fps: 30,
        distributionIntent: 'Public',
        brandChannelId: this.selectedChannelId(),
      }),
      (project) => {
        this.close();
        this.router.navigate(['/projects', project.id, 'bundle']);
      },
    );
  }

  versionHistory(p: Project) {
    this.close();
    this.router.navigate(['/projects', p.id, 'videos']);
  }

  exportProject(p: Project) {
    const url = this.api.bundleExportUrl(p.id, false);
    window.open(url, '_blank');
    this.status.notify([`Downloading bundle for "${p.name}"...`]);
  }

  bulkExport() {
    for (const id of this.selectedIds()) {
      window.open(this.api.bundleExportUrl(id, false), '_blank');
    }
    this.status.notify([`Exporting ${this.selectedIds().size} project bundle(s)...`]);
  }

  bulkArchive() {
    this.status.notify([`Cleared selection (${this.selectedIds().size} projects).`]);
    this.selectedIds.set(new Set());
  }

  bulkDelete() {
    const ids = [...this.selectedIds()];
    if (ids.length === 0) return;
    if (confirm(`Delete ${ids.length} selected project(s)? This cannot be undone.`)) {
      let remaining = ids.length;
      for (const id of ids) {
        this.api.deleteProject(id).subscribe({
          next: () => {
            this.projects.update(list => list.filter(x => x.id !== id));
            remaining--;
            if (remaining === 0) {
              this.selectedIds.set(new Set());
              this.status.notify([`Deleted ${ids.length} project(s).`]);
            }
          },
          error: () => {
            remaining--;
          },
        });
      }
    }
  }

  quickStart(type: string) {
    this.status.notify(['Launching AI Quick Start: ' + type]);
    this.createAndOpen();
  }

  selectTemplate(name: string) {
    this.newProjectName.set(name + ' Project');
    this.createAndOpen();
  }

  createAndOpen() {
    const name = this.newProjectName().trim() || 'Untitled Project';
    const preset = this.selectedPreset();
    if (!preset) return;

    const open = (project: Project) => {
      this.close();
      this.router.navigate(['/projects', project.id, 'clips']);
    };

    this.status.run(
      this.api.createProject({
        name,
        width: preset.width,
        height: preset.height,
        fps: 30,
        distributionIntent: 'Public',
        brandChannelId: this.selectedChannelId(),
      }),
      (project) => {
        if (!this.noWatermark()) {
          open(project);
          return;
        }
        // "No watermark" is this project's own choice, so it stops following the channel;
        // the channel's end card still applies.
        this.status.run(
          this.api.updateProject(project.id, {
            name: project.name,
            width: project.width,
            height: project.height,
            fps: project.fps,
            distributionIntent: project.distributionIntent,
            acceptShareAlikeObligation: project.acceptShareAlikeObligation,
            backgroundMusicVolume: project.backgroundMusicVolume,
            brandChannelId: project.brandChannelId ?? null,
            followChannelWatermark: false,
            defaultWatermark: {
              kind: 'None', position: 'TopRight', opacity: 0.8,
              heightFraction: 0.055, marginFraction: 0.04, backplateOpacity: 0.3,
            },
          }),
          () => open(project),
        );
      }
    );
  }

  watermarkSummary(c: BrandChannel): string {
    const w = c.watermark;
    if (!w || w.kind === 'None') return 'no watermark';
    return w.kind === 'Logo' ? 'logo' : `"${w.text ?? ''}"`.slice(0, 22);
  }

  renameProject(p: Project) {
    const newName = prompt('Enter new project name:', p.name);
    if (newName && newName.trim() && newName !== p.name) {
      this.status.run(
        this.api.updateProject(p.id, {
          name: newName.trim(),
          distributionIntent: (p.distributionIntent && p.distributionIntent !== 'Social Media') ? p.distributionIntent : 'Public',
          fps: p.fps,
          width: p.width,
          height: p.height,
          acceptShareAlikeObligation: p.acceptShareAlikeObligation,
          backgroundMusicVolume: p.backgroundMusicVolume
        }),
        (updated) => {
          this.projects.update(list => list.map(x => x.id === p.id ? updated : x));
        }
      );
    }
  }

  duplicateProject(p: Project) {
    this.status.notify(['Cloning project, scenes, characters, and assets...']);
    this.status.run(
      this.api.duplicateProject(p.id),
      (cloned) => {
        this.projects.update(list => [cloned, ...list]);
        this.status.notify([`Duplicated "${p.name}" with all scenes & cast.`]);
      }
    );
  }

  deleteProject(p: Project) {
    if (confirm("Are you sure you want to delete " + p.name + "?")) {
      this.status.run(
        this.api.deleteProject(p.id),
        () => {
          this.projects.update(list => list.filter(x => x.id !== p.id));
        }
      );
    }
  }
}
