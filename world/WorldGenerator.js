// src/elge/minecraft/world/WorldGenerator.js

export class WorldGenerator {
  constructor(seed = Math.random() * 10000) {
    this.seed = seed;
  }

  // Simple 2D Perlin-like noise function
  noise2D(x, z) {
    const n = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
    return n - Math.floor(n);
  }

  // Smooth noise for terrain height
  smoothNoise(x, z) {
    const corners = (
      this.noise2D(x - 1, z - 1) +
      this.noise2D(x + 1, z - 1) +
      this.noise2D(x - 1, z + 1) +
      this.noise2D(x + 1, z + 1)
    ) / 16;

    const sides = (
      this.noise2D(x - 1, z) +
      this.noise2D(x + 1, z) +
      this.noise2D(x, z - 1) +
      this.noise2D(x, z + 1)
    ) / 8;

    const center = this.noise2D(x, z) / 4;

    return corners + sides + center;
  }

  // Get terrain height at position
  getHeight(x, z) {
    const scale = 0.05;
    const octaves = 4;
    let height = 0;
    let amplitude = 30;
    let frequency = scale;

    for (let i = 0; i < octaves; i++) {
      height += this.smoothNoise(x * frequency + this.seed, z * frequency + this.seed) * amplitude;
      amplitude *= 0.5;
      frequency *= 2;
    }

    return Math.floor(height + 64); // Base height at y=64
  }

  // Get block type at position
  getBlockType(x, y, z) {
    const height = this.getHeight(x, z);

    if (y > height) return 0; // Air
    if (y === height) return 2; // Grass
    if (y > height - 4) return 3; // Dirt
    return 1; // Stone
  }

  // Generate a chunk of terrain
  generateChunk(chunkX, chunkZ, chunkSize = 16) {
    const blocks = new Uint8Array(chunkSize * 128 * chunkSize); // 128 height

    for (let x = 0; x < chunkSize; x++) {
      for (let z = 0; z < chunkSize; z++) {
        const worldX = chunkX * chunkSize + x;
        const worldZ = chunkZ * chunkSize + z;
        const height = this.getHeight(worldX, worldZ);

        for (let y = 0; y < 128; y++) {
          const idx = x + z * chunkSize + y * chunkSize * chunkSize;
          blocks[idx] = this.getBlockType(worldX, y, worldZ);
        }
      }
    }

    return blocks;
  }
}
