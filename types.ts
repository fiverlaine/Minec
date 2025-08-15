
import type * as THREE from 'three';
import { BLOCK_TYPES } from './lib/constants';

export type BlockType = typeof BLOCK_TYPES[number];

export interface Stats {
  fps: number;
  position: string;
  chunk: string;
  mode: string;
}

export interface Chunk {
  x: number;
  z: number;
  blocks: Map<string, BlockType>;
  mesh: THREE.Group | null;
  loaded: boolean;
}

export type CameraMode = 'first' | 'third';

export interface Player {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  onGround: boolean;
  flying: boolean;
  cameraMode: CameraMode;
  model: THREE.Group | null;
  rotationY: number;
}

export interface ThirdPersonCameraControls {
  distance: number;
  angleH: number; // Horizontal
  angleV: number; // Vertical
  height: number;
  lookOffsetY: number;
  forwardOffset: number;
}

export interface InputState {
    keys: Record<string, boolean>;
    mouse: {
      x: number;
      y: number;
      sensitivity: number;
      locked: boolean;
    };
}

export interface GameState {
    lastTime: number;
    frames: number;
    timeAccumulator: number;
    animationFrameId: number;
    chunkUpdateTimer: number;
}

export interface WorldState {
    chunks: Map<string, Chunk>;
    loadedChunks: Set<string>;
}
