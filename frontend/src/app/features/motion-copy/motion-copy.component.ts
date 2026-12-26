import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../core/models/api.models';
import { YouTubeChannel } from '../../core/models/youtube.models';
import { MediaToolsService } from '../../core/services/media-tools.service';
import { YouTubePublishService } from '../../core/services/youtube-publish.service';
import { CharacterDesign } from '../live-camera/character-designer';
import { MotionSmoother, VISIBLE } from '../live-camera/motion';
import { P, PuppetLook, drawPuppetBody, lookFor, skeletonFromPose } from '../live-camera/puppet';
import { VisionEngine } from '../live-camera/vision-engine';
import { BeatGrid, DanceAnalysis, DanceTrack, beatAt, castTrack, detectBeats, readDancers, rewind, sampleDance, trackedShare } from './dance-track';
import { CastPerson, NO_ROLE, castCandidates, defaultCast, resolveCast } from './motion-copy-cast';
import { BackgroundMode, Figure, prepareFigure } from './figure-prep';
import { checkFetchedVideo, checkVideoLink, MAX_LINK_LENGTH } from './motion-copy-link';
import { NO_SLOT, VoiceLine, defaultVoiceCast, lineAt, mouthAt, parseSubtitles } from './motion-copy-voice';
import type {
  CameraAngleMode,
  CharacterRole3D,
  DanceChoreographyStyle,
  ExternalBodyPose,
  Motion3DStageHandle,
  SceneSetting3D,
  VfxStyle3D,
} from './motion-3d-stage';
import {
  CAMERA_ANGLES_3D,
  PoseTrackerState,
  ROLES_3D,
  STAGES_3D,
  VFX_STYLES_3D,
  playComedyStinger,
  sampleToPose3D,
} from './pose-to-3d';
import { BoneXform, SpriteRenderer, V2, View, readJoints, skin } from './sprite-rig';
import { AiLabNavComponent } from '../../shared/ui/ai-lab-nav.component';
import { LocaleService } from '../../core/services/locale.service';
import { VideoDateStyle, videoFmt, videoFormatDate } from '../../core/i18n/video.i18n';

/** Messages the motion-copy helpers return in English, mapped to UI keys so they show in the UI language. */
const HELPER_MESSAGE_KEYS: Readonly<Record<string, string>> = {
  "The subtitle file is empty.": 'studio.video.motion.msg.subtitleEmpty',
  "That subtitle file is too large.": 'studio.video.motion.msg.subtitleTooLarge',
  "No timed lines were found. Use an .srt or .vtt subtitle file.": 'studio.video.motion.msg.subtitleNoLines',
  "Pick a character for at least one person.": 'studio.video.motion.msg.castPickOne',
  "No person was found in the character picture. Use one full-body, front-facing character, head to toe.": 'studio.video.motion.msg.figNoPerson',
  "Not the whole body is visible in the character picture (head, arms and legs are all needed). Use a full-body picture.": 'studio.video.motion.msg.figNotWhole',
  "Used your picture as is (it has a transparent background).": 'studio.video.motion.msg.figAsIs',
  "Removed the plain background.": 'studio.video.motion.msg.figRemovedBg',
  "Cut the character out with AI. A plain white background gives cleaner edges.": 'studio.video.motion.msg.figCutAi',
  "The cut-out model is not loaded. Run \"npm run vision:models\" in the frontend folder, then reload.": 'studio.video.motion.msg.figNoModel',
  "The video could not be played for analysis.": 'studio.video.motion.msg.danceNoPlay',
  "WebGL is not available in this browser. Turn on hardware acceleration, or use Chrome or Edge.": 'studio.video.motion.msg.noWebgl',
  "Could not start the renderer.": 'studio.video.motion.msg.noRenderer',
  "Paste a video link first.": 'studio.video.motion.msg.linkEmpty',
  "That link is too long.": 'studio.video.motion.msg.linkTooLong',
  "That is not a link. It should start with https://": 'studio.video.motion.msg.linkNotLink',
  "Only http and https links can be fetched.": 'studio.video.motion.msg.linkScheme',
  "That link has no website in it.": 'studio.video.motion.msg.linkNoHost',
  "That video is larger than 500 MB. Pick a shorter clip.": 'studio.video.motion.msg.linkTooBig',
  "That link only had audio. Motion Copy needs a video with people in it.": 'studio.video.motion.msg.linkAudioOnly',
};

const FIGURE_PROMPT =
  'Full-body image of [describe your character], standing straight and facing the camera, arms held slightly away ' +
  'from the body at about 30 degrees, legs slightly apart, both hands and both feet fully visible, entire body from ' +
  'head to toe in frame, plain solid white background, soft even lighting, no shadows on the background, ' +
  'realistic, high detail, portrait 9:16.';

const LOOKS: readonly { id: string; label: string }[] = [
  { id: 'hero', label: 'studio.video.motion.look.hero' },
  { id: 'star', label: 'studio.video.motion.look.star' },
  { id: 'robot', label: 'studio.video.motion.look.robot' },
  { id: 'cyborg', label: 'studio.video.motion.look.cyborg' },
  { id: 'cat', label: 'studio.video.motion.look.cat' },
  { id: 'fox', label: 'studio.video.motion.look.fox' },
  { id: 'panda', label: 'studio.video.motion.look.panda' },
  { id: 'alien', label: 'studio.video.motion.look.alien' },
  { id: 'astronaut', label: 'studio.video.motion.look.astronaut' },
  { id: 'kid', label: 'studio.video.motion.look.kid' },
];

const NO_DESIGN = { outfit: '#2f6fd6', pants: '#26324a', skin: '#eebd96', gloves: '#eebd96' } as unknown as CharacterDesign;

interface MotionCopyExportResponse {
  renderJobId: string;
  projectId: string;
  storageKey: string;
  automationPostId?: string | null;
  width: number;
  height: number;
  durationSeconds: number;
  sizeBytes: number;
}

