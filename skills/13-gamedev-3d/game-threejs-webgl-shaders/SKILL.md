---
name: game-threejs-webgl-shaders
category: 13-gamedev-3d
tags: [threejs, webgl, glsl-shaders, instancedmesh, gpu-disposal]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces high-FPS Three.js, WebGL2, and GLSL shader engineering: draw-call
  batching via InstancedMesh, explicit GPU buffer/texture disposal, hoisted
  scratch math objects, DPR caps, and visibility-aware render loops.
  Use when building 3D browser scenes, Three.js/R3F renderers, custom GLSL
  vertex/fragment shaders, post-processing passes, or fixing WebGL VRAM leaks.
  Do not use when building 2D charts (use fe-data-viz-canvas), writing Unity/Godot
  engine code (use game-unity-csharp or game-godot-gdscript), tuning game physics
  accumulators (use game-fixed-timestep-physics), or building DOM animations
  (use ui-motion-microinteractions).
---

# GameDev — Three.js, WebGL2 & GLSL Shaders

Ship silky 60 FPS WebGL/Three.js scenes across laptops and mobile browsers by enforcing strict draw-call budgets, explicit VRAM disposal, allocation-free render ticks, and numerically safe GLSL shaders.

## Pre-Flight Inspection Gate

Before editing Three.js scenes, React Three Fiber components, or GLSL shaders:

1. **Inspect `package.json` & Renderer Setup**: Check exact `three` version (`r155+` color-management uses `SRGBColorSpace` instead of deprecated `sRGBEncoding`), WebGL2 vs WebGPU renderer, and bundler GLSL loaders.
2. **Baseline GPU Telemetry**: Inspect `renderer.info.render.calls` (draw calls), `renderer.info.render.triangles`, and `renderer.info.memory` (`geometries`, `textures`) before and after scene transitions.
3. **Verify Target Hardware Envelope**: Lock pixel-ratio cap (`Math.min(window.devicePixelRatio, 2)`), shadow map size (`<= 2048`), and mobile fill-rate constraints before adding bloom/SSAO passes.

## Deterministic Execution Protocol

Follow [references/threejs-drawcalls-vram-glsl-guide.md](references/threejs-drawcalls-vram-glsl-guide.md):

1. **Enforce Draw-Call Batching & Frustum Discipline**:
   - Replace repeated identical meshes (foliage, crates, bullets, crowd props) with `THREE.InstancedMesh` (or merged static geometries via `BufferGeometryUtils.mergeGeometries`) so `500` props cost `1` draw call instead of `500`.
   - Keep active scene draw calls `<= 100` for mobile/integrated GPUs and `<= 250` for desktop targets.
2. **Guarantee Explicit GPU VRAM Disposal**:
   - JavaScript GC does **NOT** free WebGL GPU buffers! Every teardown/unmount MUST traverse removed subtrees and call `.geometry.dispose()`, `.material.dispose()` (handling material arrays), and `.dispose()` on every bound texture (`map`, `normalMap`, `roughnessMap`, `emissiveMap`, `envMap`) + `WebGLRenderTarget.dispose()`.
3. **Eliminate Per-Frame JS Scratch Allocations & Tab-Switch Spikes**:
   - Hoist `const _v1 = new THREE.Vector3()`, `_q1 = new THREE.Quaternion()`, `_m4 = new THREE.Matrix4()`, and `_dummy = new THREE.Object3D()` to module/class scope—zero `new THREE.*` allocations inside `requestAnimationFrame`.
   - Cancel `requestAnimationFrame`, detach `ResizeObserver`/`visibilitychange` listeners, and pause/clamp `dt <= 0.1 s` when `document.hidden` is true.
4. **Write Safe, Precision-Explicit GLSL Shaders**:
   - Guard denominators (`max(len, 1e-5)`), avoid dynamic branching inside tight fragment loops, clamp `pow(max(dot(N, H), 0.0), shininess)` (negative base in `pow()` produces `NaN` black pixels on mobile GPUs!), and use `highp` for world positions / `mediump` for colors.
5. **Verify Memory Stability Across Mount/Unmount Cycles**:
   - Run a scene mount -> dispose -> remount check asserting `renderer.info.memory.geometries` and `renderer.info.memory.textures` return to baseline (`0` monotonic leak).

## Quantitative & Structural Guardrails

- **Pixel Ratio Cap**: Always clamp `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))` (3x/4x mobile screens multiply fragment cost by 9x–16x for zero visual gain).
- **Zero Per-Frame `new THREE.*` Calls**: `0` `Vector3`, `Matrix4`, `Quaternion`, `Color`, or `Raycaster` instantiations inside the animation loop.
- **100% GPU Resource Disposal**: Every dynamically created `BufferGeometry`, `Material`, `Texture`, and `WebGLRenderTarget` has a deterministic `.dispose()` teardown path.
- **WebGL Context-Loss Recovery**: Listen to `webglcontextlost` (`event.preventDefault()`) and `webglcontextrestored` on the canvas to pause and recover cleanly.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Removing a `THREE.Mesh` via `scene.remove(mesh)` without disposing its unshared geometry, material, and textures (silent GPU VRAM leak).
- **Strictly Forbidden**: Spawning hundreds of individual `new THREE.Mesh()` bullets/trees instead of `THREE.InstancedMesh`.
- **Strictly Forbidden**: Writing `pow(dot(N, V), 32.0)` in GLSL without clamping `max(..., 0.0)` (causes black NaN artifacts on Adreno/Mali/Apple GPUs).
- **Strictly Forbidden**: Using deprecated `renderer.outputEncoding = THREE.sRGBEncoding` on Three.js `r152+` (use `renderer.outputColorSpace = THREE.SRGBColorSpace`).

## Progressive References & Worked Example

- Three.js draw calls, VRAM disposal & GLSL safety: [references/threejs-drawcalls-vram-glsl-guide.md](references/threejs-drawcalls-vram-glsl-guide.md)
- Zero-alloc `InstancedMesh` swarm + custom Fresnel GLSL + full disposal: [examples/threejs-instanced-shader-disposal.md](examples/threejs-instanced-shader-disposal.md)
