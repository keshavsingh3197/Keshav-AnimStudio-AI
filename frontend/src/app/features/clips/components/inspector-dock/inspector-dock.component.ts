import { Component, inject } from '@angular/core';
import { StudioStateService } from '../../services/studio-state.service';
import { TransformInspectorComponent } from './tabs/transform-inspector.component';
import { ChromaKeyInspectorComponent } from './tabs/chroma-key-inspector.component';
import { ClipAudioInspectorComponent } from './tabs/clip-audio-inspector.component';
import { MasterAudioMixerComponent } from './tabs/master-audio-mixer.component';
import { ColorInspectorComponent } from './tabs/color-inspector.component';
import { EffectsInspectorComponent } from './tabs/effects-inspector.component';
import { TransitionsInspectorComponent } from './tabs/transitions-inspector.component';
import { TextInspectorComponent } from './tabs/text-inspector.component';
import { FrameLayoutInspectorComponent } from './tabs/frame-layout-inspector.component';
import { VoiceoverPanelComponent } from './tabs/voiceover-panel.component';
import { ImageShotInspectorComponent } from './tabs/image-shot-inspector.component';
import { CelebrationInspectorComponent } from './tabs/celebration-inspector.component';
import { StudioEnglishTextPipe, StudioTextPipe } from '../../i18n/studio-text.pipe';

@Component({
  selector: 'app-inspector-dock',
  standalone: true,
  imports: [StudioTextPipe, StudioEnglishTextPipe,
    CelebrationInspectorComponent,
    ImageShotInspectorComponent,
    TransformInspectorComponent,
    ChromaKeyInspectorComponent,
    ClipAudioInspectorComponent,
    MasterAudioMixerComponent,
    ColorInspectorComponent,
    EffectsInspectorComponent,
    TransitionsInspectorComponent,
    TextInspectorComponent,
    FrameLayoutInspectorComponent,
    VoiceoverPanelComponent,
  ],
  templateUrl: './inspector-dock.component.html',
  styleUrls: ['./inspector-dock.component.css'],
})
export class InspectorDockComponent {
  readonly state = inject(StudioStateService);
}