@Component({
  selector: 'app-motion-copy',
  imports: [RouterLink, FormsModule, AiLabNavComponent],
  template: `
    <section class="mc">
      <app-ai-lab-nav />

      <header class="mc-head">
        <h1>{{ tr('studio.video.motion.motionCopy3dCharacterRemix') }}</h1>
        <p>
          {{ tr('studio.video.motion.uploadAnyDanceComedyOrChallenge') }}
        </p>
      </header>

      <div class="mc-grid">
        <div class="mc-panel">
          <div class="mc-card">
            <div class="mc-card-head">
              <strong>💃 {{ tr('studio.video.motion.quick3dDancePresets') }}</strong>
            </div>
            <div class="mc-actions">
              <button type="button" class="mc-btn mc-btn-quiet" style="padding:6px 10px; font-size:0.8rem;"
                      (click)="applyGuzarishPreset()" [disabled]="busy()">🏰 {{ tr('studio.video.motion.guzarishRoyalSufiDance6Dancers') }}</button>
              <button type="button" class="mc-btn mc-btn-quiet" style="padding:6px 10px; font-size:0.8rem;"
                      (click)="applySlapstickPreset()" [disabled]="busy()">😂 {{ tr('studio.video.motion.mjoSlapstickBounce') }}</button>
            </div>
          </div>

          <label class="mc-field">
            <span>{{ tr('studio.video.motion.1DrivingVideoOrSongAudio') }}</span>
            <input type="file" accept="video/*,audio/*" (change)="pickVideo($event)" [disabled]="busy()" />
          </label>
          <div class="mc-field">
            <span>…{{ tr('studio.video.motion.orPasteAVideoLinkYoutube') }}</span>
            <input type="url" [placeholder]="tr('studio.video.motion.https')" [attr.maxlength]="maxLinkLength"
                   [ngModel]="sourceLink()" (ngModelChange)="sourceLink.set($event)" [disabled]="busy() || linkBusy()" />
            <label style="display:flex; gap:6px; align-items:flex-start; font-size:0.82rem;">
              <input type="checkbox" [ngModel]="rightsConfirmed()" (ngModelChange)="rightsConfirmed.set($event)"
                     [disabled]="busy() || linkBusy()" />
              <span>{{ tr('studio.video.motion.thisIsMyOwnVideoOr') }}</span>
            </label>
            <button type="button" class="mc-btn mc-btn-quiet" style="font-size:0.82rem; padding:7px 12px;"
                    (click)="importLink()" [disabled]="busy() || linkBusy() || !rightsConfirmed() || !sourceLink().trim()">
              {{ linkBusy() ? tr('studio.video.motion.fetchingVideo') : tr('studio.video.motion.fetchVideoFromLink') }}
            </button>
          </div>
          <button type="button" class="mc-btn mc-btn-quiet" style="font-size:0.82rem; padding:7px 12px;"
                  (click)="loadBuiltInSufiTrack()" [disabled]="busy()">
            🎵 {{ tr('studio.video.motion.useBuiltIn92BpmRoyal') }}
          </button>

          <label class="mc-field">
            <span>{{ tr('studio.video.motion.animationEngineMode') }}</span>
            <select [ngModel]="mode()" (ngModelChange)="mode.set($event)" [disabled]="busy()">
              <option value="3d-remix">✨ {{ tr('studio.video.motion.3dCharacterBackgroundReplacerUniqueRemix') }}</option>
              <option value="real">{{ tr('studio.video.motion.realisticAnimateYourOwnCharacterPicture') }}</option>
              <option value="cartoon">{{ tr('studio.video.motion.2dCartoonPuppet') }}</option>
            </select>
          </label>

          @if (mode() === '3d-remix') {
            <div class="mc-card">
              <div class="mc-card-head">
                <strong>{{ tr('studio.video.motion.3dCastUniquenessRemix') }}</strong>
                <button type="button" class="mc-btn mc-btn-quiet" style="padding:5px 10px; font-size:0.8rem;"
                        (click)="randomizeRemix()" [disabled]="busy()">🎲 {{ tr('studio.video.motion.randomizeUniqueLook') }}</button>
              </div>

              <label class="mc-field">
                <span>{{ tr('studio.video.motion.primary3dCharacterReplacesPerson1') }}</span>
                <select [ngModel]="roleA()" (ngModelChange)="roleA.set($event)" [disabled]="busy()">
                  @for (r of roles3D; track r.id) {
                    <option [value]="r.id">{{ trOr('studio.video.motion.role.' + r.id, r.label) }}</option>
                  }
                </select>
              </label>

              <div class="mc-row-2">
                <label class="mc-field">
                  <span>{{ tr('studio.video.motion.primaryColour') }}</span>
                  <input type="color" [ngModel]="colorA()" (ngModelChange)="colorA.set($event)" [disabled]="busy()" />
                </label>
                <label class="mc-field">
                  <span>{{ tr('studio.video.motion.partnerColour') }}</span>
                  <input type="color" [ngModel]="colorB()" (ngModelChange)="colorB.set($event)" [disabled]="busy()" />
                </label>
              </div>

              <label class="mc-field">
                <span>{{ tr('studio.video.motion.partner3dCharacterReplacesPerson2') }}</span>
                <select [ngModel]="roleB()" (ngModelChange)="roleB.set($event)" [disabled]="busy()">
                  <option value="None">{{ tr('studio.video.motion.soloCenterStage1Character') }}</option>
                  @for (r of roles3D; track r.id) {
                    <option [value]="r.id">{{ tr('studio.video.motion.duoPartner') }} {{ trOr('studio.video.motion.role.' + r.id, r.label) }}</option>
                  }
                </select>
              </label>

              <div class="mc-row-2">
                <label class="mc-field">
                  <span>{{ tr('studio.video.motion.backupTroupeDancers') }}</span>
                  <select [ngModel]="troupeCount()" (ngModelChange)="troupeCount.set(+$event)" [disabled]="busy()">
                    <option [value]="0">{{ tr('studio.video.motion.noneSoloDuo') }}</option>
                    <option [value]="2">{{ tr('studio.video.motion.2FlankingDancers') }}</option>
                    <option [value]="4">{{ tr('studio.video.motion.4PalaceTroupe') }}</option>
                    <option [value]="6">{{ tr('studio.video.motion.6RoyalCourtTroupe') }}</option>
                  </select>
                </label>
                <label class="mc-field">
                  <span>{{ tr('studio.video.motion.choreographyStyle') }}</span>
                  <select [ngModel]="choreoStyle()" (ngModelChange)="choreoStyle.set($event)" [disabled]="busy()">
                    <option value="auto">{{ tr('studio.video.motion.autoMatchStageRoles') }}</option>
                    <option value="sufiKathak">{{ tr('studio.video.motion.sufiKathakAdaabSpin') }}</option>
                    <option value="bhangra">{{ tr('studio.video.motion.bhangraFolkEnergy') }}</option>
                    <option value="viralBounce">{{ tr('studio.video.motion.viralComedyBounce') }}</option>
                  </select>
                </label>
              </div>

              <label class="mc-field">
                <span>{{ tr('studio.video.motion.outputAspectFraming') }}</span>
                <select [ngModel]="aspectPreset()" (ngModelChange)="aspectPreset.set($event)" [disabled]="busy()">
                  <option value="auto">{{ tr('studio.video.motion.autoMatchVideoOr169') }}</option>
                  <option value="16:9">{{ tr('studio.video.motion.169WidescreenCinemaPalaceWide') }}</option>
                  <option value="9:16">{{ tr('studio.video.motion.916VerticalShortsReels') }}</option>
                </select>
              </label>

              <label class="mc-field">
                <span>{{ tr('studio.video.motion.full3dStageReplacement') }}</span>
                <select [ngModel]="stage3D()" (ngModelChange)="stage3D.set($event)" [disabled]="busy()">
                  @for (s of stages3D; track s.id) {
                    <option [value]="s.id">{{ trOr('studio.video.motion.stage.' + s.id, s.label) }}</option>
                  }
                </select>
              </label>

              <label class="mc-field">
                <span>{{ tr('studio.video.motion.customPhotoBackdropOptionalOverrides3d') }}</span>
                <input type="file" accept="image/*" (change)="pickCustomBackdrop($event)" [disabled]="busy()" />
              </label>

              <label class="mc-field">
                <span>{{ tr('studio.video.motion.cameraFramingRepositioning') }}</span>
                <select [ngModel]="cameraAngle()" (ngModelChange)="cameraAngle.set($event)" [disabled]="busy()">
                  @for (a of cameraAngles; track a.id) {
                    <option [value]="a.id">{{ trOr('studio.video.motion.cam.' + a.id, a.label) }}</option>
                  }
                </select>
              </label>

              <label class="mc-field">
                <span>{{ tr('studio.video.motion.3dParticlesVfx') }}</span>
                <select [ngModel]="vfx3D()" (ngModelChange)="vfx3D.set($event)" [disabled]="busy()">
                  @for (v of vfxStyles; track v.id) {
                    <option [value]="v.id">{{ trOr('studio.video.motion.vfx.' + v.id, v.label) }}</option>
                  }
                </select>
              </label>

              <label class="mc-field">
                <span>{{ tr('studio.video.motion.motionTravelCentering') }}{{ travel().toFixed(1) }})</span>
                <input type="range" min="0" max="1" step="0.1" [value]="travel()"
                       (input)="travel.set(+$any($event.target).value)" [disabled]="busy()" />
              </label>

              <label class="mc-check">
                <input type="checkbox" [ngModel]="mirrorPose()" (ngModelChange)="mirrorPose.set($event)" [disabled]="busy()" />
                {{ tr('studio.video.motion.mirrorChoreographyLeftRightUniqueTransfo') }}
              </label>
              <label class="mc-check">
                <input type="checkbox" [ngModel]="dynamicZoom()" (ngModelChange)="dynamicZoom.set($event)" [disabled]="busy()" />
                {{ tr('studio.video.motion.dynamicSmashZoomCameraOnJumps') }}
              </label>
              <label class="mc-check">
                <input type="checkbox" [ngModel]="remixSfx()" (ngModelChange)="remixSfx.set($event)" [disabled]="busy()" />
                {{ tr('studio.video.motion.addCartoonSfxStingersBoingPop') }}
              </label>
              <label class="mc-check">
                <input type="checkbox" [ngModel]="muteSourceAudio()" (ngModelChange)="muteSourceAudio.set($event)" [disabled]="busy()" />
                {{ tr('studio.video.motion.muteDrivingVideoAudioKeepSfx') }}
              </label>
              <label class="mc-field" style="margin-top:8px;">
                <span>🗣 {{ tr('studio.video.motion.subtitlesSrtOrVttOptionalCharacters') }}</span>
                <input type="file" accept=".srt,.vtt,text/vtt,application/x-subrip" (change)="pickSubtitles($event)" [disabled]="busy()" />
              </label>
              @if (voiceError()) {
                <span style="color:#f87171;">{{ voiceError() }}</span>
              }
              @if (voiceSpeakers().length) {
                <div class="mc-field" style="border:1px solid rgba(108,140,255,0.45); border-radius:10px; padding:10px;">
                  <span>{{ voiceLines().length }} {{ tr('studio.video.motion.linesFrom') }} {{ voiceSpeakers().length }} {{ tr('studio.video.motion.speakersWhoSaysEachSpeakerS') }}</span>
                  @for (s of voiceSpeakers(); track s) {
                    <label class="mc-field" style="margin:6px 0 0;">
                      <span>{{ s || tr('studio.video.motion.unnamedLines') }}</span>
                      <select [ngModel]="voiceCast()[s] ?? noSlot" (ngModelChange)="setVoicePick(s, +$event)" [disabled]="busy()">
                        <option [ngValue]="0">{{ tr('studio.video.motion.characterALeft') }}</option>
                        <option [ngValue]="1">{{ tr('studio.video.motion.characterBRight') }}</option>
                        <option [ngValue]="noSlot">{{ tr('studio.video.motion.nobodyOnStage') }}</option>
                      </select>
                    </label>
                  }
                  <button type="button" class="mc-btn" style="margin-top:8px;" (click)="clearSubtitles()" [disabled]="busy()">{{ tr('studio.video.motion.removeSubtitles') }}</button>
                </div>
              }
              @if (nowSpeaking()) {
                <span style="opacity:0.8; font-size:0.85rem;">{{ tr('studio.video.motion.nowSpeaking') }} {{ nowSpeaking() }}</span>
              }
            </div>
          } @else if (mode() === 'real') {
            <label class="mc-field">
              <span>{{ tr('studio.video.motion.2CharacterPictureFullBodyFrom') }}</span>
              <input type="file" accept="image/*" (change)="pickFigure($event)" [disabled]="busy()" />
            </label>

            <details class="mc-help">
              <summary>{{ tr('studio.video.motion.howToMakeAGoodCharacter') }}</summary>
              <p>{{ tr('studio.video.motion.askYourAiImageToolFor') }}</p>
              <textarea readonly rows="6" [value]="prompt"></textarea>
              <button type="button" class="mc-btn mc-btn-quiet" (click)="copyPrompt()">{{ copied() ? tr('studio.video.motion.copied') : tr('studio.video.motion.copyPrompt') }}</button>
              <p>
                {{ tr('studio.video.motion.theWholeBodyMustBeVisible') }}
              </p>
            </details>

            <label class="mc-field">
              <span>{{ tr('studio.video.motion.backgroundOfYourPicture') }}</span>
              <select (change)="backgroundMode.set($any($event.target).value)" [disabled]="busy()">
                <option value="auto" [selected]="backgroundMode() === 'auto'">{{ tr('studio.video.motion.detectAutomatically') }}</option>
                <option value="plain" [selected]="backgroundMode() === 'plain'">{{ tr('studio.video.motion.plainColourRemoveIt') }}</option>
                <option value="ai" [selected]="backgroundMode() === 'ai'">{{ tr('studio.video.motion.busyBackgroundCutOutWithAi') }}</option>
              </select>
            </label>

            <label class="mc-field">
              <span>{{ tr('studio.video.motion.followTheDancerSMovement') }}{{ travel().toFixed(1) }})</span>
              <input type="range" min="0" max="1" step="0.1" [value]="travel()"
                     (input)="travel.set(+$any($event.target).value)" [disabled]="busy()" />
            </label>
          } @else {
            <label class="mc-field">
              <span>{{ tr('studio.video.motion.2CharacterFaceOptionalPhotoOr') }}</span>
              <input type="file" accept="image/*" (change)="pickFace($event)" [disabled]="busy()" />
            </label>

            <label class="mc-field">
              <span>{{ tr('studio.video.motion.3CharacterBody') }}</span>
              <select (change)="look.set($any($event.target).value)" [disabled]="busy()">
                @for (l of looks; track l.id) {
                  <option [value]="l.id" [selected]="l.id === look()">{{ tr(l.label) }}</option>
                }
              </select>
            </label>

            <label class="mc-field">
              <span>{{ tr('studio.video.motion.limbThickness') }}{{ thickness().toFixed(1) }})</span>
              <input type="range" min="0.6" max="1.6" step="0.1" [value]="thickness()"
                     (input)="thickness.set(+$any($event.target).value)" [disabled]="busy()" />
            </label>

            <label class="mc-check">
              <input type="checkbox" [checked]="legs()" (change)="legs.set($any($event.target).checked)" [disabled]="busy()" />
              {{ tr('studio.video.motion.drawLegsNeedsTheWholeBody') }}
            </label>
          }

          <label class="mc-field">
            <span>{{ tr('studio.video.motion.studioSolidColourWhenStageSolid') }}</span>
            <input type="color" [value]="background()" (input)="background.set($any($event.target).value)" [disabled]="busy()" />
          </label>

          @if (castPeople().length) {
            <div class="mc-field" style="border:1px solid rgba(108,140,255,0.45); border-radius:10px; padding:10px;">
              <span>🎭 {{ tr('studio.video.motion.cast') }} {{ castPeople().length }} {{ tr('studio.video.motion.peopleFoundPickACharacterFor') }}</span>
              @for (p of castPeople(); track p.id) {
                <label class="mc-field" style="margin:6px 0 0;">
                  <span>{{ personLabel(p, $index) }}</span>
                  <select [ngModel]="castPicks()[p.id] ?? noRole" (ngModelChange)="setCastPick(p.id, $event)">
                    <option [value]="noRole">{{ tr('studio.video.motion.notAnimated') }}</option>
                    @for (r of roles3D; track r.id) {
                      <option [value]="r.id">{{ trOr('studio.video.motion.role.' + r.id, r.label) }}</option>
                    }
                  </select>
                </label>
              }
              @if (castError()) {
                <span style="color:#f87171;">{{ castError() }}</span>
              }
              <button type="button" class="mc-btn" style="margin-top:8px;" (click)="confirmCast()">🎬 {{ tr('studio.video.motion.renderWithThisCast') }}</button>
            </div>
          }

          <div class="mc-actions">
            <button type="button" class="mc-btn" (click)="start()" [disabled]="busy() || !videoUrl()">
              {{ busy() ? tr('studio.video.motion.rendering3dRemix') : (mode() === '3d-remix' ? tr('studio.video.motion.generate3dRemixVideo') : tr('studio.video.motion.copyTheMotion')) }}
            </button>
            @if (busy()) {
              <button type="button" class="mc-btn mc-btn-quiet" (click)="cancel()">{{ tr('studio.video.motion.stop') }}</button>
            }
          </div>

          <p class="mc-status" role="status">{{ status() }}</p>
          @if (error()) {
            <p class="mc-error" role="alert">{{ error() }}</p>
          }
          <p class="mc-note">
            {{ tr('studio.video.motion.rendersInRealTimeOnYour') }}
          </p>
        </div>

        <div class="mc-stage">
          <canvas #stage class="mc-canvas" width="540" height="960" [hidden]="mode() !== 'cartoon'"></canvas>
          <canvas #glstage class="mc-canvas" width="540" height="960" [hidden]="mode() !== 'real'"></canvas>
          <canvas #gl3dstage class="mc-canvas" width="540" height="960" [hidden]="mode() !== '3d-remix'"></canvas>
          <video #source class="mc-hidden" playsinline preload="auto"></video>

          @if (resultUrl()) {
            <div class="mc-result">
              <video [src]="resultUrl()" controls playsinline></video>
              <div class="mc-actions">
                <a class="mc-btn" [href]="resultUrl()" [download]="'animstudio-3d-remix.' + resultExt()">{{ tr('studio.video.motion.downloadVideo') }}</a>
              </div>

              <div class="mc-card mc-export">
                <strong>🚀 {{ tr('studio.video.motion.saveAsYoutubeMp4SendTo') }}</strong>
                <label class="mc-field">
                  <span>{{ tr('studio.video.motion.videoTitle') }}</span>
                  <input type="text" maxlength="100" [ngModel]="exportTitle()" (ngModelChange)="exportTitle.set($event)"
                         [placeholder]="tr('studio.video.motion.eGFunny3dDanceRemix')" [disabled]="exporting()" />
                </label>
                @if (channels().length > 0) {
                  <label class="mc-field">
                    <span>{{ tr('studio.video.motion.targetYoutubeChannel') }}</span>
                    <select [ngModel]="targetChannelId()" (ngModelChange)="targetChannelId.set($event)" [disabled]="exporting()">
                      <option value="">{{ tr('studio.video.motion.chooseLaterInAutoPostPublish') }}</option>
                      @for (ch of channels(); track ch.channelId) {
                        <option [value]="ch.channelId">{{ ch.channelTitle }} ({{ ch.channelHandle || ch.channelId }})</option>
                      }
                    </select>
                  </label>
                }
                <label class="mc-check">
                  <input type="checkbox" [ngModel]="sendToAutoPost()" (ngModelChange)="sendToAutoPost.set($event)" [disabled]="exporting()" />
                  {{ tr('studio.video.motion.queueDirectlyInDailyAutoPost') }}
                </label>
                <button type="button" class="mc-btn" (click)="exportToStudio()" [disabled]="exporting() || !recordedBlob">
                  {{ exporting() ? tr('studio.video.motion.convertingToMp4Saving') : tr('studio.video.motion.convertToMp4SaveToStudio') }}
                </button>
                @if (exportedInfo()) {
                  <p class="mc-ok">
                    {{ exportedInfo() }}
                    — <a routerLink="/automation">{{ tr('studio.video.motion.openAutoPostQueue') }}</a> | <a routerLink="/youtube">{{ tr('studio.video.motion.youtubePublish') }}</a>
                  </p>
                }
              </div>
            </div>
          }
        </div>
      </div>

      <p class="mc-back"><a routerLink="/live/camera">{{ tr('studio.video.motion.cameraStudio') }}</a> · <a routerLink="/automation">{{ tr('studio.video.motion.dailyAutoPostHub') }}</a></p>
    </section>
  `,
  styles: `
    .mc { box-sizing: border-box; width: 100%; min-width: 0; max-width: 1180px; margin: 0 auto; padding: 24px 16px 48px; color: var(--text, #e8ebf4); }
    .mc-head h1 { margin: 0 0 6px; font-size: 1.65rem; }
    .mc-head p { margin: 0 0 20px; opacity: 0.82; max-width: 68ch; }
    .mc-grid { display: grid; grid-template-columns: minmax(0, 410px) minmax(0, 1fr); gap: 24px; align-items: start; }
    @media (max-width: 840px) { .mc-grid { grid-template-columns: minmax(0, 1fr); } }
    .mc-panel { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
    .mc-card { display: flex; flex-direction: column; gap: 10px; padding: 12px; border-radius: 10px; background: var(--ov-2, rgba(255,255,255,0.04)); border: 1px solid var(--ov-4, rgba(255,255,255,0.1)); }
    .mc-card-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
    .mc-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .mc-field { display: flex; flex-direction: column; gap: 6px; font-size: 0.9rem; }
    .mc-field select, .mc-field input[type='file'], .mc-field input[type='text'] { padding: 7px 8px; border-radius: 8px; border: 1px solid var(--ov-4, rgba(255,255,255,0.14)); background: var(--ov-2, rgba(255,255,255,0.06)); color: inherit; }
    .mc-check { display: flex; gap: 8px; align-items: center; font-size: 0.88rem; }
    .mc-actions { display: flex; flex-wrap: wrap; gap: 10px; }
    .mc-btn { display: inline-block; padding: 10px 16px; border-radius: 10px; border: 0; cursor: pointer; font-weight: 600; background: #6a5cff; color: #fff; text-decoration: none; }
    .mc-btn[disabled] { opacity: 0.5; cursor: not-allowed; }
    .mc-btn-quiet { background: var(--ov-4, rgba(255,255,255,0.14)); color: var(--text, #e8ebf4); }
    .mc-status { margin: 0; font-size: 0.9rem; opacity: 0.85; min-height: 1.2em; }
    .mc-error { margin: 0; color: var(--c-red, #f87171); font-size: 0.9rem; }
    .mc-ok { margin: 0; color: #34d399; font-size: 0.88rem; }
    .mc-ok a { color: #93c5fd; }
    .mc-note { margin: 0; font-size: 0.8rem; opacity: 0.65; }
    .mc-stage { display: flex; flex-direction: column; gap: 16px; align-items: center; }
    .mc-canvas { width: auto; height: auto; max-width: 100%; max-height: 70vh; border-radius: 12px; background: var(--surface, #0f172a); object-fit: contain; }
    .mc-hidden { position: fixed; left: -9999px; width: 1px; height: 1px; }
    .mc-result { display: flex; flex-direction: column; gap: 12px; align-items: center; width: 100%; }
    .mc-result video { max-width: 100%; max-height: 50vh; border-radius: 12px; }
    .mc-export { width: 100%; max-width: 440px; }
    .mc-back { margin-top: 24px; font-size: 0.85rem; opacity: 0.7; }
    .mc-help { font-size: 0.85rem; padding: 8px 10px; border-radius: 8px; background: var(--ov-2); }
    .mc-help summary { cursor: pointer; }
    .mc-help textarea { width: 100%; box-sizing: border-box; margin: 6px 0; padding: 6px; border-radius: 6px; border: 1px solid var(--ov-4); background: var(--sunk-2); color: inherit; font: inherit; }
  `,
})
export class MotionCopyComponent {
  private readonly uiLocale = inject(LocaleService);
  protected tr(key: string, params?: Record<string, string | number | null | undefined>): string {
    return videoFmt(this.uiLocale.t(key, key), params);
  }
  protected fmtDate(value: string | number | Date | null | undefined, style: VideoDateStyle = 'medium'): string {
    return videoFormatDate(value, this.uiLocale.locale(), style);
  }
  /** A helper's English message in the UI language (unknown text, e.g. from the server, is shown as is). */
  protected trMessage(text: string | null | undefined): string {
    const key = text ? HELPER_MESSAGE_KEYS[text] : undefined;
    return key ? this.tr(key) : (text ?? '');
  }
  protected trOr(key: string, fallback: string): string {
    return this.uiLocale.t(key, '') || fallback;
  }
  protected personLabel(p: { side: string; share: number }, index: number): string {
    return this.tr('studio.video.motion.person', { n: index + 1, side: this.tr('studio.video.motion.side.' + p.side), pct: Math.round(p.share * 100) });
  }

