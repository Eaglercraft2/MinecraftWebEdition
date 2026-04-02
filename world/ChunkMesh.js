// src/elge/minecraft/world/ChunkMesh.js

export class ChunkMesh {
  constructor() {
    this.vertices = [];
    this.colors = [];
    this.indices = [];
    this.vertexCount = 0;
  }

  // Block type colors (grass, stone, dirt, etc)
  static BLOCK_COLORS = {
    0: [0, 0, 0, 0],           // Air (transparent)
    1: [0.5, 0.5, 0.5, 1],     // Stone (gray)
    2: [0.2, 0.8, 0.2, 1],     // Grass (green)
    3: [0.6, 0.4, 0.2, 1],     // Dirt (brown)
    4: [0.7, 0.5, 0.3, 1],     // Wood (tan)
    5: [0.2, 0.6, 0.2, 1],     // Leaves (dark green)
  };

  // Face vertices (for cube)
  static FACE_VERTICES = {
    top: [
      [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]
    ],
    bottom: [
      [-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, -0.5, -0.5]
    ],
    front: [
      [-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]
    ],
    back: [
      [0.5, -0.5, -0.5], [-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5]
    ],
    left: [
      [-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, 0.5, -0.5]
    ],
    right: [
      [0.5, -0.5, 0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5]
    ]
  };

  // Check if block is solid (not air)
  isSolid(blockType) {
    return blockType !== 0;
  }

  // Add a face to the mesh
  addFace(x, y, z, face, blockType) {
    const faceVerts = ChunkMesh.FACE_VERTICES[face];
    const color = ChunkMesh.BLOCK_COLORS[blockType] || [1, 0, 1, 1]; // Magenta for unknown

    const baseIndex = this.vertexCount;

    // Add vertices
    for (let i = 0; i < 4; i++) {
      this.vertices.push(
        x + faceVerts[i][0],
        y + faceVerts[i][1],
        z + faceVerts[i][2]
      );
      this.colors.push(...color);
    }

    // Add indices for two triangles (quad)
    this.indices.push(
      baseIndex, baseIndex + 1, baseIndex + 2,
      baseIndex, baseIndex + 2, baseIndex + 3
    );

    this.vertexCount += 4;
  }

  // Build mesh from chunk data
  buildFromChunk(blocks, chunkSize = 16) {
    this.vertices = [];
    this.colors = [];
    this.indices = [];
    this.vertexCount = 0;

    const height = 128;

    // Helper to get block at position
    const getBlock = (x, y, z) => {
      if (x < 0 || x >= chunkSize || y < 0 || y >= height || z < 0 || z >= chunkSize) {
        return 0; // Air outside chunk
      }
      return blocks[x + z * chunkSize + y * chunkSize * chunkSize];
    };

    // Generate mesh (only visible faces)
    for (let x = 0; x < chunkSize; x++) {
      for (let y = 0; y < height; y++) {
        for (let z = 0; z < chunkSize; z++) {
          const block = getBlock(x, y, z);
          if (!this.isSolid(block)) continue;

          // Check each face
          if (!this.isSolid(getBlock(x, y + 1, z))) this.addFace(x, y, z, 'top', block);
          if (!this.isSolid(getBlock(x, y - 1, z))) this.addFace(x, y, z, 'bottom', block);
          if (!this.isSolid(getBlock(x, y, z + 1))) this.addFace(x, y, z, 'front', block);
          if (!this.isSolid(getBlock(x, y, z - 1))) this.addFace(x, y, z, 'back', block);
          if (!this.isSolid(getBlock(x - 1, y, z))) this.addFace(x, y, z, 'left', block);
          if (!this.isSolid(getBlock(x + 1, y, z))) this.addFace(x, y, z, 'right', block);
        }
      }
    }
  }

  // Get mesh data for rendering
  getMeshData() {
    return {
      vertices: new Float32Array(this.vertices),
      colors: new Float32Array(this.colors),
      indices: new Uint16Array(this.indices)
    };
  }
}
