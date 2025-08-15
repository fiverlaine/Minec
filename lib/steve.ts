
import * as THREE from 'three';

export function createSteveModel(): THREE.Group {
    const steve = new THREE.Group();

    // Materials from reference
    const skinMaterial = new THREE.MeshLambertMaterial({ color: 0xfdbcb4 });
    const shirtMaterial = new THREE.MeshLambertMaterial({ color: 0x71c5e8 });
    const pantsMaterial = new THREE.MeshLambertMaterial({ color: 0x29366f });
    const hairMaterial = new THREE.MeshLambertMaterial({ color: 0x8b4513 });
    const shoeMaterial = new THREE.MeshLambertMaterial({ color: 0x654321 });

    // Head
    const headGeometry = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    const head = new THREE.Mesh(headGeometry, skinMaterial);
    head.position.y = 1.75;
    steve.add(head);

    // Hair
    const hairGeometry = new THREE.BoxGeometry(0.52, 0.3, 0.52);
    const hair = new THREE.Mesh(hairGeometry, hairMaterial);
    // Slightly raise the hair to prevent z-fighting with the head
    hair.position.y = 1.851;
    steve.add(hair);

    // Body
    const bodyGeometry = new THREE.BoxGeometry(0.5, 0.75, 0.25);
    const body = new THREE.Mesh(bodyGeometry, shirtMaterial);
    body.position.y = 1.125;
    steve.add(body);

    // Arms (Player's perspective: Right arm is on +X)
    const armGeometry = new THREE.BoxGeometry(0.25, 0.75, 0.25);
    const rightArm = new THREE.Mesh(armGeometry, skinMaterial);
    rightArm.position.set(0.375, 1.125, 0);
    steve.add(rightArm);

    const leftArm = new THREE.Mesh(armGeometry, skinMaterial);
    leftArm.position.set(-0.375, 1.125, 0);
    steve.add(leftArm);

    // Legs & Shoes
    const legGeometry = new THREE.BoxGeometry(0.25, 0.75, 0.25);
    const shoeGeometry = new THREE.BoxGeometry(0.27, 0.1, 0.4);

    // Right Leg
    const rightLeg = new THREE.Mesh(legGeometry, pantsMaterial);
    rightLeg.position.set(0.125, 0.375, 0);
    const rightShoe = new THREE.Mesh(shoeGeometry, shoeMaterial);
    rightShoe.position.set(0, -0.375, 0.05); // Position relative to leg's center pivot
    rightLeg.add(rightShoe); // Parent shoe to the leg
    steve.add(rightLeg);
    
    // Left Leg
    const leftLeg = new THREE.Mesh(legGeometry, pantsMaterial);
    leftLeg.position.set(-0.125, 0.375, 0);
    const leftShoe = new THREE.Mesh(shoeGeometry, shoeMaterial);
    leftShoe.position.set(0, -0.375, 0.05); // Position relative to leg's center pivot
    leftLeg.add(leftShoe); // Parent shoe to the leg
    steve.add(leftLeg);

    steve.userData = {
        head,
        rightArm,
        leftArm,
        rightLeg,
        leftLeg,
        walkTime: 0
    };

    return steve;
}

export function animateSteve(model: THREE.Group, dt: number, isMoving: boolean) {
    const { head, rightArm, leftArm, rightLeg, leftLeg } = model.userData;
    if (!rightArm || !head) return;

    if (isMoving) {
        model.userData.walkTime += dt * 8; // Animation speed
        const walkTime = model.userData.walkTime;
        
        // Match reference animation: arms and opposite legs swing together
        rightArm.rotation.x = Math.sin(walkTime) * 0.5;
        leftArm.rotation.x = -Math.sin(walkTime) * 0.5;
        rightLeg.rotation.x = -Math.sin(walkTime) * 0.5;
        leftLeg.rotation.x = Math.sin(walkTime) * 0.5;
        
        // Add slight head bob
        head.rotation.y = Math.sin(walkTime * 0.5) * 0.1;
    } else {
        model.userData.walkTime = 0;
        // Smoothly return to neutral position
        rightArm.rotation.x *= 0.9;
        leftArm.rotation.x *= 0.9;
        rightLeg.rotation.x *= 0.9;
        leftLeg.rotation.x *= 0.9;
        head.rotation.y *= 0.9;
    }
}