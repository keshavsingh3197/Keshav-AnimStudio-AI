/** Types for movie-3d-stage.js, built from tools/webgl-3d-builder/src/movie-stage.ts (npm run build:movie). */
export type PlaceKind3D =
  | 'campfire' | 'party' | 'showroom' | 'jungle' | 'checkpost' | 'road'
  | 'street' | 'kitchen' | 'living' | 'classroom' | 'park' | 'office';
export type VehicleKind = 'bicycle' | 'motorcycle' | 'car' | 'jeep' | 'truck' | 'helicopter';

export interface Actor3D {
  readonly key: string;
  readonly role: string;
  readonly skin: string;
  readonly hair: string;
  readonly top: string;
  readonly bottom: string;
  readonly extras: readonly string[];
  readonly seed: number;
  readonly inner?: string;
  readonly x: number;
  readonly size: number;
  readonly speaking: boolean;
  readonly mouth: number;
  readonly emotion: string;
  readonly gesture: string;
  readonly progress: number;
  readonly amount: number;
  readonly vehicle: VehicleKind | null;
  readonly travel: number;
  readonly lift: number;
  readonly direction: number;
  readonly tilt: number;
  readonly lookAt: number | null;
  readonly onChair?: boolean;
  readonly modelUrl?: string;
}

export interface Camera3D {
  readonly mode: 'auto' | 'still' | 'push' | 'turn' | 'chase' | 'low' | 'crane' | 'whip' | 'top';
  readonly progress: number;
  readonly zoom: number;
  readonly focus: number | null;
}

export interface Frame3D {
  readonly place: PlaceKind3D | null;
  readonly night: boolean;
  readonly t: number;
  readonly shot: string;
  readonly actors: readonly Actor3D[];
  readonly camera: Camera3D;
}

export interface Movie3DStage {
  render(frame: Frame3D): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

export declare function createMovie3DStage(canvas: HTMLCanvasElement, width: number, height: number): Movie3DStage;
