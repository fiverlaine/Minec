
import * as THREE from 'three';
import type { Chunk, BlockType } from '../types';
import { CHUNK_SIZE, WORLD_HEIGHT } from './constants';

// Simple noise for terrain generation
function noise(x: number, z: number, scale = 0.1): number {
    return Math.sin(x * scale) * Math.cos(z * scale) +
           Math.sin(x * scale * 2) * Math.cos(z * scale * 2) * 0.5 +
           Math.sin(x * scale * 4) * Math.cos(z * scale * 4) * 0.25;
}

export function getHeight(x: number, z: number): number {
    const baseHeight = 32;
    const amplitude = 16;
    return Math.floor(baseHeight + noise(x, z, 0.05) * amplitude);
}

export function getBiome(x: number, z: number): 'forest' | 'desert' | 'plains' {
    const humidity = noise(x + 1000, z + 1000, 0.02);
    if (humidity > 0.3) return 'forest';
    if (humidity < -0.3) return 'desert';
    return 'plains';
}

function generateTree(chunkBlocks: Map<string, BlockType>, x: number, y: number, z: number) {
    const treeHeight = 4 + Math.floor(Math.random() * 3);
    
    // Trunk
    for (let i = 0; i < treeHeight; i++) {
        chunkBlocks.set(`${x},${y + i},${z}`, 'wood');
    }
    
    // Leaves
    const leafY = y + treeHeight;
    for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
            for (let dy = -1; dy <= 1; dy++) {
                if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
                if ((dx !== 0 || dz !== 0) || dy === 1) {
                    chunkBlocks.set(`${x + dx},${leafY + dy},${z + dz}`, 'leaves');
                }
            }
        }
    }
}

export function generateChunkData(chunkX: number, chunkZ: number): Chunk {
    const chunk: Chunk = {
        x: chunkX,
        z: chunkZ,
        blocks: new Map(),
        mesh: new THREE.Group(),
        loaded: false,
    };

    for (let x = 0; x < CHUNK_SIZE; x++) {
        for (let z = 0; z < CHUNK_SIZE; z++) {
            const worldX = chunkX * CHUNK_SIZE + x;
            const worldZ = chunkZ * CHUNK_SIZE + z;
            const height = getHeight(worldX, worldZ);
            const biome = getBiome(worldX, worldZ);

            for (let y = 0; y <= height; y++) {
                let blockType: BlockType;
                if (y === height) {
                    blockType = biome === 'desert' ? 'sand' : 'grass';
                } else if (y > height - 4) {
                    blockType = biome === 'desert' ? 'sand' : 'dirt';
                } else {
                    blockType = 'stone';
                }
                chunk.blocks.set(`${x},${y},${z}`, blockType);
            }

            if (height < 30) {
                for (let y = height + 1; y <= 30; y++) {
                    chunk.blocks.set(`${x},${y},${z}`, 'water');
                }
            }

            if (biome === 'forest' && height > 30 && x > 2 && x < CHUNK_SIZE - 2 && z > 2 && z < CHUNK_SIZE - 2 && Math.random() < 0.02) {
                generateTree(chunk.blocks, x, height + 1, z);
            }
        }
    }
    return chunk;
}

export function getBlockAtPosition(chunks: Map<string, Chunk>, x: number, y: number, z: number): BlockType | null {
    const chunkX = Math.floor(x / CHUNK_SIZE);
    const chunkZ = Math.floor(z / CHUNK_SIZE);
    const chunkKey = `${chunkX},${chunkZ}`;
    const chunk = chunks.get(chunkKey);

    if (!chunk || y < 0 || y >= WORLD_HEIGHT) return null;

    const localX = x - chunkX * CHUNK_SIZE;
    const localZ = z - chunkZ * CHUNK_SIZE;
    return chunk.blocks.get(`${Math.floor(localX)},${Math.floor(y)},${Math.floor(localZ)}`) || null;
}

export function setBlockInChunk(chunks: Map<string, Chunk>, x: number, y: number, z: number, blockType: BlockType | null) {
    const chunkX = Math.floor(x / CHUNK_SIZE);
    const chunkZ = Math.floor(z / CHUNK_SIZE);
    const chunkKey = `${chunkX},${chunkZ}`;
    let chunk = chunks.get(chunkKey);

    if (!chunk || y < 0 || y >= WORLD_HEIGHT) return;

    const localX = Math.floor(x - chunkX * CHUNK_SIZE);
    const localZ = Math.floor(z - chunkZ * CHUNK_SIZE);
    const blockKey = `${localX},${y},${localZ}`;

    if (blockType === null) {
        chunk.blocks.delete(blockKey);
    } else {
        chunk.blocks.set(blockKey, blockType);
    }
}
