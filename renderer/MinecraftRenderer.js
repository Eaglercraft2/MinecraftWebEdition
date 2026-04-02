// src/elge/minecraft/renderer/MinecraftRenderer.js

export class MinecraftRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    
    if (!this.gl) {
      throw new Error('WebGL not supported');
    }

    this.program = null;
    this.buffers = {};
    this.camera = {
      position: [0, 70, 0],
      rotation: [0, 0],
      fov: 75,
      near: 0.1,
      far: 500
    };

    this.initShaders();
    this.initBuffers();
    this.resize();

    // Enable depth testing
    this.gl.enable(this.gl.DEPTH_TEST);
    this.gl.depthFunc(this.gl.LEQUAL);
    
    // Enable backface culling
    this.gl.enable(this.gl.CULL_FACE);
    this.gl.cullFace(this.gl.BACK);
  }

  initShaders() {
    const vertexShaderSource = `
      attribute vec3 aPosition;
      attribute vec4 aColor;
      
      uniform mat4 uProjection;
      uniform mat4 uView;
      uniform mat4 uModel;
      
      varying vec4 vColor;
      
      void main() {
        gl_Position = uProjection * uView * uModel * vec4(aPosition, 1.0);
        vColor = aColor;
        
        // Simple fog calculation
        float depth = gl_Position.z / gl_Position.w;
        float fogFactor = clamp((80.0 - depth) / 60.0, 0.0, 1.0);
        vColor.rgb = mix(vec3(0.6, 0.8, 1.0), vColor.rgb, fogFactor);
      }
    `;

    const fragmentShaderSource = `
      precision mediump float;
      varying vec4 vColor;
      
      void main() {
        gl_FragColor = vColor;
      }
    `;

    const vertexShader = this.compileShader(vertexShaderSource, this.gl.VERTEX_SHADER);
    const fragmentShader = this.compileShader(fragmentShaderSource, this.gl.FRAGMENT_SHADER);

    this.program = this.gl.createProgram();
    this.gl.attachShader(this.program, vertexShader);
    this.gl.attachShader(this.program, fragmentShader);
    this.gl.linkProgram(this.program);

    if (!this.gl.getProgramParameter(this.program, this.gl.LINK_STATUS)) {
      console.error('Shader program failed to link:', this.gl.getProgramInfoLog(this.program));
    }

    this.gl.useProgram(this.program);

    // Get attribute and uniform locations
    this.locations = {
      aPosition: this.gl.getAttribLocation(this.program, 'aPosition'),
      aColor: this.gl.getAttribLocation(this.program, 'aColor'),
      uProjection: this.gl.getUniformLocation(this.program, 'uProjection'),
      uView: this.gl.getUniformLocation(this.program, 'uView'),
      uModel: this.gl.getUniformLocation(this.program, 'uModel')
    };
  }

  compileShader(source, type) {
    const shader = this.gl.createShader(type);
    this.gl.shaderSource(shader, source);
    this.gl.compileShader(shader);

    if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
      console.error('Shader compilation error:', this.gl.getShaderInfoLog(shader));
      this.gl.deleteShader(shader);
      return null;
    }

    return shader;
  }

  initBuffers() {
    this.buffers.position = this.gl.createBuffer();
    this.buffers.color = this.gl.createBuffer();
    this.buffers.index = this.gl.createBuffer();
  }

  updateMesh(meshData) {
    // Position buffer
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.buffers.position);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, meshData.vertices, this.gl.STATIC_DRAW);

    // Color buffer
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.buffers.color);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, meshData.colors, this.gl.STATIC_DRAW);

    // Index buffer
    this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, this.buffers.index);
    this.gl.bufferData(this.gl.ELEMENT_ARRAY_BUFFER, meshData.indices, this.gl.STATIC_DRAW);

    this.indexCount = meshData.indices.length;
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = this.canvas.clientWidth * dpr;
    this.canvas.height = this.canvas.clientHeight * dpr;
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  render() {
    this.gl.clearColor(0.6, 0.8, 1.0, 1.0); // Sky blue
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);

    if (!this.indexCount) return;

    this.gl.useProgram(this.program);

    // Set up projection matrix
    const projection = this.createPerspectiveMatrix(
      this.camera.fov * Math.PI / 180,
      this.canvas.width / this.canvas.height,
      this.camera.near,
      this.camera.far
    );
    this.gl.uniformMatrix4fv(this.locations.uProjection, false, projection);

    // Set up view matrix
    const view = this.createViewMatrix();
    this.gl.uniformMatrix4fv(this.locations.uView, false, view);

    // Model matrix (identity for now)
    const model = this.createIdentityMatrix();
    this.gl.uniformMatrix4fv(this.locations.uModel, false, model);

    // Bind position buffer
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.buffers.position);
    this.gl.enableVertexAttribArray(this.locations.aPosition);
    this.gl.vertexAttribPointer(this.locations.aPosition, 3, this.gl.FLOAT, false, 0, 0);

    // Bind color buffer
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.buffers.color);
    this.gl.enableVertexAttribArray(this.locations.aColor);
    this.gl.vertexAttribPointer(this.locations.aColor, 4, this.gl.FLOAT, false, 0, 0);

    // Bind index buffer and draw
    this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, this.buffers.index);
    this.gl.drawElements(this.gl.TRIANGLES, this.indexCount, this.gl.UNSIGNED_SHORT, 0);
  }

  createPerspectiveMatrix(fov, aspect, near, far) {
    const f = 1.0 / Math.tan(fov / 2);
    const rangeInv = 1 / (near - far);

    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (near + far) * rangeInv, -1,
      0, 0, near * far * rangeInv * 2, 0
    ]);
  }

  createViewMatrix() {
    const pos = this.camera.position;
    const rot = this.camera.rotation;

    // Rotation matrices
    const cosYaw = Math.cos(rot[0]);
    const sinYaw = Math.sin(rot[0]);
    const cosPitch = Math.cos(rot[1]);
    const sinPitch = Math.sin(rot[1]);

    // Camera forward vector
    const forward = [
      sinYaw * cosPitch,
      sinPitch,
      -cosYaw * cosPitch
    ];

    // Camera up vector
    const up = [0, 1, 0];

    // Camera right vector
    const right = [
      cosYaw,
      0,
      sinYaw
    ];

    // View matrix
    return new Float32Array([
      right[0], up[0], -forward[0], 0,
      right[1], up[1], -forward[1], 0,
      right[2], up[2], -forward[2], 0,
      -(right[0] * pos[0] + right[1] * pos[1] + right[2] * pos[2]),
      -(up[0] * pos[0] + up[1] * pos[1] + up[2] * pos[2]),
      forward[0] * pos[0] + forward[1] * pos[1] + forward[2] * pos[2],
      1
    ]);
  }

  createIdentityMatrix() {
    return new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1
    ]);
  }

  setCamera(position, rotation) {
    this.camera.position = position;
    this.camera.rotation = rotation;
  }
}
