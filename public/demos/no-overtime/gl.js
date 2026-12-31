/**
 * Minimal zero-dependency WebGL 1.0 renderer for G04《今天不加班》.
 * Renders: sunset-to-dusk atmospheric sky shader, procedural lit-window skyscrapers,
 * glowing home beacon & landing rings, updraft boost rings, boss warning drones,
 * and the 3D wing-suit pixel cat + slipstream trails.
 */
window.NoOvertimeGL = (function () {
  const SKY_VS = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.9999, 1.0);
    }
  `;

  const SKY_FS = `
    precision mediump float;
    varying vec2 vUv;
    uniform float uDusk;
    uniform float uTime;
    uniform float uYaw;
    uniform float uPitch;
    uniform float uAspect;

    void main() {
      float h = clamp(vUv.y + uPitch * 0.52, 0.0, 1.0);
      vec3 zenithDay = vec3(0.09, 0.08, 0.25);
      vec3 midDay    = vec3(0.36, 0.20, 0.49);
      vec3 horDay    = vec3(0.99, 0.53, 0.36);

      vec3 zenithNgt = vec3(0.04, 0.04, 0.13);
      vec3 midNgt    = vec3(0.16, 0.11, 0.32);
      vec3 horNgt    = vec3(0.49, 0.24, 0.42);

      vec3 zenith = mix(zenithDay, zenithNgt, uDusk);
      vec3 mid    = mix(midDay, midNgt, uDusk);
      vec3 hor    = mix(horDay, horNgt, uDusk);

      vec3 col = h < 0.45
        ? mix(hor, mid, smoothstep(0.0, 0.45, h))
        : mix(mid, zenith, smoothstep(0.45, 1.0, h));

      // Sunset disk hanging cleanly above the distant skyline & Home beacon
      vec2 sunCenter = vec2(0.5 - uYaw * 0.28, 0.56 - uDusk * 0.16 - uPitch * 0.45);
      vec2 d = (vUv - sunCenter) * vec2(uAspect, 1.0);
      float dist = length(d);
      float sun = smoothstep(0.115, 0.088, dist) * (1.0 - uDusk * 0.6);
      float halo = exp(-dist * 4.2) * (0.68 - uDusk * 0.34);
      col += vec3(1.0, 0.88, 0.56) * sun + vec3(1.0, 0.50, 0.32) * halo;

      // Subtle dusk cloud ribbons
      float wave = sin(vUv.x * 9.0 + uTime * 0.12 + uYaw * 2.0) * 0.015
                 + sin(vUv.x * 21.0 - uTime * 0.08) * 0.008;
      float band1 = exp(-pow((h - 0.42 + wave) * 22.0, 2.0)) * 0.24;
      float band2 = exp(-pow((h - 0.58 - wave) * 18.0, 2.0)) * 0.13;
      col += mix(vec3(1.0, 0.65, 0.48), vec3(0.58, 0.46, 0.92), uDusk) * (band1 + band2);

      // Fine twilight stars
      float starGrid = fract(sin(dot(floor(vUv * vec2(340.0, 190.0)), vec2(12.9898, 78.233))) * 43758.5453);
      float star = step(0.9978, starGrid) * smoothstep(0.50, 0.90, h) * (0.35 + 0.65 * uDusk);
      col += vec3(0.96, 0.93, 1.0) * star;

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const WORLD_VS = `
    attribute vec3 aPos;
    attribute vec3 aNorm;
    attribute vec3 aCol;
    attribute float aKind;

    uniform mat4 uViewProj;
    uniform mat4 uModel;

    varying vec3 vWorld;
    varying vec3 vNorm;
    varying vec3 vCol;
    varying float vKind;

    void main() {
      vec4 w = uModel * vec4(aPos, 1.0);
      vWorld = w.xyz;
      vNorm = mat3(uModel) * aNorm;
      vCol = aCol;
      vKind = aKind;
      gl_Position = uViewProj * w;
    }
  `;

  const WORLD_FS = `
    precision mediump float;
    varying vec3 vWorld;
    varying vec3 vNorm;
    varying vec3 vCol;
    varying float vKind;

    uniform vec3 uCamPos;
    uniform float uDusk;
    uniform float uTime;

    float hash2(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    void main() {
      vec3 n = normalize(vNorm);
      vec3 sunDir = normalize(vec3(0.18, 0.36 - uDusk * 0.14, -0.92));
      float diff = max(dot(n, sunDir), 0.0);
      float rim = pow(1.0 - max(dot(n, normalize(uCamPos - vWorld)), 0.0), 2.0);

      vec3 col = vCol;

      if (vKind < 0.5) {
        // Skyscraper: lit procedural window grid on side walls
        vec3 baseShade = col * (0.38 + diff * 0.62) + vec3(0.42, 0.25, 0.55) * rim * 0.25;
        if (abs(n.y) < 0.5) {
          float horiz = abs(n.x) > 0.5 ? vWorld.z : vWorld.x;
          vec2 cell = vec2(horiz * 0.24, vWorld.y * 0.17);
          vec2 f = fract(cell);
          vec2 id = floor(cell);
          float inWin = step(0.22, f.x) * step(f.x, 0.78) * step(0.26, f.y) * step(f.y, 0.74);
          float r = hash2(id + floor(vWorld.xz * 0.02));
          float lit = step(0.48 - uDusk * 0.12, r) * step(4.0, vWorld.y);
          vec3 warm = vec3(1.0, 0.80, 0.45);
          vec3 cool = vec3(0.58, 0.86, 1.0);
          vec3 vio  = vec3(0.78, 0.64, 1.0);
          vec3 wCol = r > 0.83 ? cool : (r > 0.72 ? vio : warm);
          baseShade = mix(baseShade, wCol * (0.95 + 0.25 * uDusk), inWin * lit);
        } else {
          // Rooftop slightly warmer sunset reflection
          baseShade += vec3(0.28, 0.16, 0.34) * (1.0 - uDusk * 0.4);
        }
        col = baseShade;
      } else if (vKind < 1.5) {
        // Ground avenue grid
        vec2 g = abs(fract(vWorld.xz * 0.022 - 0.5) - 0.5) / 0.022;
        float line = 1.0 - min(min(g.x, g.y), 1.0);
        float avenue = exp(-pow(vWorld.x * 0.028, 2.0));
        col = mix(vec3(0.08, 0.07, 0.16), vec3(0.14, 0.11, 0.26), avenue);
        col += vec3(0.46, 0.33, 0.78) * line * 0.24;
        col += vec3(1.0, 0.65, 0.38) * exp(-pow((abs(vWorld.x) - 24.0) * 0.45, 2.0)) * 0.32;
      } else if (vKind < 2.5) {
        // Emissive / neon rings, home pad, beacons, hazards
        float pulse = 0.86 + 0.14 * sin(uTime * 5.0 + vWorld.z * 0.04);
        col = vCol * pulse;
      } else {
        // Cat glider & shaded props
        col = vCol * (0.62 + diff * 0.48) + vec3(0.75, 0.62, 1.0) * rim * 0.28;
      }

      // Distance atmospheric sunset fog
      float dist = length(vWorld - uCamPos);
      float fogFactor = clamp(1.0 - exp(-pow(dist / 1380.0, 1.45)), 0.0, 0.94);
      vec3 fogCol = mix(vec3(0.78, 0.42, 0.46), vec3(0.24, 0.15, 0.37), uDusk);
      col = mix(col, fogCol, fogFactor);

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh) || 'Shader compile error');
    }
    return sh;
  }

  function link(gl, vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p) || 'Program link error');
    }
    return p;
  }

  // Matrix helpers (column-major Float32Array)
  function mat4Identity() {
    const m = new Float32Array(16);
    m[0] = m[5] = m[10] = m[15] = 1;
    return m;
  }

  function mat4Perspective(fovRad, aspect, near, far) {
    const f = 1 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    const m = new Float32Array(16);
    m[0] = f / aspect;
    m[5] = f;
    m[10] = (far + near) * nf;
    m[11] = -1;
    m[14] = 2 * far * near * nf;
    return m;
  }

  function mat4LookAt(eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let zl = Math.hypot(zx, zy, zz) || 1;
    zx /= zl; zy /= zl; zz /= zl;
    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    let xl = Math.hypot(xx, xy, xz) || 1;
    xx /= xl; xy /= xl; xz /= xl;
    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;
    const m = new Float32Array(16);
    m[0] = xx; m[1] = yx; m[2] = zx; m[3] = 0;
    m[4] = xy; m[5] = yy; m[6] = zy; m[7] = 0;
    m[8] = xz; m[9] = yz; m[10] = zz; m[11] = 0;
    m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    m[15] = 1;
    return m;
  }

  function mat4Mul(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[r] * b[c * 4] +
          a[4 + r] * b[c * 4 + 1] +
          a[8 + r] * b[c * 4 + 2] +
          a[12 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  function mat4Transform(x, y, z, yaw, pitch, roll, sx = 1, sy = 1, sz = 1) {
    const cy = Math.cos(yaw), sy2 = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cr = Math.cos(roll), sr = Math.sin(roll);
    // R = Ry(yaw) * Rx(pitch) * Rz(roll)
    const r00 = cy * cr + sy2 * sp * sr;
    const r01 = -cy * sr + sy2 * sp * cr;
    const r02 = sy2 * cp;
    const r10 = cp * sr;
    const r11 = cp * cr;
    const r12 = -sp;
    const r20 = -sy2 * cr + cy * sp * sr;
    const r21 = sy2 * sr + cy * sp * cr;
    const r22 = cy * cp;
    const m = new Float32Array(16);
    m[0] = r00 * sx; m[1] = r10 * sx; m[2] = r20 * sx; m[3] = 0;
    m[4] = r01 * sy; m[5] = r11 * sy; m[6] = r21 * sy; m[7] = 0;
    m[8] = r02 * sz; m[9] = r12 * sz; m[10] = r22 * sz; m[11] = 0;
    m[12] = x; m[13] = y; m[14] = z; m[15] = 1;
    return m;
  }

  function projectPoint(vp, x, y, z, w, h) {
    const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12];
    const cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
    const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
    if (cw <= 0.1) return null;
    return {
      x: (cx / cw * 0.5 + 0.5) * w,
      y: (0.5 - cy / cw * 0.5) * h,
      depth: cw,
    };
  }

  // Geometry builder (interleaved: x,y,z, nx,ny,nz, r,g,b, kind => 10 floats / vert)
  function createBuilder() {
    const data = [];
    function pushTri(a, b, c, n, col, kind) {
      data.push(
        a[0], a[1], a[2], n[0], n[1], n[2], col[0], col[1], col[2], kind,
        b[0], b[1], b[2], n[0], n[1], n[2], col[0], col[1], col[2], kind,
        c[0], c[1], c[2], n[0], n[1], n[2], col[0], col[1], col[2], kind
      );
    }
    function quad(a, b, c, d, n, col, kind) {
      pushTri(a, b, c, n, col, kind);
      pushTri(a, c, d, n, col, kind);
    }
    function box(cx, cy, cz, w, h, d, col, kind = 0) {
      const x0 = cx - w / 2, x1 = cx + w / 2;
      const y0 = cy - h / 2, y1 = cy + h / 2;
      const z0 = cz - d / 2, z1 = cz + d / 2;
      quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], col, kind);
      quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], col, kind);
      quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], col, kind);
      quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], col, kind);
      quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], col, kind);
      quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], col, kind);
    }
    function ring(cx, cy, cz, radius, tube, segs, col, kind = 2, flatY = false) {
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const am = (a0 + a1) * 0.5;
        const rIn = radius - tube, rOut = radius + tube;
        if (flatY) {
          const p0 = [cx + Math.cos(a0) * rIn, cy, cz + Math.sin(a0) * rIn];
          const p1 = [cx + Math.cos(a0) * rOut, cy, cz + Math.sin(a0) * rOut];
          const p2 = [cx + Math.cos(a1) * rOut, cy, cz + Math.sin(a1) * rOut];
          const p3 = [cx + Math.cos(a1) * rIn, cy, cz + Math.sin(a1) * rIn];
          quad(p0, p1, p2, p3, [0, 1, 0], col, kind);
        } else {
          const len = 2 * radius * Math.sin(Math.PI / segs) + tube * 0.8;
          const mx = cx + Math.cos(am) * radius;
          const my = cy + Math.sin(am) * radius;
          const tx = -Math.sin(am) * len * 0.5, ty = Math.cos(am) * len * 0.5;
          const rx = Math.cos(am) * tube, ry = Math.sin(am) * tube;
          const p0 = [mx - tx - rx, my - ty - ry, cz];
          const p1 = [mx + tx - rx, my + ty - ry, cz];
          const p2 = [mx + tx + rx, my + ty + ry, cz];
          const p3 = [mx - tx + rx, my - ty + ry, cz];
          quad(p0, p1, p2, p3, [0, 0, 1], col, kind);
          quad(p3, p2, p1, p0, [0, 0, -1], col, kind);
        }
      }
    }
    return {
      box,
      ring,
      quad,
      build(gl) {
        const arr = new Float32Array(data);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
        return { buf, count: arr.length / 10 };
      },
    };
  }

  function createEngine(canvas) {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: true });
    if (!gl) return null;

    const skyProg = link(gl, SKY_VS, SKY_FS);
    const worldProg = link(gl, WORLD_VS, WORLD_FS);

    const skyBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

    const skyLoc = {
      aPos: gl.getAttribLocation(skyProg, 'aPos'),
      uDusk: gl.getUniformLocation(skyProg, 'uDusk'),
      uTime: gl.getUniformLocation(skyProg, 'uTime'),
      uYaw: gl.getUniformLocation(skyProg, 'uYaw'),
      uPitch: gl.getUniformLocation(skyProg, 'uPitch'),
      uAspect: gl.getUniformLocation(skyProg, 'uAspect'),
    };
    const wLoc = {
      aPos: gl.getAttribLocation(worldProg, 'aPos'),
      aNorm: gl.getAttribLocation(worldProg, 'aNorm'),
      aCol: gl.getAttribLocation(worldProg, 'aCol'),
      aKind: gl.getAttribLocation(worldProg, 'aKind'),
      uViewProj: gl.getUniformLocation(worldProg, 'uViewProj'),
      uModel: gl.getUniformLocation(worldProg, 'uModel'),
      uCamPos: gl.getUniformLocation(worldProg, 'uCamPos'),
      uDusk: gl.getUniformLocation(worldProg, 'uDusk'),
      uTime: gl.getUniformLocation(worldProg, 'uTime'),
    };

    const identity = mat4Identity();

    function beginFrame(width, height, camPos, camTarget, camRoll, fovDeg, dusk, time, yaw, pitch) {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(skyProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
      gl.enableVertexAttribArray(skyLoc.aPos);
      gl.vertexAttribPointer(skyLoc.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(skyLoc.uDusk, dusk);
      gl.uniform1f(skyLoc.uTime, time);
      gl.uniform1f(skyLoc.uYaw, yaw);
      gl.uniform1f(skyLoc.uPitch, pitch);
      gl.uniform1f(skyLoc.uAspect, width / Math.max(height, 1));
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);

      const up = [-Math.sin(camRoll), Math.cos(camRoll), 0];
      const proj = mat4Perspective((fovDeg * Math.PI) / 180, width / Math.max(height, 1), 0.6, 2800);
      const view = mat4LookAt(camPos, camTarget, up);
      const vp = mat4Mul(proj, view);

      gl.useProgram(worldProg);
      gl.uniformMatrix4fv(wLoc.uViewProj, false, vp);
      gl.uniform3f(wLoc.uCamPos, camPos[0], camPos[1], camPos[2]);
      gl.uniform1f(wLoc.uDusk, dusk);
      gl.uniform1f(wLoc.uTime, time);
      return vp;
    }

    function drawMesh(mesh, modelMat) {
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
      const stride = 40;
      gl.enableVertexAttribArray(wLoc.aPos);
      gl.vertexAttribPointer(wLoc.aPos, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(wLoc.aNorm);
      gl.vertexAttribPointer(wLoc.aNorm, 3, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(wLoc.aCol);
      gl.vertexAttribPointer(wLoc.aCol, 3, gl.FLOAT, false, stride, 24);
      gl.enableVertexAttribArray(wLoc.aKind);
      gl.vertexAttribPointer(wLoc.aKind, 1, gl.FLOAT, false, stride, 36);
      gl.uniformMatrix4fv(wLoc.uModel, false, modelMat || identity);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }

    return { gl, createBuilder, beginFrame, drawMesh, mat4Transform, projectPoint };
  }

  return { createEngine };
})();
