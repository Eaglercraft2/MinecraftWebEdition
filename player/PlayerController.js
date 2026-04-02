// src/elge/minecraft/player/PlayerController.js

export class PlayerController {
  constructor() {
    this.position = [0, 70, 0];
    this.rotation = [0, 0]; // [yaw, pitch]
    this.velocity = [0, 0, 0];
    
    this.moveSpeed = 0.15;
    this.lookSpeed = 0.002;
    this.jumpForce = 0.5;
    this.gravity = 0.02;
    
    this.isGrounded = false;
    this.keys = {};
    this.mouseLocked = false;
    
    this.initControls();
  }

  initControls() {
    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      
      if (e.code === 'Space' && this.isGrounded) {
        this.velocity[1] = this.jumpForce;
        this.isGrounded = false;
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    // Mouse controls
    document.addEventListener('pointerlockchange', () => {
      this.mouseLocked = document.pointerLockElement !== null;
    });

    document.addEventListener('mousemove', (e) => {
      if (!this.mouseLocked) return;

      this.rotation[0] += e.movementX * this.lookSpeed; // Yaw
      this.rotation[1] -= e.movementY * this.lookSpeed; // Pitch

      // Clamp pitch
      this.rotation[1] = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.rotation[1]));
    });
  }

  requestPointerLock(canvas) {
    canvas.addEventListener('click', () => {
      if (!this.mouseLocked) {
        canvas.requestPointerLock();
      }
    });
  }

  update(worldGenerator) {
    // Apply gravity
    this.velocity[1] -= this.gravity;

    // Movement
    const forward = [
      Math.sin(this.rotation[0]),
      0,
      -Math.cos(this.rotation[0])
    ];

    const right = [
      Math.cos(this.rotation[0]),
      0,
      Math.sin(this.rotation[0])
    ];

    let moveX = 0;
    let moveZ = 0;

    if (this.keys['KeyW']) {
      moveX += forward[0];
      moveZ += forward[2];
    }
    if (this.keys['KeyS']) {
      moveX -= forward[0];
      moveZ -= forward[2];
    }
    if (this.keys['KeyA']) {
      moveX -= right[0];
      moveZ -= right[2];
    }
    if (this.keys['KeyD']) {
      moveX += right[0];
      moveZ += right[2];
    }

    // Normalize movement
    const moveMag = Math.sqrt(moveX * moveX + moveZ * moveZ);
    if (moveMag > 0) {
      moveX = (moveX / moveMag) * this.moveSpeed;
      moveZ = (moveZ / moveMag) * this.moveSpeed;
    }

    this.velocity[0] = moveX;
    this.velocity[2] = moveZ;

    // Apply velocity
    this.position[0] += this.velocity[0];
    this.position[1] += this.velocity[1];
    this.position[2] += this.velocity[2];

    // Simple collision detection with terrain
    const groundHeight = worldGenerator.getHeight(
      Math.floor(this.position[0]),
      Math.floor(this.position[2])
    ) + 1.8; // Player height

    if (this.position[1] <= groundHeight) {
      this.position[1] = groundHeight;
      this.velocity[1] = 0;
      this.isGrounded = true;
    } else {
      this.isGrounded = false;
    }

    // Horizontal damping
    this.velocity[0] *= 0.8;
    this.velocity[2] *= 0.8;
  }

  getCamera() {
    return {
      position: [...this.position],
      rotation: [...this.rotation]
    };
  }

  getPosition() {
    return [...this.position];
  }

  getChunkPosition() {
    return [
      Math.floor(this.position[0] / 16),
      Math.floor(this.position[2] / 16)
    ];
  }
}
