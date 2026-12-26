import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { adminGuard, memberGuard, sensitiveFeatureGuard } from './core/guards/auth.guard';

/**
 * Feature areas are lazy: the dashboard is the only thing most visits need, and the scene
 * editor is by far the largest screen.
 */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'projects' },

  {
    path: 'projects',
    title: 'Projects - AnimStudio AI',
    loadComponent: () =>
      import('./features/projects/project-list.component').then((m) => m.ProjectListComponent),
  },

  {
    path: 'projects/:projectId',
    // ProjectStore is provided by ProjectEditorComponent, not here: a route-level injector
    // outlives navigation, so it kept the previous project's state alive into the next one.
    loadComponent: () =>
      import('./features/projects/project-editor.component').then((m) => m.ProjectEditorComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'scenes' },
      {
        path: 'scenes',
        title: 'Scenes - AnimStudio AI',
        loadComponent: () =>
          import('./features/scenes/scene-list.component').then((m) => m.SceneListComponent),
      },
      {
        path: 'scenes/:sceneId',
        title: 'Scene - AnimStudio AI',
        loadComponent: () =>
          import('./features/scenes/scene-editor.component').then((m) => m.SceneEditorComponent),
      },
      {
        path: 'characters',
        title: 'Characters - AnimStudio AI',
        loadComponent: () =>
          import('./features/characters/character-manager.component')
            .then((m) => m.CharacterManagerComponent),
      },
      {
        path: 'kit',
        title: '3D Kit - AnimStudio AI',
        loadComponent: () =>
          import('./features/kit/kit-studio.component').then((m) => m.KitStudioComponent),
      },
      {
        path: 'recast',
        title: 'Video to our cast - AnimStudio AI',
        loadComponent: () =>
          import('./features/recast/recast-studio.component').then((m) => m.RecastStudioComponent),
      },
      {
        path: 'assets',
        title: 'Assets - AnimStudio AI',
        loadComponent: () =>
          import('./features/assets/asset-library.component').then((m) => m.AssetLibraryComponent),
      },
      {
        path: 'videos',
        title: 'Videos & Shorts - AnimStudio AI',
        loadComponent: () =>
          import('./features/videos/videos-page.component').then((m) => m.VideosPageComponent),
      },
      {
        path: 'clips',
        title: 'Video editor - AnimStudio AI',
        loadComponent: () =>
          import('./features/clips/clip-studio.component').then((m) => m.ClipStudioComponent),
      },
      {
        path: 'import',
        title: 'Import & Script Studio - AnimStudio AI',
        loadComponent: () =>
          import('./features/ingest/import.component').then((m) => m.ImportComponent),
      },
      // The import page with its AI helper open; one page, kept as an address so old links work.
      // (A redirect string drops its query, so the address is built here.)
      {
        path: 'prompt',
        pathMatch: 'full',
        redirectTo: ({ params }) =>
          inject(Router).createUrlTree(['/projects', params['projectId'], 'import'], { queryParams: { mode: 'ai' } }),
      },
      { path: 'storyboard', pathMatch: 'full', redirectTo: 'scenes' },
      {
        path: 'bundle',
        title: 'Bundle - AnimStudio AI',
        loadComponent: () =>
          import('./features/bundle/bundle-import.component')
            .then((m) => m.BundleImportComponent),
      },
      {
        path: 'render',
        title: 'Render - AnimStudio AI',
        loadComponent: () =>
          import('./features/rendering/render.component').then((m) => m.RenderComponent),
      },
      {
        path: 'settings',
        title: 'Settings - AnimStudio AI',
        loadComponent: () =>
          import('./features/settings/project-settings.component')
            .then((m) => m.ProjectSettingsComponent),
      },
      // Media Studio lives at /tools; old per-project links forward the projectId in the query.
      {
        path: 'media-tools',
        pathMatch: 'full',
        redirectTo: ({ params, queryParams }) =>
          inject(Router).createUrlTree(['/tools'], {
            queryParams: { ...queryParams, projectId: params['projectId'] },
          }),
      },
      {
        path: 'music',
        title: 'Music - AnimStudio AI',
        loadComponent: () =>
          import('./features/music/music-library.component')
            .then((m) => m.MusicLibraryComponent),
      },
    ],
  },

  {
    // Comedy is part of Auto Post now; old links and YouTube/Drive sign-in returns keep their query.
    path: 'comedy',
    pathMatch: 'full',
    redirectTo: ({ queryParams }) => inject(Router).createUrlTree(['/automation', 'comedy'], { queryParams }),
  },

  {
    path: 'animals',
    title: 'Animal Reels Studio - AnimStudio AI',
    loadComponent: () =>
      import('./features/animals/animal-studio.component').then((m) => m.AnimalStudioComponent),
  },

  {
    path: 'story-template',
    title: 'Story Template Studio - AnimStudio AI',
    loadComponent: () =>
      import('./features/story-agent/story-template.component').then((m) => m.StoryTemplateComponent),
  },

  {
    path: 'world-studio',
    redirectTo: '/story-agent/demo/movie',
    pathMatch: 'full',
  },

  {
    path: 'studio-vault',
    title: 'Creative Vault (Characters, Backgrounds & Effects) - AnimStudio AI',
    loadComponent: () =>
      import('./features/studio-vault/studio-vault.component').then((m) => m.StudioVaultComponent),
  },

  {
    path: 'drop-studio',
    title: 'Drop Clips Studio (Quick Video & Project Builder) - AnimStudio AI',
    loadComponent: () =>
      import('./features/clips/clip-drop-studio.component').then((m) => m.ClipDropStudioComponent),
  },

  {
    path: 'story-agent',
    title: 'Story Agent - AnimStudio AI',
    loadComponent: () =>
      import('./features/story-agent/story-agent.component').then((m) => m.StoryAgentComponent),
  },

  {
    path: 'story-agent/board',
    title: 'Story Pipeline - AnimStudio AI',
    loadComponent: () =>
      import('./features/story-agent/story-board.component').then((m) => m.StoryBoardComponent),
  },

  {
    path: 'story-agent/series',
    title: 'Series - AnimStudio AI',
    loadComponent: () =>
      import('./features/story-agent/story-series.component').then((m) => m.StorySeriesComponent),
  },

  {
    path: 'story-agent/:runId/movie',
    title: 'Live Movie (2D & 3D) - AnimStudio AI',
    loadComponent: () =>
      import('./features/story-agent/story-movie.component').then((m) => m.StoryMovieComponent),
  },

  {
    path: 'story-agent/:runId',
    title: 'Story - AnimStudio AI',
    loadComponent: () =>
      import('./features/story-agent/story-run.component').then((m) => m.StoryRunComponent),
    // Script text typed and not yet saved is asked about before the page is left.
    canDeactivate: [(page: { canLeave(): boolean }) => page.canLeave()],
  },

  {
    path: 'shorts',
    title: 'Shorts - AnimStudio AI',
    loadComponent: () =>
      import('./features/shorts/shorts-page.component').then((m) => m.ShortsPageComponent),
  },

  {
    path: 'shorts/library',
    title: 'Drive library - AnimStudio AI',
    loadComponent: () =>
      import('./features/shorts/shorts-library-page.component').then((m) => m.ShortsLibraryPageComponent),
  },

  // Effects & Memes now live inside Creative Vault; legacy links redirect with their query preserved.
  {
    path: 'effects',
    pathMatch: 'full',
    redirectTo: ({ queryParams }) =>
      inject(Router).createUrlTree(['/studio-vault'], {
        queryParams: { ...queryParams, tab: 'effects' },
      }),
  },

  {
    path: 'memes',
    pathMatch: 'full',
    redirectTo: () =>
      inject(Router).createUrlTree(['/studio-vault'], {
        queryParams: { tab: 'effects', show: 'reactions' },
      }),
  },

  {
    path: 'calendar',
    title: 'Content calendar - AnimStudio AI',
    canActivate: [memberGuard],
    loadComponent: () =>
      import('./features/calendar/content-calendar.component')
        .then((m) => m.ContentCalendarComponent),
  },

  {
    path: 'calendar/links',
    title: 'Saved links - AnimStudio AI',
    canActivate: [memberGuard],
    loadComponent: () =>
      import('./features/calendar/source-links.component')
        .then((m) => m.SourceLinksComponent),
  },

  {
    path: 'tools',
    title: 'Media Tools & Chunker - AnimStudio AI',
    loadComponent: () =>
      import('./features/media-tools/media-tools.component')
        .then((m) => m.MediaToolsComponent),
  },

  {
    path: 'songs',
    title: 'Songs - AnimStudio AI',
    canActivate: [memberGuard],
    loadComponent: () =>
      import('./features/songs/songs.component').then((m) => m.SongsComponent),
  },

  {
    path: 'release',
    title: 'Music Release Kit - AnimStudio AI',
    canActivate: [memberGuard],
    loadComponent: () =>
      import('./features/release-kit/release-kit.component')
        .then((m) => m.ReleaseKitComponent),
  },

  {
    path: 'youtube',
    title: 'YouTube - AnimStudio AI',
    canActivate: [sensitiveFeatureGuard],
    loadComponent: () =>
      import('./features/youtube/youtube-dashboard.component')
        .then((m) => m.YouTubeDashboardComponent),
  },

  {
    path: 'youtube/analysis',
    title: 'Channel analysis - AnimStudio AI',
    canActivate: [sensitiveFeatureGuard],
    loadComponent: () =>
      import('./features/youtube/channel-analysis.component')
        .then((m) => m.ChannelAnalysisComponent),
  },

  {
    path: 'youtube/queue',
    title: 'Publishing board - AnimStudio AI',
    canActivate: [sensitiveFeatureGuard],
    loadComponent: () =>
      import('./features/youtube/publish-board.component')
        .then((m) => m.PublishBoardComponent),
  },

  {
    // Open to guests, like the old /comedy page: it has an offline preview and asks to sign in where it must.
    path: 'automation/comedy',
    title: 'Comedy studio - AnimStudio AI',
    loadComponent: () =>
      import('./features/story-agent/comedy-workspace.component').then((m) => m.ComedyWorkspaceComponent),
  },

  {
    path: 'automation/remake-agent',
    title: 'YouTube Remake & Delivery Agent - AnimStudio AI',
    canActivate: [memberGuard],
    loadComponent: () =>
      import('./features/remake-agent/remake-agent.component').then((m) => m.RemakeAgentComponent),
  },

  {
    path: 'automation',
    title: 'Auto Post Hub - AnimStudio AI',
    canActivate: [memberGuard],
    loadComponent: () =>
      import('./features/automation/automation-hub.component')
        .then((m) => m.AutomationHubComponent),
  },

  {
    path: 'youtube/checkup',
    title: 'Video details checkup - AnimStudio AI',
    canActivate: [sensitiveFeatureGuard],
    loadComponent: () =>
      import('./features/youtube/youtube-checkup.component')
        .then((m) => m.YouTubeCheckupComponent),
  },

  {
    path: 'youtube/details',
    title: 'Video details from IDs - AnimStudio AI',
    loadComponent: () =>
      import('./features/youtube/video-details.component')
        .then((m) => m.VideoDetailsComponent),
  },

  {
    path: 'youtube/callback',
    title: 'Connecting YouTube - AnimStudio AI',
    loadComponent: () =>
      import('./features/youtube/youtube-callback.component')
        .then((m) => m.YouTubeCallbackComponent),
  },

  {
    path: 'live',
    title: 'Go Live - AnimStudio AI',
    canActivate: [sensitiveFeatureGuard],
    loadComponent: () =>
      import('./features/live-stream/live-stream.component')
        .then((m) => m.LiveStreamComponent),
  },

  {
    path: 'live/camera',
    title: 'Camera Studio - AnimStudio AI',
    loadComponent: () =>
      import('./features/live-camera/live-camera.component')
        .then((m) => m.LiveCameraComponent),
  },

  {
    path: 'live/quiz-overlay',
    title: 'Live Quiz Overlay - AnimStudio AI',
    data: { chromeless: true },
    loadComponent: () =>
      import('./features/live-stream/live-quiz-overlay.component')
        .then((m) => m.LiveQuizOverlayComponent),
  },

  {
    path: 'motion-copy',
    title: 'Motion Copy - AnimStudio AI',
    loadComponent: () =>
      import('./features/motion-copy/motion-copy.component').then((m) => m.MotionCopyComponent),
  },

  {
    path: 'video-cartoon',
    title: 'Video to Cartoon - AnimStudio AI',
    canActivate: [memberGuard],
    loadComponent: () =>
      import('./features/video-cartoon/video-cartoon.component').then((m) => m.VideoCartoonComponent),
  },

  {
    path: 'animate',
    title: 'Animate Lab - AnimStudio AI',
    loadComponent: () =>
      import('./features/animate/animate-image.component').then((m) => m.AnimateImageComponent),
  },

  {
    path: 'omni-swap',
    title: 'Omni Video Swap - AnimStudio AI',
    loadComponent: () =>
      import('./features/omni-swap/omni-swap.component').then((m) => m.OmniSwapComponent),
  },

  {
    path: 'ml-studio',
    title: 'Machine Learning Studio - AnimStudio AI',
    loadComponent: () =>
      import('./features/ml-studio/ml-studio.component').then((m) => m.MlStudioComponent),
  },

  {
    path: 'collab',
    title: 'Duet & Reaction Studio - AnimStudio AI',
    canActivate: [memberGuard],
    loadComponent: () =>
      import('./features/collab/collab-studio.component')
        .then((m) => m.CollabStudioComponent),
  },

  // Server Logs now live inside Admin → Operations & Logs; keep /logs redirecting cleanly.
  {
    path: 'logs',
    pathMatch: 'full',
    // No guard here: Angular rejects guards on a redirect, and /admin is guarded itself.
    redirectTo: '/admin/logs',
  },

  {
    path: 'admin',
    title: 'Server settings - AnimStudio AI',
    canActivate: [adminGuard],
    canActivateChild: [adminGuard],
    loadComponent: () =>
      import('./features/admin/admin-shell.component').then((m) => m.AdminShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'overview' },
      {
        path: 'overview',
        title: 'Admin overview - AnimStudio AI',
        loadComponent: () =>
          import('./features/admin/admin-overview.component')
            .then((m) => m.AdminOverviewComponent),
      },
      {
        path: 'providers',
        title: 'AI providers - AnimStudio AI',
        loadComponent: () =>
          import('./features/admin/admin-providers.component')
            .then((m) => m.AdminProvidersComponent),
      },
      {
        path: 'api-keys',
        title: 'API keys - AnimStudio AI',
        loadComponent: () =>
          import('./features/admin/admin-api-keys.component')
            .then((m) => m.AdminApiKeysComponent),
      },
      {
        path: 'channels',
        title: 'Channels - AnimStudio AI',
        loadComponent: () =>
          import('./features/admin/admin-channels.component').then((m) => m.AdminChannelsComponent),
      },
      // One branding component, three pages: the route data says which section it shows.
      { path: 'branding', pathMatch: 'full', redirectTo: 'branding/watermark' },
      {
        path: 'branding/watermark',
        title: 'Watermark - AnimStudio AI',
        data: { section: 'watermark' },
        loadComponent: () =>
          import('./features/admin/admin-branding.component')
            .then((m) => m.AdminBrandingComponent),
      },
      {
        path: 'branding/end-card',
        title: 'End card - AnimStudio AI',
        data: { section: 'outro' },
        loadComponent: () =>
          import('./features/admin/admin-branding.component')
            .then((m) => m.AdminBrandingComponent),
      },
      {
        path: 'branding/publishing',
        title: 'YouTube publishing - AnimStudio AI',
        loadComponent: () =>
          import('./features/admin/admin-publishing.component')
            .then((m) => m.AdminPublishingComponent),
      },
      {
        path: 'access',
        title: 'Access & Quotas - AnimStudio AI',
        loadComponent: () =>
          import('./features/admin/admin-access-control.component')
            .then((m) => m.AdminAccessControlComponent),
      },
      {
        path: 'signups',
        title: 'Sign-ups & members - AnimStudio AI',
        loadComponent: () =>
          import('./features/admin/admin-signups.component')
            .then((m) => m.AdminSignupsComponent),
      },
      {
        path: 'settings',
        title: 'Application settings - AnimStudio AI',
        loadComponent: () =>
          import('./features/admin/admin-settings.component')
            .then((m) => m.AdminSettingsComponent),
      },
      {
        path: 'media/chunking',
        title: 'Video chunking - AnimStudio AI',
        data: { section: 'chunking' },
        loadComponent: () =>
          import('./features/admin/admin-branding.component')
            .then((m) => m.AdminBrandingComponent),
      },
      {
        path: 'video-engine',
        title: 'Video engine - AnimStudio AI',
        loadComponent: () =>
          import('./features/admin/admin-video-engine.component').then((m) => m.AdminVideoEngineComponent),
      },
      {
        path: 'storage',
        title: 'Storage - AnimStudio AI',
        loadComponent: () =>
          import('./features/admin/admin-storage.component').then((m) => m.AdminStorageComponent),
      },
      {
        path: 'story-genres',
        title: 'Story genres - AnimStudio AI',
        loadComponent: () =>
          import('./features/admin/admin-story-genres.component').then((m) => m.AdminStoryGenresComponent),
      },
      {
        path: 'usage',
        title: 'AI usage - AnimStudio AI',
        loadComponent: () =>
          import('./features/admin/admin-usage.component').then((m) => m.AdminUsageComponent),
      },
      {
        path: 'health',
        title: 'This machine - AnimStudio AI',
        loadComponent: () =>
          import('./features/admin/admin-health.component').then((m) => m.AdminHealthComponent),
      },
      {
        path: 'cloud-gpu',
        title: 'Cloud GPU - AnimStudio AI',
        loadComponent: () =>
          import('./features/admin/admin-cloud-gpu.component').then((m) => m.AdminCloudGpuComponent),
      },
      {
        path: 'jobs',
        title: 'Renders - AnimStudio AI',
        loadComponent: () =>
          import('./features/admin/admin-jobs.component').then((m) => m.AdminJobsComponent),
      },
      {
        path: 'activity',
        title: 'Activity - AnimStudio AI',
        loadComponent: () =>
          import('./features/admin/admin-activity.component')
            .then((m) => m.AdminActivityComponent),
      },
      {
        path: 'logs',
        title: 'Server logs - AnimStudio AI',
        loadComponent: () =>
          import('./features/logs/app-logs.component')
            .then((m) => m.AppLogsComponent),
      },
    ],
  },

  {
    path: 'contact',
    title: 'Contact - AnimStudio AI',
    loadComponent: () =>
      import('./features/info/contact.component').then((m) => m.ContactComponent),
  },
  {
    path: 'terms',
    title: 'Terms & Conditions - AnimStudio AI',
    loadComponent: () =>
      import('./features/info/terms.component').then((m) => m.TermsComponent),
  },
  {
    path: 'privacy',
    title: 'Privacy Policy - AnimStudio AI',
    loadComponent: () =>
      import('./features/info/privacy.component').then((m) => m.PrivacyComponent),
  },

  {
    path: 'not-found',
    title: 'Not Found - AnimStudio AI',
    loadComponent: () =>
      import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },

  { path: '**', redirectTo: 'not-found' },
];