  private readonly http = inject(HttpClient);
  private readonly youtube = inject(YouTubePublishService);
  private readonly media = inject(MediaToolsService);

  readonly maxLinkLength = MAX_LINK_LENGTH;
  readonly noRole = NO_ROLE;
  /** People found in pass 1, waiting to be cast; empty when no cast is being picked. */
  readonly castPeople = signal<CastPerson[]>([]);
  readonly castPicks = signal<Record<number, string>>({});
  readonly castError = signal<string | null>(null);
  /** Subtitle lines that drive the characters' mouths; empty when none were given. */
  readonly voiceLines = signal<VoiceLine[]>([]);
  readonly voiceSpeakers = signal<string[]>([]);
  /** Speaker name → character slot (0 = A, 1 = B) or NO_SLOT. */
  readonly voiceCast = signal<Record<string, number>>({});
  readonly voiceError = signal<string | null>(null);
  readonly nowSpeaking = signal<string | null>(null);
  readonly noSlot = NO_SLOT;
  private castDecision: ((cast: { personIds: number[]; roles: string[] } | null) => void) | null = null;
  readonly sourceLink = signal('');
  readonly rightsConfirmed = signal(false);
  readonly linkBusy = signal(false);

  private readonly stage = viewChild.required<ElementRef<HTMLCanvasElement>>('stage');
  private readonly source = viewChild.required<ElementRef<HTMLVideoElement>>('source');
  private readonly glStage = viewChild.required<ElementRef<HTMLCanvasElement>>('glstage');
  private readonly gl3dStage = viewChild.required<ElementRef<HTMLCanvasElement>>('gl3dstage');

