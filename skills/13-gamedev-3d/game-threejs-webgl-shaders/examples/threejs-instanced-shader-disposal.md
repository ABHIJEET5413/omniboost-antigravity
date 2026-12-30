# Worked Example: Zero-Alloc `InstancedMesh` + Fresnel GLSL + Full Disposal (`game-threejs-webgl-shaders`)

## Input Request

> "Create a Three.js ES module that renders 500 orbiting energy orbs in a single `InstancedMesh` draw call with a NaN-safe custom Fresnel `ShaderMaterial`, zero per-frame allocations, DPR cap `<= 2`, `webglcontextlost` handling, and complete VRAM disposal."

---

## Frontier-Grade Output (`src/render/energySwarmScene.mjs`)

```javascript
import * as THREE from 'three';

const VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    mat4 modelMat = modelMatrix;
    #ifdef USE_INSTANCING
      modelMat = modelMatrix * instanceMatrix;
    #endif
    vec4 worldPos = modelMat * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMat) * normal);
    vec3 toCam = cameraPosition - worldPos.xyz;
    vViewDir = length(toCam) > 1e-5 ? toCam / length(toCam) : vec3(0.0, 0.0, 1.0);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;
  uniform vec3 uBaseColor;
  uniform vec3 uRimColor;
  uniform float uRimPower;

  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    float ndotv = clamp(dot(normalize(vWorldNormal), normalize(vViewDir)), 0.0, 1.0);
    float fresnel = pow(max(1.0 - ndotv, 0.0001), max(uRimPower, 0.1));
    vec3 color = mix(uBaseColor, uRimColor, fresnel);
    gl_FragColor = vec4(color, 1.0);
  }
`;

// Hoisted scratch math objects — zero per-frame allocations inside animation loop
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _mat4 = new THREE.Matrix4();

export function disposeSubtree(root) {
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (!obj.material) return;
    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of materials) {
      for (const value of Object.values(mat)) {
        if (value && value.isTexture) value.dispose();
      }
      if (mat.uniforms) {
        for (const u of Object.values(mat.uniforms)) {
          if (u?.value && u.value.isTexture) u.value.dispose();
        }
      }
      mat.dispose();
    }
  });
}

export function createEnergySwarmRenderer(canvas, { count = 500 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
  camera.position.set(0, 8, 22);
  camera.lookAt(0, 0, 0);

  const geometry = new THREE.IcosahedronGeometry(0.35, 2);
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms: {
      uBaseColor: { value: new THREE.Color('#13293d') },
      uRimColor: { value: new THREE.Color('#38bdf8') },
      uRimPower: { value: 2.5 },
    },
  });

  const instanced = new THREE.InstancedMesh(geometry, material, count);
  instanced.frustumCulled = false;
  scene.add(instanced);

  const radii = new Float32Array(count);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    radii[i] = 3.0 + (i % 25) * 0.45;
    speeds[i] = 0.4 + ((i * 17) % 100) * 0.008;
    phases[i] = (i / count) * Math.PI * 2;
  }

  let rafId = 0;
  let lastMs = performance.now();
  let elapsed = 0;
  let paused = false;

  const syncSize = () => {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  syncSize();
  const resizeObserver = new ResizeObserver(syncSize);
  resizeObserver.observe(canvas);

  const onVisibility = () => {
    paused = document.hidden;
    lastMs = performance.now();
  };
  const onContextLost = (e) => {
    e.preventDefault();
    paused = true;
  };
  const onContextRestored = () => {
    paused = false;
    lastMs = performance.now();
  };

  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  function frame(nowMs) {
    rafId = requestAnimationFrame(frame);
    if (paused) return;
    const dt = Math.min(0.1, Math.max(0, (nowMs - lastMs) / 1000));
    lastMs = nowMs;
    elapsed += dt;

    for (let i = 0; i < count; i += 1) {
      const angle = phases[i] + elapsed * speeds[i];
      _pos.set(Math.cos(angle) * radii[i], Math.sin(angle * 2.0) * 1.4, Math.sin(angle) * radii[i]);
      _mat4.compose(_pos, _quat, _scale);
      instanced.setMatrixAt(i, _mat4);
    }
    instanced.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(frame);

  return {
    getTelemetry: () => ({ calls: renderer.info.render.calls, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }),
    dispose() {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      disposeSubtree(scene);
      scene.clear();
      renderer.dispose();
    },
  };
}
```

### Verification Summary
- `renderer.info.render.calls === 1` for all `500` animated orbs.
- After `dispose()`, `geometries` and `textures` return to `0`; `0` allocations inside `frame()`.
