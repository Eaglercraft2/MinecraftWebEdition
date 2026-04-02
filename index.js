// src/elge/minecraft/MinecraftGame.js

import { WorldGenerator } from './world/WorldGenerator.js';
import { ChunkMesh } from './world/ChunkMesh.js';
import { MinecraftRenderer } from './renderer/MinecraftRenderer.js';
import { PlayerController } from './player/PlayerController.js';

export class MinecraftGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new MinecraftRenderer(canvas);
    this.worldGen = new WorldGenerator();
    this.player = new PlayerController();
    this.chunks = new Map();
    this.running = false;

    // Request pointer lock on canvas click
    this.player.requestPointerLock(canvas);

    // Handle window resize
    window.addEventListener('resize', () => {
      this.renderer.resize();
    });

    // Generate initial chunks
    this.generateChunksAroundPlayer();
  }

  generateChunksAroundPlayer() {
    const [playerChunkX, playerChunkZ] = this.player.getChunkPosition();
    const renderDistance = 3; // chunks in each direction

    for (let cx = playerChunkX - renderDistance; cx <= playerChunkX + renderDistance; cx++) {
      for (let cz = playerChunkZ - renderDistance; cz <= playerChunkZ + renderDistance; cz++) {
        const key = `${cx},${cz}`;
        
        if (!this.chunks.has(key)) {
          this.generateChunk(cx, cz);
        }
      }
    }
  }

  generateChunk(chunkX, chunkZ) {
    const key = `${chunkX},${chunkZ}`;
    
    // Generate terrain data
    const blocks = this.worldGen.generateChunk(chunkX, chunkZ);
    
    // Build mesh
    const mesh = new ChunkMesh();
    mesh.buildFromChunk(blocks);
    
    this.chunks.set(key, {
      blocks,
      mesh: mesh.getMeshData(),
      position: [chunkX * 16, 0, chunkZ * 16]
    });

    // Update renderer with combined mesh
    this.updateRendererMesh();
  }

  updateRendererMesh() {
    // Combine all chunk meshes into one (simplified approach)
    const [playerChunkX, playerChunkZ] = this.player.getChunkPosition();
    const renderDistance = 3;

    let allVertices = [];
    let allColors = [];
    let allIndices = [];
    let indexOffset = 0;

    for (let cx = playerChunkX - renderDistance; cx <= playerChunkX + renderDistance; cx++) {
      for (let cz = playerChunkZ - renderDistance; cz <= playerChunkZ + renderDistance; cz++) {
        const key = `${cx},${cz}`;
        const chunk = this.chunks.get(key);
        
        if (!chunk) continue;

        const offsetX = cx * 16;
        const offsetZ = cz * 16;

        // Offset vertices by chunk position
        for (let i = 0; i < chunk.mesh.vertices.length; i += 3) {
          allVertices.push(
            chunk.mesh.vertices[i] + offsetX,
            chunk.mesh.vertices[i + 1],
            chunk.mesh.vertices[i + 2] + offsetZ
          );
        }

        // Copy colors
        for (let i = 0; i < chunk.mesh.colors.length; i++) {
          allColors.push(chunk.mesh.colors[i]);
        }

        // Offset and copy indices
        for (let i = 0; i < chunk.mesh.indices.length; i++) {
          allIndices.push(chunk.mesh.indices[i] + indexOffset);
        }

        indexOffset += chunk.mesh.vertices.length / 3;
      }
    }

    // Update renderer
    this.renderer.updateMesh({
      vertices: new Float32Array(allVertices),
      colors: new Float32Array(allColors),
      indices: new Uint16Array(allIndices)
    });
  }

  update() {
    if (!this.running) return;

    // Update player
    this.player.update(this.worldGen);

    // Generate new chunks if player moved
    this.generateChunksAroundPlayer();

    // Update camera
    const camera = this.player.getCamera();
    this.renderer.setCamera(camera.position, camera.rotation);

    // Render
    this.renderer.render();

    // Continue loop
    requestAnimationFrame(() => this.update());
  }

  start() {
    if (this.running) return;
    this.running = true;
    console.log('[Minecraft] Game started');
    this.update();
  }

  stop() {
    this.running = false;
    console.log('[Minecraft] Game stopped');
  }

  getInfo() {
    const pos = this.player.getPosition();
    const [chunkX, chunkZ] = this.player.getChunkPosition();
    
    return {
      position: `X: ${pos[0].toFixed(1)}, Y: ${pos[1].toFixed(1)}, Z: ${pos[2].toFixed(1)}`,
      chunk: `Chunk: ${chunkX}, ${chunkZ}`,
      chunks: `Loaded: ${this.chunks.size}`,
      fps: '60' // Simplified
    };
  }
}