  readonly looks = LOOKS;
  readonly roles3D = ROLES_3D;
  readonly stages3D = STAGES_3D;
  readonly cameraAngles = CAMERA_ANGLES_3D;
  readonly vfxStyles = VFX_STYLES_3D;
  readonly prompt = FIGURE_PROMPT;

  readonly mode = signal<'3d-remix' | 'real' | 'cartoon'>('3d-remix');
  readonly roleA = signal<CharacterRole3D>('BrainrotLog');
  readonly roleB = signal<CharacterRole3D | 'None'>('CupDancer');
  readonly colorA = signal('#F97316');
  readonly colorB = signal('#38BDF8');
  readonly troupeCount = signal(0);
  readonly choreoStyle = signal<'auto' | DanceChoreographyStyle>('auto');
  readonly aspectPreset = signal<'auto' | '16:9' | '9:16'>('auto');
  readonly stage3D = signal<SceneSetting3D>('DoorwaySet');
  readonly cameraAngle = signal<CameraAngleMode>('autoCut');
  readonly vfx3D = signal<VfxStyle3D>('ComedyBurst');
  readonly mirrorPose = signal(true);
  readonly dynamicZoom = signal(true);
  readonly remixSfx = signal(true);
  readonly muteSourceAudio = signal(false);
  readonly isAudioTrack = signal(false);

