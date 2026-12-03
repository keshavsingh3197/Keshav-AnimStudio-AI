// Self-contained offline WebGL2 3D Depth-Displaced Mesh & Parallax Camera Engine.
// Compatible with AnimStudio's render-3d-frames.mjs bridge (serves this script at /scene-3d.bundle.js).
(async function () {
  const reportError = async (msg) => {
    try {
      await fetch('/error', { method: 'POST', body: String(msg) });
    } catch { /* ignore */ }
  };

  try {
    const jobRes = await fetch('/job.json');
    if (!jobRes.ok) throw new Error(`Failed loading job.json: ${jobRes.status}`);
    const job = await jobRes.json();

    const width = Math.max(16, job.width | 0);
    const height = Math.max(16, job.height | 0);
    const fps = Math.max(1, job.fps | 0);
    const totalFrames = Math.max(1, job.totalFrames | 0);
    const depthScale = typeof job.depthScale === 'number' ? job.depthScale : 0.62;
    const cameraMode = (job.cameraMode || '3d-orbit-lr').toLowerCase();

    const canvas = document.getElementById('stage');
    canvas.width = width;
    canvas.height = height;

    const gl = canvas.getContext('webgl2', {
      preserveDrawingBuffer: true,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('WebGL2 context unavailable in headless browser');

    const loadImage = (src) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to decode scene image data URL'));
      img.src = src;
    });

    const colorImg = await loadImage(job.imageDataUrl);
    const colorTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, colorTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, colorImg);

    const depthTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, depthTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    if (job.depthDataUrl) {
      const dImg = await loadImage(job.depthDataUrl);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, dImg);
    } else {
      const dCanvas = buildHeuristicDepthCanvas(colorImg, 256, 256);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, dCanvas);
    }

    const vsSource = `#version 300 es
    precision highp float;
    layout(location = 0) in vec2 aUv;
    uniform sampler2D uDepthTex;
    uniform mat4 uViewProj;
    uniform float uAspect;
    uniform float uDepthScale;
    uniform float uOverscan;
    out vec2 vUv;
    out float vDepth;
    void main() {
      vUv = aUv;
      float d = texture(uDepthTex, aUv).r;
      vDepth = d;
      float x = (aUv.x * 2.0 - 1.0) * uAspect * uOverscan;
      float y = (aUv.y * 2.0 - 1.0) * uOverscan;
      // Edge taper avoids black gap at mesh border when orbiting
      float edgeMask = smoothstep(0.0, 0.06, aUv.x) * smoothstep(1.0, 0.94, aUv.x)
                     * smoothstep(0.0, 0.06, aUv.y) * smoothstep(1.0, 0.94, aUv.y);
      float z = (d - 0.32) * uDepthScale * (0.25 + 0.75 * edgeMask);
      gl_Position = uViewProj * vec4(x, y, z, 1.0);
    }`;

    const fsSource = `#version 300 es
    precision highp float;
    in vec2 vUv;
    in float vDepth;
    uniform sampler2D uColorTex;
    uniform sampler2D uDepthTex;
    uniform float uTime;
    uniform float uDepthScale;
    out vec4 outColor;

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    void main() {
      vec4 base = texture(uColorTex, vUv);
      vec2 eps = vec2(1.0 / 256.0, 1.0 / 256.0);
      float dL = texture(uDepthTex, vUv - vec2(eps.x, 0.0)).r;
      float dR = texture(uDepthTex, vUv + vec2(eps.x, 0.0)).r;
      float dD = texture(uDepthTex, vUv - vec2(0.0, eps.y)).r;
      float dU = texture(uDepthTex, vUv + vec2(0.0, eps.y)).r;
      vec3 norm = normalize(vec3((dL - dR) * uDepthScale * 3.0, (dD - dU) * uDepthScale * 3.0, 0.24));

      // Moving soft warm 3D key light + rim sheen
      vec3 lightDir = normalize(vec3(0.42 * cos(uTime * 1.4), 0.55, 0.75));
      float ndl = max(dot(norm, lightDir), 0.0);
      float rim = pow(1.0 - max(norm.z, 0.0), 2.2) * smoothstep(0.35, 0.9, vDepth);
      vec3 lit = base.rgb * (0.94 + 0.14 * ndl) + vec3(1.0, 0.88, 0.65) * rim * 0.09;

      // Subtle atmospheric depth contrast (near stays crisp, far receives gentle airy haze)
      float haze = clamp((0.35 - vDepth) * 0.16, 0.0, 0.12);
      lit = mix(lit, vec3(0.92, 0.95, 1.0), haze);

      // Gentle 3D floating sunlight motes in foreground volume
      vec2 grid = vUv * vec2(26.0, 16.0) + vec2(uTime * 0.35, -uTime * 0.22);
      vec2 id = floor(grid);
      vec2 f = fract(grid) - 0.5;
      float seed = hash21(id);
      if (seed > 0.93) {
        vec2 center = vec2(sin(uTime * 1.7 + seed * 12.0) * 0.22, cos(uTime * 1.3 + seed * 9.0) * 0.22);
        float dist = length(f - center);
        float glow = smoothstep(0.18, 0.0, dist) * (0.35 + 0.65 * vDepth) * 0.16;
        lit += vec3(1.0, 0.92, 0.72) * glow;
      }

      outColor = vec4(clamp(lit, 0.0, 1.0), 1.0);
    }`;

    const program = createProgram(gl, vsSource, fsSource);
    gl.useProgram(program);

    const mesh = buildGridMesh(gl, 200, 200);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.uvs, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    const locColor = gl.getUniformLocation(program, 'uColorTex');
    const locDepth = gl.getUniformLocation(program, 'uDepthTex');
    const locViewProj = gl.getUniformLocation(program, 'uViewProj');
    const locAspect = gl.getUniformLocation(program, 'uAspect');
    const locDepthScale = gl.getUniformLocation(program, 'uDepthScale');
    const locOverscan = gl.getUniformLocation(program, 'uOverscan');
    const locTime = gl.getUniformLocation(program, 'uTime');

    gl.uniform1i(locColor, 0);
    gl.uniform1i(locDepth, 1);
    const aspect = width / height;
    gl.uniform1f(locAspect, aspect);
    gl.uniform1f(locDepthScale, depthScale);
    gl.uniform1f(locOverscan, 1.15);

    gl.viewport(0, 0, width, height);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 1);

    const pixelBuffer = new Uint8Array(width * height * 4);
    const fovRad = (42 * Math.PI) / 180;
    const proj = perspectiveMat4(fovRad, aspect, 0.1, 20.0);

    for (let i = 0; i < totalFrames; i++) {
      const p = totalFrames <= 1 ? 0 : i / (totalFrames - 1);
      const tSec = i / fps;
      const cam = computeCamera(cameraMode, p);
      const view = lookAtMat4(cam.eye, cam.target, [0, 1, 0]);
      const viewProj = mulMat4(proj, view);

      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(locViewProj, false, viewProj);
      gl.uniform1f(locTime, tSec);
      gl.bindVertexArray(vao);
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_INT, 0);
      gl.finish();

      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixelBuffer);
      const postRes = await fetch(`/frame/${i}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: pixelBuffer,
      });
      if (!postRes.ok) throw new Error(`Bridge rejected frame ${i}: ${postRes.status}`);
    }

    await fetch('/done', { method: 'POST' });
  } catch (err) {
    await reportError(err && err.stack ? err.stack : String(err));
  }

  function computeCamera(mode, p) {
    const s = Math.sin(p * Math.PI * 2);
    const half = Math.sin(p * Math.PI);
    switch (mode) {
      case '3d-dolly-push':
        return {
          eye: [0.14 * s * 0.4, 0.04 * half, 2.38 - 0.42 * p],
          target: [0.0, 0.0, 0.18],
        };
      case '3d-tracking-pan':
        return {
          eye: [-0.24 + 0.48 * p, 0.04 * half, 2.15 - 0.12 * half],
          target: [0.08 * (p - 0.5), 0.0, 0.15],
        };
      case '3d-hero-sweep':
        return {
          eye: [0.22 * s, -0.14 + 0.24 * p, 2.26 - 0.22 * half],
          target: [0.0, 0.04, 0.16],
        };
      case '3d-figure8':
        return {
          eye: [0.22 * Math.sin(p * Math.PI * 2), 0.10 * Math.sin(p * Math.PI * 4), 2.12 - 0.10 * Math.cos(p * Math.PI * 2)],
          target: [0.0, 0.0, 0.15],
        };
      case '3d-orbit-lr':
      default:
        return {
          eye: [0.28 * Math.sin((p - 0.5) * Math.PI * 0.9), 0.06 * half, 2.16 - 0.14 * half],
          target: [0.0, 0.0, 0.16],
        };
    }
  }

  function buildHeuristicDepthCanvas(img, w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    const id = ctx.getImageData(0, 0, w, h);
    const px = id.data;
    const raw = new Float32Array(w * h);

    for (let y = 0; y < h; y++) {
      const ny = y / (h - 1); // 0 top (far sky), 1 bottom (near ground)
      const groundBias = Math.pow(ny, 0.85) * 0.56;
      for (let x = 0; x < w; x++) {
        const nx = x / (w - 1);
        const idx = (y * w + x) * 4;
        const r = px[idx] / 255;
        const g = px[idx + 1] / 255;
        const b = px[idx + 2] / 255;
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC > 0 ? (maxC - minC) / maxC : 0;

        // Center subject foreground boost (middle-lower horizontal belt where people/cycles sit)
        const dx = (nx - 0.5) / 0.42;
        const dy = (ny - 0.56) / 0.38;
        const centerFocus = Math.exp(-(dx * dx + dy * dy)) * 0.34;

        // Local gradient magnitude boosts sharp foreground subjects
        let grad = 0;
        if (x + 1 < w && y + 1 < h) {
          const rx = ((y * w + x + 1) * 4);
          const dyx = (((y + 1) * w + x) * 4);
          grad = (Math.abs(px[idx] - px[rx]) + Math.abs(px[idx + 1] - px[dyx + 1])) / 510;
        }

        // Top bright/low-sat pixels pushed back cleanly as distant sky
        const skySuppress = (ny < 0.38 && luma > 0.65 && sat < 0.35) ? (0.38 - ny) * 0.75 : 0;
        let d = groundBias + centerFocus + sat * 0.14 + Math.min(0.18, grad * 1.4) - skySuppress;
        raw[y * w + x] = Math.max(0.02, Math.min(1.0, d));
      }
    }

    // Two separable box-blur passes -> smooth organic 3D surface without noisy tearing
    const tmp = new Float32Array(w * h);
    boxBlurH(raw, tmp, w, h, 7);
    boxBlurV(tmp, raw, w, h, 7);
    boxBlurH(raw, tmp, w, h, 5);
    boxBlurV(tmp, raw, w, h, 5);

    for (let i = 0; i < w * h; i++) {
      const v = Math.max(0, Math.min(255, Math.round(raw[i] * 255)));
      const p = i * 4;
      px[p] = v;
      px[p + 1] = v;
      px[p + 2] = v;
      px[p + 3] = 255;
    }
    ctx.putImageData(id, 0, 0);
    return c;
  }

  function boxBlurH(src, dst, w, h, r) {
    const win = r * 2 + 1;
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += src[row + Math.max(0, Math.min(w - 1, i))];
      for (let x = 0; x < w; x++) {
        dst[row + x] = sum / win;
        const iAdd = Math.min(w - 1, x + r + 1);
        const iSub = Math.max(0, x - r);
        sum += src[row + iAdd] - src[row + iSub];
      }
    }
  }

  function boxBlurV(src, dst, w, h, r) {
    const win = r * 2 + 1;
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += src[Math.max(0, Math.min(h - 1, i)) * w + x];
      for (let y = 0; y < h; y++) {
        dst[y * w + x] = sum / win;
        const iAdd = Math.min(h - 1, y + r + 1);
        const iSub = Math.max(0, y - r);
        sum += src[iAdd * w + x] - src[iSub * w + x];
      }
    }
  }

  function buildGridMesh(gl, cols, rows) {
    const uvs = new Float32Array((cols + 1) * (rows + 1) * 2);
    let k = 0;
    for (let y = 0; y <= rows; y++) {
      const v = y / rows;
      for (let x = 0; x <= cols; x++) {
        uvs[k++] = x / cols;
        uvs[k++] = v;
      }
    }
    const indices = new Uint32Array(cols * rows * 6);
    let idx = 0;
    const stride = cols + 1;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const a = y * stride + x;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices[idx++] = a;
        indices[idx++] = b;
        indices[idx++] = c;
        indices[idx++] = b;
        indices[idx++] = d;
        indices[idx++] = c;
      }
    }
    return { uvs, indices };
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        throw new Error(`Shader error: ${gl.getShaderInfoLog(s)}`);
      }
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(`Program link error: ${gl.getProgramInfoLog(p)}`);
    }
    return p;
  }

  function perspectiveMat4(fov, aspect, near, far) {
    const f = 1.0 / Math.tan(fov / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, (2 * far * near) * nf, 0,
    ]);
  }

  function lookAtMat4(eye, center, up) {
    let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;
    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len; xy /= len; xz /= len;
    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;
    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1,
    ]);
  }

  function mulMat4(a, b) {
    const out = new Float32Array(16);
    for (let col = 0; col < 4; col++) {
      for (let row = 0; row < 4; row++) {
        out[col * 4 + row] =
          a[0 * 4 + row] * b[col * 4 + 0] +
          a[1 * 4 + row] * b[col * 4 + 1] +
          a[2 * 4 + row] * b[col * 4 + 2] +
          a[3 * 4 + row] * b[col * 4 + 3];
      }
    }
    return out;
  }
})();
