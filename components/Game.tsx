
import React, { useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import type { Stats, BlockType, Player, Chunk, GameState, InputState, WorldState, ThirdPersonCameraControls } from '../types';
import { CHUNK_SIZE, RENDER_DISTANCE, BLOCK_SIZE, WORLD_HEIGHT, EYE_HEIGHT } from '../lib/constants';
import { getHeight, getBiome, generateChunkData, setBlockInChunk } from '../lib/world';
import { updateMovement } from '../lib/player';
import { createSteveModel } from '../lib/steve';

interface GameProps {
  onStatsUpdate: (stats: Stats) => void;
  selectedBlock: BlockType;
}

// Reusable geometry and materials for performance
const blockGeometry = new THREE.BoxGeometry(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
// Align the geometry's pivot to its corner. This makes its visual position
// match the physics engine's collision box representation (e.g., a block at y=10 occupies space from 10 to 11).
blockGeometry.translate(0.5, 0.5, 0.5);

const materials: Record<BlockType, THREE.Material> = {
    grass: new THREE.MeshLambertMaterial({ color: 0x4a7c59 }),
    dirt: new THREE.MeshLambertMaterial({ color: 0x8b4513 }),
    stone: new THREE.MeshLambertMaterial({ color: 0x696969 }),
    water: new THREE.MeshLambertMaterial({ color: 0x006994, transparent: true, opacity: 0.7 }),
    wood: new THREE.MeshLambertMaterial({ color: 0x966F33 }),
    leaves: new THREE.MeshLambertMaterial({ color: 0x228b22, transparent: true, opacity: 0.8 }),
    sand: new THREE.MeshLambertMaterial({ color: 0xf4a460 }),
};

export const Game: React.FC<GameProps> = ({ onStatsUpdate, selectedBlock }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const threeState = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    raycaster: THREE.Raycaster;
  } | null>(null);

  const worldState = useRef<WorldState>({
    chunks: new Map<string, Chunk>(),
    loadedChunks: new Set<string>(),
  });

  const playerState = useRef<Player>({
    position: new THREE.Vector3(0, WORLD_HEIGHT, 0),
    velocity: new THREE.Vector3(),
    onGround: false,
    flying: false,
    cameraMode: 'third',
    model: null,
    rotationY: 0,
  });

  const cameraControls = useRef<ThirdPersonCameraControls>({
    distance: 5,
    angleH: 0,
    angleV: 0.3,
    height: 3,
    lookOffsetY: 1,
    forwardOffset: 2,
  });

  const inputState = useRef<InputState>({
    keys: {},
    mouse: { x: 0, y: 0, sensitivity: 0.002, locked: false },
  });
  
  const gameState = useRef<GameState>({
    lastTime: performance.now(),
    frames: 0,
    timeAccumulator: 0,
    animationFrameId: 0,
    chunkUpdateTimer: 0,
  });

  const selectedBlockRef = useRef(selectedBlock);
  useEffect(() => {
    selectedBlockRef.current = selectedBlock;
  }, [selectedBlock]);
  
  const renderChunk = useCallback((chunk: Chunk, scene: THREE.Scene) => {
    if (chunk.loaded || !chunk.mesh) return;
  
    const instancedMeshes: { [key in BlockType]?: THREE.InstancedMesh } = {};
  
    chunk.blocks.forEach((blockType, key) => {
      if (!instancedMeshes[blockType]) {
        instancedMeshes[blockType] = new THREE.InstancedMesh(
          blockGeometry,
          materials[blockType],
          CHUNK_SIZE * CHUNK_SIZE * WORLD_HEIGHT 
        );
        instancedMeshes[blockType]!.count = 0;
        instancedMeshes[blockType]!.name = blockType;
      }
  
      const mesh = instancedMeshes[blockType]!;
      const instanceId = mesh.count;
      const [x, y, z] = key.split(',').map(Number);
      const matrix = new THREE.Matrix4();
      matrix.setPosition(
        chunk.x * CHUNK_SIZE + x,
        y,
        chunk.z * CHUNK_SIZE + z
      );
      mesh.setMatrixAt(instanceId, matrix);
      mesh.count++;
    });
  
    Object.values(instancedMeshes).forEach(mesh => {
      mesh.instanceMatrix.needsUpdate = true;
      chunk.mesh!.add(mesh);
    });
  
    scene.add(chunk.mesh);
    chunk.loaded = true;
  }, []);

  const updateChunks = useCallback((camera: THREE.Camera, scene: THREE.Scene) => {
    const { chunks, loadedChunks } = worldState.current;
    const playerChunkX = Math.floor(camera.position.x / CHUNK_SIZE);
    const playerChunkZ = Math.floor(camera.position.z / CHUNK_SIZE);

    const newLoadedChunks = new Set<string>();

    for (let dx = -RENDER_DISTANCE; dx <= RENDER_DISTANCE; dx++) {
      for (let dz = -RENDER_DISTANCE; dz <= RENDER_DISTANCE; dz++) {
        const chunkX = playerChunkX + dx;
        const chunkZ = playerChunkZ + dz;
        const chunkKey = `${chunkX},${chunkZ}`;
        
        const distance = Math.sqrt(dx * dx + dz * dz);
        if (distance <= RENDER_DISTANCE) {
          newLoadedChunks.add(chunkKey);
          
          if (!loadedChunks.has(chunkKey)) {
            let chunk = chunks.get(chunkKey);
            if (!chunk) {
              chunk = generateChunkData(chunkX, chunkZ);
              chunks.set(chunkKey, chunk);
            }
            renderChunk(chunk, scene);
            loadedChunks.add(chunkKey);
          }
        }
      }
    }

    loadedChunks.forEach(chunkKey => {
      if (!newLoadedChunks.has(chunkKey)) {
        const chunk = chunks.get(chunkKey);
        if (chunk && chunk.loaded && chunk.mesh) {
          scene.remove(chunk.mesh);
          chunk.mesh.children.forEach(child => {
            if (child instanceof THREE.InstancedMesh) {
              child.dispose();
            }
          });
          chunk.loaded = false;
        }
        loadedChunks.delete(chunkKey);
      }
    });

  }, [renderChunk]);

  const updateCamera = useCallback(() => {
    if (!threeState.current) return;
    const { camera } = threeState.current;
    const player = playerState.current;

    if (player.cameraMode === 'third') {
        const { distance, height, angleH, angleV, forwardOffset, lookOffsetY } = cameraControls.current;

        // Direction vector from camera angles
        const dir = new THREE.Vector3(
            Math.sin(angleH) * Math.cos(angleV),
            Math.sin(angleV),
            Math.cos(angleH) * Math.cos(angleV)
        );

        // Calculate camera position (behind the player)
        const cameraPosition = new THREE.Vector3(
            player.position.x - dir.x * distance,
            player.position.y + height - dir.y * distance,
            player.position.z - dir.z * distance
        );
        camera.position.copy(cameraPosition);

        // Calculate look-at target (slightly in front of and above the player)
        const lookAtTarget = new THREE.Vector3(
            player.position.x,
            player.position.y + 1.5 + lookOffsetY,
            player.position.z
        );
        camera.lookAt(lookAtTarget);

        if (player.model) player.model.visible = true;
    } else { // First person
        const { mouse } = inputState.current;
        camera.position.copy(player.position);
        camera.position.y += EYE_HEIGHT;

        camera.rotation.order = 'YXZ';
        camera.rotation.y = mouse.x;
        camera.rotation.x = mouse.y;
        camera.rotation.z = 0; // Prevent camera roll
        
        if (player.model) {
            player.model.visible = false;
            // Sync model rotation for quick camera switch
            player.rotationY = mouse.x; 
        }
    }
  }, []);

  const gameLoop = useCallback((time: number) => {
    if (!threeState.current) return;
    const { scene, camera, renderer } = threeState.current;
    const { lastTime } = gameState.current;

    const dt = Math.min((time - lastTime) / 1000, 0.1);
    gameState.current.lastTime = time;

    updateMovement(dt, playerState.current, inputState.current.keys, camera, worldState.current.chunks, cameraControls.current);
    updateCamera();

    gameState.current.chunkUpdateTimer += dt;
    if (gameState.current.chunkUpdateTimer > 0.3) {
      updateChunks(camera, scene);
      gameState.current.chunkUpdateTimer = 0;
    }
    
    gameState.current.timeAccumulator += dt;
    gameState.current.frames++;
    if (gameState.current.timeAccumulator >= 0.5) {
      const fps = Math.round(gameState.current.frames / gameState.current.timeAccumulator);
      const pos = playerState.current.position;
      const playerChunkX = Math.floor(pos.x / CHUNK_SIZE);
      const playerChunkZ = Math.floor(pos.z / CHUNK_SIZE);
      onStatsUpdate({
        fps,
        position: `${Math.floor(pos.x)}, ${Math.floor(pos.y)}, ${Math.floor(pos.z)}`,
        chunk: `${playerChunkX}, ${playerChunkZ}`,
        mode: playerState.current.flying ? 'Flying' : 'Survival',
      });
      gameState.current.timeAccumulator = 0;
      gameState.current.frames = 0;
    }

    renderer.render(scene, camera);
    gameState.current.animationFrameId = requestAnimationFrame(gameLoop);
  }, [onStatsUpdate, updateChunks, updateCamera]);


  useEffect(() => {
    if (!mountRef.current) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: false });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x87CEEB);
    mountRef.current.appendChild(renderer.domElement);
    
    const steveModel = createSteveModel();
    scene.add(steveModel);
    playerState.current.model = steveModel;
    
    scene.fog = new THREE.Fog(0x87CEEB, 80, RENDER_DISTANCE * CHUNK_SIZE * 0.9);
    
    const ambientLight = new THREE.AmbientLight(0xcccccc, 0.7);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(50, 100, 50);
    scene.add(directionalLight);

    const raycaster = new THREE.Raycaster();
    raycaster.far = 6;

    threeState.current = { scene, camera, renderer, raycaster };
    camera.position.copy(playerState.current.position);

    const handleResize = () => {
        if (!threeState.current) return;
        const { camera, renderer } = threeState.current;
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
        inputState.current.keys[e.code] = true;
        if (e.code === 'KeyF') {
            playerState.current.flying = !playerState.current.flying;
        }
        if (e.code === 'KeyC') {
            const player = playerState.current;
            const { mouse } = inputState.current;
            if (player.cameraMode === 'third') {
                player.cameraMode = 'first';
                mouse.x = player.rotationY;
                mouse.y = cameraControls.current.angleV;
            } else {
                player.cameraMode = 'third';
                cameraControls.current.angleH = player.rotationY;
                cameraControls.current.angleV = mouse.y;
            }
        }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
        inputState.current.keys[e.code] = false;
    };
    const handleMouseMove = (e: MouseEvent) => {
        if (inputState.current.mouse.locked) {
            const player = playerState.current;
            const sensitivity = inputState.current.mouse.sensitivity;

            if (player.cameraMode === 'third') {
                cameraControls.current.angleH -= e.movementX * sensitivity;
                cameraControls.current.angleV -= e.movementY * sensitivity;
                
                const V_LIMIT = Math.PI / 2 - 0.1;
                cameraControls.current.angleV = Math.max(-V_LIMIT, Math.min(V_LIMIT, cameraControls.current.angleV));
            } else {
                const { mouse } = inputState.current;
                mouse.x -= e.movementX * sensitivity;
                mouse.y -= e.movementY * sensitivity;

                const V_LIMIT = Math.PI / 2 - 0.01;
                mouse.y = Math.max(-V_LIMIT, Math.min(V_LIMIT, mouse.y));
            }
        }
    };

    const handlePointerLockChange = () => {
        inputState.current.mouse.locked = document.pointerLockElement === renderer.domElement;
    };

    const handleMouseClick = (e: MouseEvent) => {
        if (!threeState.current || !inputState.current.mouse.locked) {
            if (e.target === renderer.domElement) {
                renderer.domElement.requestPointerLock();
            }
            return;
        }

        const { scene, camera, raycaster } = threeState.current;
        raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
        const intersects = raycaster.intersectObjects(scene.children, true);

        if (intersects.length > 0) {
            const intersection = intersects[0];
            const point = intersection.point;
            const normal = intersection.face!.normal;

            const epsilon = 0.0001;
            let blockX, blockY, blockZ;

            if (e.button === 0) { // Left click - break block
                const breakPos = point.clone().addScaledVector(normal, -epsilon);
                blockX = Math.floor(breakPos.x);
                blockY = Math.floor(breakPos.y);
                blockZ = Math.floor(breakPos.z);
            } else if (e.button === 2) { // Right click - place block
                const placePos = point.clone().addScaledVector(normal, epsilon);
                blockX = Math.floor(placePos.x);
                blockY = Math.floor(placePos.y);
                blockZ = Math.floor(placePos.z);
            } else {
                return;
            }
            
            const newBlockType = e.button === 0 ? null : selectedBlockRef.current;
            setBlockInChunk(worldState.current.chunks, blockX, blockY, blockZ, newBlockType);

            const chunkX = Math.floor(blockX / CHUNK_SIZE);
            const chunkZ = Math.floor(blockZ / CHUNK_SIZE);
            const chunkKey = `${chunkX},${chunkZ}`;
            const chunk = worldState.current.chunks.get(chunkKey);
            if (chunk && chunk.mesh) {
                scene.remove(chunk.mesh);
                chunk.loaded = false;
                chunk.mesh = new THREE.Group();
                renderChunk(chunk, scene);
            }
        }
    };
    
    const handleWheel = (e: WheelEvent) => {
        if (playerState.current.cameraMode === 'third' && e.ctrlKey) {
            e.preventDefault();
            const zoomSpeed = 0.5;
            cameraControls.current.distance += e.deltaY > 0 ? zoomSpeed : -zoomSpeed;
            cameraControls.current.distance = Math.max(2, Math.min(15, cameraControls.current.distance));
        }
    };
    
    window.addEventListener('resize', handleResize);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('pointerlockchange', handlePointerLockChange);
    document.addEventListener('wheel', handleWheel, { passive: false });
    renderer.domElement.addEventListener('mousedown', handleMouseClick);
    
    gameState.current.animationFrameId = requestAnimationFrame(gameLoop);

    return () => {
        cancelAnimationFrame(gameState.current.animationFrameId);
        window.removeEventListener('resize', handleResize);
        document.removeEventListener('keydown', handleKeyDown);
        document.removeEventListener('keyup', handleKeyUp);
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('pointerlockchange', handlePointerLockChange);
        document.removeEventListener('wheel', handleWheel);
        renderer.domElement.removeEventListener('mousedown', handleMouseClick);
        mountRef.current?.removeChild(renderer.domElement);
        renderer.dispose();
    };
  }, [gameLoop, renderChunk, updateCamera]);

  return <div ref={mountRef} className="w-full h-full cursor-crosshair" />;
};