  readonly backgroundMode = signal<BackgroundMode>('auto');
  readonly travel = signal(0.7);
  readonly copied = signal(false);
  readonly look = signal('hero');
  readonly background = signal('#1b1f33');
  readonly thickness = signal(1);
  readonly legs = signal(true);

  readonly videoUrl = signal<string | null>(null);
  readonly resultUrl = signal<string | null>(null);
  readonly resultExt = signal('webm');
  readonly busy = signal(false);
  readonly status = signal(this.tr('studio.video.motion.st.begin'));
  readonly error = signal<string | null>(null);

  readonly channels = signal<YouTubeChannel[]>([]);
  readonly exportTitle = signal('3D Comedy Dance Remix #Shorts');
  readonly targetChannelId = signal('');
  readonly sendToAutoPost = signal(true);
  readonly exporting = signal(false);
  readonly exportedInfo = signal<string | null>(null);
  recordedBlob: Blob | null = null;
  private lastWidth = 540;
  private lastHeight = 960;

  private readonly engine = new VisionEngine();
  private readonly smoother = new MotionSmoother();
  private readonly smootherB = new MotionSmoother();
  private face: HTMLImageElement | null = null;
  private faceUrl: string | null = null;
  private figureImage: HTMLImageElement | null = null;
  private figureUrl: string | null = null;
  private customBackdropUrl: string | null = null;
  private stopRun: (() => void) | null = null;
  private audio: AudioContext | null = null;
  private audioSource: MediaElementAudioSourceNode | null = null;

  constructor() {
    this.youtube.status().subscribe({
      next: (s) => this.channels.set(s?.channels ?? []),
      error: () => { /* anonymous or offline */ },
    });

    inject(DestroyRef).onDestroy(() => {
      this.stopRun?.();
      this.finishCasting(null);
      this.engine.close();
      void this.audio?.close();
      for (const url of [this.videoUrl(), this.resultUrl(), this.faceUrl, this.figureUrl, this.customBackdropUrl]) {
        if (url) URL.revokeObjectURL(url);
      }
    });
  }

  applyGuzarishPreset(): void {
    this.mode.set('3d-remix');
    this.roleA.set('KingCrown');
    this.roleB.set('NobleWoman');
    this.colorA.set('#7F1D1D');
    this.colorB.set('#FDE68A');
    this.troupeCount.set(6);
    this.choreoStyle.set('sufiKathak');
    this.aspectPreset.set('16:9');
    this.stage3D.set('PalaceCourt');
    this.vfx3D.set('DivineAura');
    this.cameraAngle.set('autoCut');
    this.remixSfx.set(false);
    this.exportTitle.set('Guzarish Royal Sufi Palace 3D Dance');
    this.status.set(this.tr('studio.video.motion.st.presetSufi'));
  }

  applySlapstickPreset(): void {
    this.mode.set('3d-remix');
    this.roleA.set('ComicBobble');
    this.roleB.set('CupDancer');
    this.colorA.set('#F97316');
    this.colorB.set('#38BDF8');
    this.troupeCount.set(0);
    this.choreoStyle.set('viralBounce');
    this.aspectPreset.set('9:16');
    this.stage3D.set('ComedyStage');
    this.vfx3D.set('ComedyBurst');
    this.remixSfx.set(true);
    this.exportTitle.set('3D Comedy Dance Remix #Shorts');
    this.status.set(this.tr('studio.video.motion.st.presetMjo'));
  }

  loadBuiltInSufiTrack(): void {
    const old = this.videoUrl();
    if (old) URL.revokeObjectURL(old);
    const wavBlob = buildRoyalSufiDemoWavBlob(16, 92);
    this.videoUrl.set(URL.createObjectURL(wavBlob));
    this.isAudioTrack.set(true);
    this.applyGuzarishPreset();
    this.clearResult();
    this.error.set(null);
    this.status.set(this.tr('studio.video.motion.st.demoReady'));
  }

  randomizeRemix(): void {
    const roles = ROLES_3D.map((r) => r.id);
    const stages = STAGES_3D.filter((s) => s.id !== 'Auto').map((s) => s.id);
    const angles: CameraAngleMode[] = ['autoCut', 'left34', 'right34', 'lowHero'];
    const paletteA = ['#F97316', '#EF4444', '#22C55E', '#A855F7', '#EAB308'];
    const paletteB = ['#38BDF8', '#EC4899', '#14B8A6', '#F59E0B', '#6366F1'];
    const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
    this.roleA.set(pick(roles));
    this.roleB.set(pick(roles));
    this.stage3D.set(pick(stages));
    this.cameraAngle.set(pick(angles));
    this.colorA.set(pick(paletteA));
    this.colorB.set(pick(paletteB));
    this.mirrorPose.set(Math.random() > 0.3);
    this.status.set(this.tr('studio.video.motion.st.randomized', { a: this.trOr('studio.video.motion.role.' + this.roleA(), this.roleA()), b: this.trOr('studio.video.motion.role.' + this.roleB(), this.roleB()), stage: this.trOr('studio.video.motion.stage.' + this.stage3D(), this.stage3D()) }));
  }

