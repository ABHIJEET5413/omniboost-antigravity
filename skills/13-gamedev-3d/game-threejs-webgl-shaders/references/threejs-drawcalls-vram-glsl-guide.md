# Three.js Draw Calls, GPU VRAM Disposal & GLSL Shader Playbook

## 1. Performance & Memory Budgets (60 FPS Target)

| Metric | Mobile / Integrated GPU Budget | Desktop Dedicated GPU Budget | How to Inspect |
| --- | --- | --- | --- |
| **Draw Calls / Frame** | `<= 100` | `<= 250` | `renderer.info.render.calls` |
| **Triangles / Frame** | `<= 150,000` | `<= 1,000,000` | `renderer.info.render.triangles` |
| **Device Pixel Ratio** | `Math.min(dpr, 2)` | `Math.min(dpr, 2)` | `renderer.getPixelRatio()` |
| **Shadow Maps** | `1` directional (`1024x1024`) | `<= 2` lights (`2048x2048`) | `light.shadow.mapSize` |
| **Texture Memory** | Compressed KTX2/Basis (`<= 2048px`) | KTX2/WebP (`<= 4096px`) | `renderer.info.memory.textures` |

## 2. Complete Recursive GPU Disposal Routine

Removing an object from `THREE.Scene` ONLY drops the scene graph edge—WebGL VBOs, shader programs, and textures stay pinned in GPU RAM forever unless disposed explicitly:
1. Traverse subtree (`root.traverse((obj) => ...)`).
2. Dispose `obj.geometry?.dispose()`.
3. For `obj.material` (normalize single or `Array.isArray(mat)`):
   - Iterate texture slots (`map`, `alphaMap`, `aoMap`, `bumpMap`, `displacementMap`, `emissiveMap`, `envMap`, `lightMap`, `metalnessMap`, `normalMap`, `roughnessMap`, plus `ShaderMaterial.uniforms` values where `val?.isTexture`).
   - Call `tex.dispose()` only on textures owned by that subtree (use reference counting if textures are shared across a global asset cache!).
   - Call `mat.dispose()`.
4. On full renderer teardown, call `renderer.dispose()` and cancel `requestAnimationFrame` + disconnect `ResizeObserver`.

## 3. `InstancedMesh` Batching Checklist
- Pre-allocate `new THREE.InstancedMesh(geometry, material, maxCount)` once.
- Update per-instance transforms using a single hoisted `_dummy = new THREE.Object3D()` (or `_matrix.compose(_pos, _quat, _scale)`) and call `mesh.setMatrixAt(i, _matrix)`.
- Set `mesh.count = activeCount` so unused instances skip vertex shading completely.
- Flip `mesh.instanceMatrix.needsUpdate = true` **once per frame** after the loop.
- If instances move beyond the initial bounding sphere, call `mesh.computeBoundingSphere()` or set `mesh.frustumCulled = false` intentionally so instances don't vanish unexpectedly.

## 4. Portable GLSL Fragment Shader Rules
- Never evaluate `pow(x, y)` where `x <= 0.0` (undefined in GLSL ES 3.00 -> NaN black blocks). Always write `pow(max(x, 0.0001), y)`.
- Never `normalize(vec3(0.0))` (division by zero -> NaN); guard with `length(v) > 1e-5 ? v / length(v) : vec3(0.0, 1.0, 0.0)`.
- Use `smoothstep(edge0, edge1, x)` with guaranteed `edge0 < edge1` (equal edges are undefined in GLSL ES!).
- Compute view-independent linear transforms in the **vertex shader** and pass interpolated `varying`s rather than recomputing matrix multiplies per pixel in the fragment shader.

## 5. WebGL Context Loss & Shader Precision Checklist
- [ ] Attach `webglcontextlost` (`event.preventDefault()`) and `webglcontextrestored` listeners on `renderer.domElement` to pause RAF loops and rebuild procedural textures cleanly.
- [ ] Specify explicit `precision highp float;` in vertex shaders and guard mobile GPUs (`mediump` overflow beyond `65504`) when passing world coordinates or epoch timestamps as uniforms.
- [ ] Cap `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))` so 3x–4x mobile HiDPI screens do not fill 9x–16x redundant fragments per frame.
- [ ] Verify `renderer.info.memory.geometries` and `.textures` return to baseline after mounting and unmounting scene routes 5 times in a row.
- [ ] Use `THREE.InstancedMesh` or merged static geometry whenever identical props exceed 15 instances to keep frame draw calls strictly under budget (`<= 100` mobile / `<= 250` desktop).
