/** Types for kit-model-preview.js, built from tools/webgl-3d-builder/src/model-preview.ts (npm run build:kit). */
export interface ModelPreview {
  /** The model's animation clip names (idle, talk, walk, wave...), in file order. */
  readonly clipNames: string[];
  /** Height of the model as imported, in metres (glTF units). */
  readonly heightMeters: number;
  /** Plays one clip on a loop, or none for the rest pose. */
  play(clipName: string | null): void;
  dispose(): void;
}

export declare function createModelPreview(canvas: HTMLCanvasElement, glb: ArrayBuffer): Promise<ModelPreview>;