  pickVideo(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) this.useVideoFile(file);
  }

  /**
   * Fetches a pasted link through the server's media download (the same URL checks and site
   * list as Media Studio), then loads it exactly like a picked file.
   */
  async importLink(): Promise<void> {
    const check = checkVideoLink(this.sourceLink());
    if (!check.ok) {
      this.error.set(this.trMessage(check.message));
      return;
    }
    if (!this.rightsConfirmed()) {
      this.error.set(this.tr('studio.video.motion.err.rights'));
      return;
    }
    this.linkBusy.set(true);
    this.error.set(null);
    this.status.set(this.tr('studio.video.motion.st.fetching'));
    try {
      const fetched = await firstValueFrom(this.media.downloadMedia({ url: check.url, format: 'mp4', resolution: '720p' }));
      const refusal = checkFetchedVideo(fetched);
      if (refusal) throw new Error(this.trMessage(refusal));
      const response = await fetch(fetched.streamUrl);
      if (!response.ok) throw new Error(this.tr('studio.video.motion.err.fetchedLoad'));
      const blob = await response.blob();
      this.useVideoFile(new File([blob], fetched.fileName || 'linked-video.mp4', { type: fetched.mimeType || blob.type || 'video/mp4' }));
    } catch (err: unknown) {
      const message = err instanceof Error && err.message ? err.message : this.tr('studio.video.motion.err.fetch');
      this.error.set(message);
      this.status.set('');
    } finally {
      this.linkBusy.set(false);
    }
  }

  private useVideoFile(file: File): void {
    const old = this.videoUrl();
    if (old) URL.revokeObjectURL(old);
    this.videoUrl.set(URL.createObjectURL(file));
    this.isAudioTrack.set(file.type.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|aac)$/i.test(file.name));
    const base = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
    if (base) this.exportTitle.set(`${base} — 3D Remix`.slice(0, 100));
    this.clearResult();
    this.status.set(`Ready: ${file.name}`);
    this.error.set(null);
  }

  pickFace(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (this.faceUrl) URL.revokeObjectURL(this.faceUrl);
    this.face = null;
    this.faceUrl = null;
    if (!file) return;
    this.faceUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => (this.face = img);
    img.src = this.faceUrl;
  }

  pickFigure(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (this.figureUrl) URL.revokeObjectURL(this.figureUrl);
    this.figureImage = null;
    this.figureUrl = null;
    if (!file) return;
    this.figureUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => (this.figureImage = img);
    img.onerror = () => this.error.set(this.tr('studio.video.motion.err.picture'));
    img.src = this.figureUrl;
  }

  pickCustomBackdrop(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (this.customBackdropUrl) URL.revokeObjectURL(this.customBackdropUrl);
    this.customBackdropUrl = file ? URL.createObjectURL(file) : null;
  }

  async copyPrompt(): Promise<void> {
    try {
      await navigator.clipboard.writeText(FIGURE_PROMPT);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      this.error.set(this.tr('studio.video.motion.err.copy'));
    }
  }

  cancel(): void {
    this.stopRun?.();
    this.finishCasting(null);
  }

  async pickSubtitles(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      this.voiceError.set(this.tr('studio.video.motion.err.subtitleSize'));
      return;
    }
    const parsed = parseSubtitles(await file.text());
    if (!parsed.ok) {
      this.voiceError.set(this.trMessage(parsed.message));
      return;
    }
    this.voiceError.set(null);
    this.voiceLines.set(parsed.lines);
    this.voiceSpeakers.set(parsed.speakers);
    this.voiceCast.set(defaultVoiceCast(parsed.speakers));
  }

  setVoicePick(speaker: string, slot: number): void {
    this.voiceCast.update((cast) => ({ ...cast, [speaker]: slot }));
  }

  clearSubtitles(): void {
    this.voiceLines.set([]);
    this.voiceSpeakers.set([]);
    this.voiceCast.set({});
    this.voiceError.set(null);
    this.nowSpeaking.set(null);
  }

  setCastPick(personId: number, role: string): void {
    this.castPicks.update((picks) => ({ ...picks, [personId]: role }));
    this.castError.set(null);
  }

  confirmCast(): void {
    const result = resolveCast(this.castPeople(), this.castPicks());
    if (!result.ok) {
      this.castError.set(this.trMessage(result.message));
      return;
    }
    this.finishCasting({ personIds: result.personIds, roles: result.roles });
  }

  private finishCasting(cast: { personIds: number[]; roles: string[] } | null): void {
    const decide = this.castDecision;
    this.castDecision = null;
    this.castPeople.set([]);
    this.castError.set(null);
    decide?.(cast);
  }

  /**
   * Shows the people pass 1 found and waits for the user's cast. Resolves to the cast, or null
   * when the run was stopped. With one person (or nobody) there is nothing to choose: that person
   * drives the first character and the chosen roles stay as they are (so Duo Sync keeps its partner).
   */
  private async pickCast(analysis: DanceAnalysis): Promise<{ personIds: number[]; roles: string[] } | null> {
    const people = castCandidates(analysis.tracking.people, analysis.frames.length);
    const picks = defaultCast(people, this.roleA(), this.roleB() === 'None' ? null : this.roleB());
    if (people.length < 2) return { personIds: people.map((p) => p.id), roles: [] };
    this.castPicks.set(picks);
    this.castPeople.set(people);
    this.status.set(this.tr('studio.video.motion.st.found', { n: people.length }));
    return new Promise((resolve) => (this.castDecision = resolve));
  }

  async start(): Promise<void> {
    const url = this.videoUrl();
    if (!url || this.busy()) return;
    if (this.mode() === 'real' && !this.figureImage) {
      this.error.set(this.tr('studio.video.motion.err.needPicture'));
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    this.exportedInfo.set(null);
    this.clearResult();

    try {
      if (this.mode() === 'real' && this.isAudioTrack()) {
        throw new Error(this.tr('studio.video.motion.err.needDanceVideo'));
      }
      if (!this.isAudioTrack()) {
        this.status.set(this.tr('studio.video.motion.st.loadingTracking'));
        await this.engine.loadMotion();
        const maxPeople = this.mode() === '3d-remix' ? 3 : 1;
        await this.engine.configureMotion(maxPeople);
      }

      let figure: Figure | null = null;
      if (this.mode() === 'real') {
        this.status.set(this.tr('studio.video.motion.st.preparing'));
        figure = prepareFigure(this.figureImage!, this.engine, this.backgroundMode());
        this.status.set(this.trMessage(figure.note));
        await this.engine.configureMotion(1);
      }
      await this.run(url, figure);
    } catch (err) {
      this.error.set(this.trMessage(this.engine.motionError ?? (err instanceof Error ? err.message : this.tr('studio.video.motion.err.generic'))));
      this.status.set('Stopped.');
    } finally {
      this.stopRun = null;
      this.busy.set(false);
    }
  }

  async exportToStudio(): Promise<void> {
    const blob = this.recordedBlob;
    if (!blob || this.exporting()) return;
    this.exporting.set(true);
    this.error.set(null);
    this.exportedInfo.set(null);

    try {
      const form = new FormData();
      const ext = this.resultExt();
      form.append('file', blob, `motion-remix.${ext}`);
      form.append('title', this.exportTitle().trim() || '3D Character Remix #Shorts');
      form.append('sendToAutoPost', String(this.sendToAutoPost()));
      form.append('width', String(this.lastWidth));
      form.append('height', String(this.lastHeight));
      if (this.targetChannelId()) form.append('targetChannelId', this.targetChannelId());

      const res = await firstValueFrom(
        this.http.post<ApiResponse<MotionCopyExportResponse>>(`${environment.apiUrl}/api/motion-copy/export`, form),
      );
      const data = res.data;
      if (!data) throw new Error(this.tr('studio.video.motion.err.emptyExport'));
      this.exportedInfo.set(
        this.tr('studio.video.motion.saved', { w: data.width, h: data.height, s: Math.round(data.durationSeconds) })
        + (data.automationPostId ? this.tr('studio.video.motion.savedQueued') : '!'),
      );
    } catch (err: unknown) {
      const msg = (err as { error?: { message?: string }; message?: string })?.error?.message
        ?? (err instanceof Error ? err.message : this.tr('studio.video.motion.err.save'));
      this.error.set(msg);
    } finally {
      this.exporting.set(false);
    }
  }

  private async run(url: string, figure: Figure | null): Promise<void> {
    const video = this.source().nativeElement;
    const is3d = this.mode() === '3d-remix';
    const canvas = (is3d ? this.gl3dStage() : figure ? this.glStage() : this.stage()).nativeElement;
    const ctx = is3d || figure ? null : canvas.getContext('2d')!;

    video.src = url;
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error(this.tr('studio.video.motion.err.media')));
    });

    const hasVideoFrames = video.videoWidth > 0 && video.videoHeight > 0;
    if (!hasVideoFrames && !is3d) {
      throw new Error(this.tr('studio.video.motion.err.need2dVideo'));
    }

    const presetAspect = this.aspectPreset();
    if (presetAspect === '16:9') {
      canvas.width = 960;
      canvas.height = 540;
    } else if (presetAspect === '9:16') {
      canvas.width = 540;
      canvas.height = 960;
    } else if (hasVideoFrames) {
      const scale = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.round(video.videoWidth * scale) & ~1;
      canvas.height = Math.round(video.videoHeight * scale) & ~1;
    } else {
      canvas.width = 960;
      canvas.height = 540;
    }
    canvas.style.aspectRatio = `${canvas.width} / ${canvas.height}`;
    this.lastWidth = canvas.width;
    this.lastHeight = canvas.height;


    let renderer: SpriteRenderer | null = null;
    let view: View | null = null;
    let positions: Float32Array | null = null;
    let transforms: BoneXform[] | null = null;
    let anchor: { hip: V2; torso: number } | null = null;
    if (figure) {
      renderer = new SpriteRenderer(canvas, figure.picture, figure.mesh);
      positions = new Float32Array(figure.mesh.rest.length);
      const b = figure.mesh.bounds;
      const k = Math.min((canvas.height * 0.88) / b.h, (canvas.width * 0.92) / b.w);
      const hip = figure.rig.hipMid;
      view = {
        k,
        hip,
        screen: { x: canvas.width / 2 + k * (hip.x - (b.x + b.w / 2)), y: canvas.height / 2 + k * (hip.y - (b.y + b.h / 2)) },
      };
    }

    this.audio ??= new AudioContext();
    const audio = this.audio;
    this.audioSource ??= audio.createMediaElementSource(video);

    // 3D remix, pass 1: extract beat grid + read any visible dancers in video (or pure beat-driven choreography for songs/closeups).
    let track: DanceTrack | null = null;
    let beats: BeatGrid | null = null;
    // The voice timeline is fixed for the whole run: the lines and who says them when Start was pressed.
    const voiceLines = this.voiceLines();
    const voiceCast = this.voiceCast();
    this.nowSpeaking.set(null);
    let stage3dHandle: Motion3DStageHandle | null = null;
    if (is3d) {
      let analysisCancelled = false;
      this.stopRun = () => { analysisCancelled = true; };
      this.status.set(hasVideoFrames ? this.tr('studio.video.motion.st.pass1') : this.tr('studio.video.motion.st.beatGrid'));
      const beatsPromise = detectBeats(url, audio);
      let analysis: DanceAnalysis | null = null;
      if (hasVideoFrames) {
        analysis = await readDancers(video, (v) => this.engine.detectBodies(v), {
          maxPeople: 3,
          onProgress: (f) => this.status.set(this.tr('studio.video.motion.st.pass1Pct', { pct: Math.round(f * 100) })),
          isCancelled: () => analysisCancelled,
        });
        if (!analysisCancelled) await rewind(video);
      }
      beats = await beatsPromise;
      if (analysisCancelled) {
        this.status.set('Stopped.');
        return;
      }

      // Casting: who in the video becomes which character. The stage is built after it, with the cast.
      if (analysis) {
        const cast = await this.pickCast(analysis);
        if (!cast) {
          this.status.set('Stopped.');
          return;
        }
        if (cast.roles.length) {
          this.roleA.set(cast.roles[0] as CharacterRole3D);
          this.roleB.set((cast.roles[1] as CharacterRole3D | undefined) ?? 'None');
        }
        track = castTrack(analysis, cast.personIds);
      }

      this.status.set(this.tr('studio.video.motion.st.starting3d'));
      const { createMotion3DStage } = await import('./motion-3d-stage');
      stage3dHandle = createMotion3DStage(canvas, {
        width: canvas.width,
        height: canvas.height,
        primaryRole: this.roleA(),
        secondaryRole: this.roleB(),
        primaryColor: this.colorA(),
        secondaryColor: this.colorB(),
        troupeCount: this.troupeCount(),
        troupeRole: this.stage3D() === 'PalaceCourt' ? 'NobleWoman' : this.roleB() !== 'None' ? this.roleB() as CharacterRole3D : this.roleA(),
        troupeColor: this.stage3D() === 'PalaceCourt' ? '#7F1D1D' : this.colorB(),
        choreographyStyle: this.choreoStyle(),
        setting: this.stage3D(),
        vfxStyle: this.vfx3D(),
        cameraAngle: this.cameraAngle(),
        customImageUrl: this.customBackdropUrl,
        solidBgHex: this.background(),
        seed: Math.floor(Math.random() * 10000),
        dynamicZoom: this.dynamicZoom(),
      });

      const share = track ? trackedShare(track) : 0;
      const modeLabel = !hasVideoFrames || share < 0.05 ? this.tr('studio.video.motion.mode.beat') : this.tr('studio.video.motion.mode.copied');
      this.status.set(beats
        ? this.tr('studio.video.motion.st.renderingBpm', { mode: modeLabel, bpm: Math.round(beats.bpm) })
        : this.tr('studio.video.motion.st.rendering', { mode: modeLabel }));
    }

    const sink = audio.createMediaStreamDestination();
    if (!(is3d && this.muteSourceAudio())) {
      this.audioSource.connect(sink);
    }

    const stream = canvas.captureStream(30);
    for (const track of sink.stream.getAudioTracks()) stream.addTrack(track);

    const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find((m) =>
      MediaRecorder.isTypeSupported(m));
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const recorded = new Promise<void>((resolve) => (recorder.onstop = () => resolve()));

    this.smoother.reset();
    this.smootherB.reset();
    const trackerA: PoseTrackerState = {};
    const trackerB: PoseTrackerState = {};
    const look = lookFor(this.look(), NO_DESIGN, '#6a5cff');
    let frames = 0;
    let lost = 0;
    let handle = 0;
    let cancelled = false;

    const finished = new Promise<void>((resolve) => {
      const stop = () => {
        cancelled = cancelled || !video.ended;
        video.pause();
        resolve();
      };
      this.stopRun = stop;
      video.onended = stop;
    });

    const drawReal = (body: { points: { x: number; y: number; v: number }[] } | undefined) => {
      const joints = body ? readJoints(body.points, video.videoWidth, video.videoHeight, VISIBLE) : null;
      const rig = figure!.rig;
      const hasTorso = !!(joints?.lS && joints.rS && joints.lH && joints.rH);

      if (hasTorso) {
        const driverHip = { x: (joints!.lH!.x + joints!.rH!.x) / 2, y: (joints!.lH!.y + joints!.rH!.y) / 2 };
        const driverShoulders = { x: (joints!.lS!.x + joints!.rS!.x) / 2, y: (joints!.lS!.y + joints!.rS!.y) / 2 };
        anchor ??= { hip: driverHip, torso: Math.max(8, Math.hypot(driverShoulders.x - driverHip.x, driverShoulders.y - driverHip.y)) };
        const unit = (rig.torsoLength / anchor.torso) * this.travel();
        transforms = rig.pose(joints!, { x: (driverHip.x - anchor.hip.x) * unit, y: (driverHip.y - anchor.hip.y) * unit });
      } else {
        lost++;
        transforms ??= rig.pose({}, { x: 0, y: 0 });
      }

      skin(figure!.mesh, transforms!, view!, positions!);
      renderer!.draw(positions!, this.background());
    };

    const draw = () => {
      if (cancelled || video.ended) return;
      const nowMs = performance.now();

      if (stage3dHandle) {
        // Pass 2: sample the pre-analysed, smoothed dance at the exact playback time.
        const t = video.currentTime;
        const sampled = track ? sampleDance(track, t) : [];
        const lead = sampled[0] ?? sampled[1] ?? null;
        const second = sampled[0] ? sampled[1] ?? null : null;
        const poses3d: ExternalBodyPose[] = [];
        // The cast slot each pose came from: slot 0 is character A, slot 1 character B.
        const slotOfPose: number[] = [];
        let energy = 0;
        if (lead) {
          const p0 = sampleToPose3D(lead, trackerA, this.travel(), t);
          poses3d.push(p0.pose);
          slotOfPose.push(sampled[0] ? 0 : 1);
          energy = p0.kineticEnergy;
          if (second) {
            poses3d.push(sampleToPose3D(second, trackerB, this.travel(), t).pose);
            slotOfPose.push(1);
          }
          if (voiceLines.length) {
            for (let k = 0; k < poses3d.length; k++) {
              const open = mouthAt(voiceLines, voiceCast, slotOfPose[k], t);
              if (open !== null) poses3d[k] = { ...poses3d[k], mouthOpen: open };
            }
          }
          if (this.remixSfx() && energy > 0.65 && (nowMs - (trackerA.lastSfxAtMs ?? 0)) > 900) {
            trackerA.lastSfxAtMs = nowMs;
            playComedyStinger(audio, sink, energy > 0.78);
          }
        } else {
          lost++;
        }
        stage3dHandle.render(t, poses3d, energy, this.mirrorPose(), beats ? beatAt(beats, t) : null);
        frames++;
        if (frames % 15 === 0) {
          const total = video.duration || 1;
          this.status.set(`Pass 2 of 2: rendering 3D remix... ${Math.min(99, Math.round((t / total) * 100))}%`);
          if (voiceLines.length) {
            const line = lineAt(voiceLines, t);
            this.nowSpeaking.set(line ? `${line.speaker || 'Unnamed'}: ${line.text}` : null);
          }
        }
        next();
        return;
      }

      const result = this.engine.detect(video, { mask: false, motion: true });
      const motion = result?.motion ? this.smoother.update(result.motion, nowMs) : null;
      const bodies = motion?.bodies ?? [];
      const body = bodies[0];

      if (figure) {
        drawReal(body);
      } else {
        ctx!.fillStyle = this.background();
        ctx!.fillRect(0, 0, canvas.width, canvas.height);

        const skeleton = body
          ? skeletonFromPose(body, motion!.hands, (x, y): P => ({ x: x * canvas.width, y: y * canvas.height }), this.thickness(), this.legs())
          : null;

        if (skeleton) {
          drawPuppetBody(ctx!, skeleton, look);
          this.drawHead(ctx!, skeleton.head, look);
        } else {
          lost++;
        }
      }

      frames++;
      if (frames % 15 === 0) {
        const total = video.duration || 1;
        this.status.set(`Rendering 3D remix... ${Math.min(99, Math.round((video.currentTime / total) * 100))}%`);
      }
      next();
    };

    // The 3D pass renders at display rate from the pre-analysed track (no per-frame detection),
    // so it doesn't need to wait for decoded video frames.
    const useVideoFrames = !stage3dHandle && 'requestVideoFrameCallback' in video;
    const next = () => {
      handle = useVideoFrames ? video.requestVideoFrameCallback(draw) : requestAnimationFrame(draw);
    };

    recorder.start(250);
    await audio.resume();
    await video.play();
    next();
    await finished;

    if (useVideoFrames) video.cancelVideoFrameCallback(handle);
    else cancelAnimationFrame(handle);
    if (recorder.state !== 'inactive') recorder.stop();
    await recorded;
    try { this.audioSource.disconnect(sink); } catch { /* muted */ }
    renderer?.dispose();
    stage3dHandle?.dispose();

    if (cancelled) {
      this.status.set('Stopped.');
      return;
    }

    const type = recorder.mimeType || 'video/webm';
    const blob = new Blob(chunks, { type });
    this.recordedBlob = blob;
    this.resultExt.set(type.includes('mp4') ? 'mp4' : 'webm');
    this.resultUrl.set(URL.createObjectURL(blob));
    const missed = frames ? Math.round((lost / frames) * 100) : 0;
    this.status.set(!stage3dHandle && missed > 25
      ? this.tr('studio.video.motion.st.doneMissed', { pct: missed })
      : this.tr('studio.video.motion.st.done'));
  }

  private drawHead(ctx: CanvasRenderingContext2D, head: { x: number; y: number; r: number }, look: PuppetLook): void {
    const r = Math.max(8, head.r * 1.15);
    ctx.save();
    ctx.beginPath();
    ctx.arc(head.x, head.y, r, 0, Math.PI * 2);
    ctx.closePath();

    if (this.face) {
      ctx.clip();
      const side = Math.min(this.face.naturalWidth, this.face.naturalHeight);
      ctx.drawImage(
        this.face,
        (this.face.naturalWidth - side) / 2, (this.face.naturalHeight - side) / 2, side, side,
        head.x - r, head.y - r, r * 2, r * 2,
      );
      ctx.restore();
      ctx.beginPath();
      ctx.arc(head.x, head.y, r, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(2, r * 0.07);
      ctx.strokeStyle = 'rgba(20,16,32,.9)';
      ctx.stroke();
      return;
    }

    ctx.fillStyle = look.skin;
    ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.07);
    ctx.strokeStyle = 'rgba(20,16,32,.9)';
    ctx.stroke();
    ctx.fillStyle = '#1d1d2b';
    for (const dx of [-0.35, 0.35]) {
      ctx.beginPath();
      ctx.arc(head.x + r * dx, head.y - r * 0.1, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(head.x, head.y + r * 0.2, r * 0.35, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.lineWidth = Math.max(2, r * 0.06);
    ctx.stroke();
    ctx.restore();
  }

  private clearResult(): void {
    const url = this.resultUrl();
    if (url) URL.revokeObjectURL(url);
    this.resultUrl.set(null);
    this.recordedBlob = null;
  }
}

/** Synthesizes a royalty-free warm Sufi tanpura drone + 92 BPM tabla/ghungroo pulse WAV for instant testing. */
function buildRoyalSufiDemoWavBlob(durationSec: number, bpm: number): Blob {
  const sr = 22050;
  const totalSamples = Math.floor(sr * durationSec);
  const pcm = new Int16Array(totalSamples);
  const beatSec = 60 / bpm;
  // Soft C# / Yaman-inspired drone + plucked sitar motif + warm dholak downbeat
  const motif = [277.18, 311.13, 349.23, 415.30, 466.16, 415.30, 349.23, 311.13];

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sr;
    const beatPos = t / beatSec;
    const beatIdx = Math.floor(beatPos);
    const beatFrac = beatPos - beatIdx;
    const noteHz = motif[beatIdx % motif.length];

    // Warm tanpura fifths (Sa + Pa)
    const drone = 0.14 * Math.sin(2 * Math.PI * 138.59 * t) + 0.09 * Math.sin(2 * Math.PI * 207.65 * t);
    // Expressive plucked sitar/harmonium melody synced to beat
    const pluckEnv = Math.exp(-beatFrac * 3.8);
    const melody = 0.24 * pluckEnv * (Math.sin(2 * Math.PI * noteHz * t) + 0.35 * Math.sin(4 * Math.PI * noteHz * t));
    // Soft tabla bayan thump on beats 1 & 3, subtle ghungroo shimmer on every beat
    const drumEnv = Math.exp(-beatFrac * 18);
    const drumFreq = 82 + 45 * Math.exp(-beatFrac * 32);
    const isAccent = beatIdx % 2 === 0;
    const drum = (isAccent ? 0.34 : 0.18) * drumEnv * Math.sin(2 * Math.PI * drumFreq * beatFrac);
    const fade = Math.min(1, t * 2, (durationSec - t) * 2);
    const sample = Math.max(-0.95, Math.min(0.95, (drone + melody + drum) * fade));
    pcm[i] = Math.round(sample * 32767);
  }

  const headerSize = 44;
  const buf = new ArrayBuffer(headerSize + pcm.byteLength);
  const view = new DataView(buf);
  const writeStr = (off: number, s: string) => {
    for (let j = 0; j < s.length; j++) view.setUint8(off + j, s.charCodeAt(j));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcm.byteLength, true);
  writeStr(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, pcm.byteLength, true);
  new Uint8Array(buf, headerSize).set(new Uint8Array(pcm.buffer));
  return new Blob([buf], { type: 'audio/wav' });
}
