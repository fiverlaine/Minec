
import type { BlockType } from '../types';

export const CHUNK_SIZE = 16;
export const RENDER_DISTANCE = 6;
export const BLOCK_SIZE = 1;
export const WORLD_HEIGHT = 64;

// Player constants
export const PLAYER_HEIGHT = 1.8;
export const PLAYER_WIDTH = 0.4; 
export const EYE_HEIGHT = 1.6;

export const BLOCK_TYPES = [
    'grass', 
    'dirt', 
    'stone', 
    'wood', 
    'leaves', 
    'sand',
    'water'
] as const;
