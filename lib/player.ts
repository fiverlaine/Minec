
import * as THREE from 'three';
import type { Player, Chunk, ThirdPersonCameraControls } from '../types';
import { getBlockAtPosition } from './world';
import { animateSteve } from './steve';
import { PLAYER_HEIGHT, PLAYER_WIDTH } from './constants';

const PLAYER_SPEED = 5;
const PLAYER_JUMP_POWER = 8;
const GRAVITY = 30;
const MAX_FALL_SPEED = 50;

export function updateMovement(
  dt: number,
  player: Player,
  keys: Record<string, boolean>,
  camera: THREE.Camera,
  chunks: Map<string, Chunk>,
  cameraControls: ThirdPersonCameraControls
) {
  const direction = new THREE.Vector3();
  let isMoving = false;

  const hasMovementInput = keys['KeyW'] || keys['KeyS'] || keys['KeyA'] || keys['KeyD'];

  if (hasMovementInput) {
    isMoving = true;
    if (player.cameraMode === 'third') {
      const angleH = cameraControls.angleH;
      // The "forward" direction is the direction the camera is looking, projected on the XZ plane.
      const forward = new THREE.Vector3(Math.sin(angleH), 0, Math.cos(angleH));
      // The "right" vector is 90 degrees clockwise from "forward".
      const right = new THREE.Vector3(forward.z, 0, -forward.x);
      
      const moveDirection = new THREE.Vector3();
      if (keys['KeyW']) moveDirection.add(forward);
      if (keys['KeyS']) moveDirection.sub(forward);
      // Corrected inverted A/D controls
      if (keys['KeyA']) moveDirection.add(right);
      if (keys['KeyD']) moveDirection.sub(right);

      direction.copy(moveDirection).normalize();
      
      const targetRotation = Math.atan2(direction.x, direction.z);
      const rotationSpeed = 10 * dt;
      let diff = targetRotation - player.rotationY;
      if (diff > Math.PI) diff -= 2 * Math.PI;
      if (diff < -Math.PI) diff += 2 * Math.PI;
      player.rotationY += diff * rotationSpeed;
    } else { // First person
      const forward = new THREE.Vector3();
      camera.getWorldDirection(forward);
      forward.y = 0;
      forward.normalize();
      
      const right = new THREE.Vector3().crossVectors(camera.up, forward).negate();
      
      const moveDirection = new THREE.Vector3();
      if (keys['KeyW']) moveDirection.add(forward);
      if (keys['KeyS']) moveDirection.sub(forward);
      if (keys['KeyA']) moveDirection.sub(right);
      if (keys['KeyD']) moveDirection.add(right);

      direction.copy(moveDirection).normalize();
    }
  }
  
  const speedMultiplier = keys['ShiftLeft'] ? 2 : 1;
  const currentSpeed = (player.flying ? PLAYER_SPEED * 2 : PLAYER_SPEED) * speedMultiplier;

  player.velocity.x = direction.x * currentSpeed;
  player.velocity.z = direction.z * currentSpeed;

  // --- Ground Check ---
  const groundCheckPos = player.position.clone();
  groundCheckPos.y -= 0.01;
  player.onGround = checkCollision(groundCheckPos, chunks);

  // --- Flying / Gravity ---
  if (player.flying) {
    player.velocity.y = 0;
    if (keys['Space']) player.velocity.y = currentSpeed;
    if (keys['ShiftLeft']) player.velocity.y = -currentSpeed;
    player.onGround = false;
  } else {
    if (player.onGround) {
        player.velocity.y = Math.max(0, player.velocity.y);
    }
    
    player.velocity.y -= GRAVITY * dt;
    player.velocity.y = Math.max(-MAX_FALL_SPEED, player.velocity.y);

    if (keys['Space'] && player.onGround) {
      player.velocity.y = PLAYER_JUMP_POWER;
      player.onGround = false;
    }
  }
  
  const moveVector = player.velocity.clone().multiplyScalar(dt);
  let newPosition = player.position.clone();
  const epsilon = 0.001;

  // --- Collision Resolution ---
  newPosition.x += moveVector.x;
  if (checkCollision(newPosition, chunks)) {
      if (moveVector.x > 0) newPosition.x = Math.floor(newPosition.x + PLAYER_WIDTH / 2) - PLAYER_WIDTH / 2 - epsilon;
      else newPosition.x = Math.ceil(newPosition.x - PLAYER_WIDTH / 2) + PLAYER_WIDTH / 2 + epsilon;
  }

  newPosition.z += moveVector.z;
  if (checkCollision(newPosition, chunks)) {
      if (moveVector.z > 0) newPosition.z = Math.floor(newPosition.z + PLAYER_WIDTH / 2) - PLAYER_WIDTH / 2 - epsilon;
      else newPosition.z = Math.ceil(newPosition.z - PLAYER_WIDTH / 2) + PLAYER_WIDTH / 2 + epsilon;
  }

  newPosition.y += moveVector.y;
  if (checkCollision(newPosition, chunks)) {
      if (moveVector.y < 0) { // Falling
          newPosition.y = Math.ceil(newPosition.y);
          player.onGround = true;
          player.velocity.y = 0;
      } else if (moveVector.y > 0) { // Jumping
          newPosition.y = Math.floor(newPosition.y + PLAYER_HEIGHT) - PLAYER_HEIGHT - epsilon;
          player.velocity.y = 0;
      }
  }
  
  player.position.copy(newPosition);

  // --- Model Update ---
  if (player.model) {
      player.model.position.copy(player.position);
      player.model.rotation.y = player.rotationY;
      animateSteve(player.model, dt, isMoving);
  }
}

function checkCollision(pos: THREE.Vector3, chunks: Map<string, Chunk>): boolean {
    const playerBoundingBox = new THREE.Box3(
        new THREE.Vector3(pos.x - PLAYER_WIDTH / 2, pos.y, pos.z - PLAYER_WIDTH / 2),
        new THREE.Vector3(pos.x + PLAYER_WIDTH / 2, pos.y + PLAYER_HEIGHT, pos.z + PLAYER_WIDTH / 2)
    );

    const minX = Math.floor(playerBoundingBox.min.x);
    const maxX = Math.ceil(playerBoundingBox.max.x);
    const minY = Math.floor(playerBoundingBox.min.y);
    const maxY = Math.ceil(playerBoundingBox.max.y);
    const minZ = Math.floor(playerBoundingBox.min.z);
    const maxZ = Math.ceil(playerBoundingBox.max.z);

    for (let y = minY; y < maxY; y++) {
        for (let x = minX; x < maxX; x++) {
            for (let z = minZ; z < maxZ; z++) {
                const block = getBlockAtPosition(chunks, x, y, z);
                if (block && block !== 'water') {
                    const blockBox = new THREE.Box3(
                        new THREE.Vector3(x, y, z),
                        new THREE.Vector3(x + 1, y + 1, z + 1)
                    );
                    if (playerBoundingBox.intersectsBox(blockBox)) {
                        return true;
                    }
                }
            }
        }
    }
    return false;
}