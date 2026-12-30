# Unity C# Production Lifecycle, NonAlloc & Architecture Playbook

## 1. Unity Execution Order & Lifecycle Pairing

| Lifecycle Method | Approved Responsibilities | Forbidden Inside Method |
| --- | --- | --- |
| `Awake()` | Self-component caching (`GetComponent`), allocating `NonAlloc` buffers & `ObjectPool<T>` | Relying on other objects' `Start()` initialization |
| `OnEnable()` | Subscribing to C# events, Input System actions, resetting pooled state | Heavy asset loading or scene queries |
| `Start()` | Cross-component wiring after all `Awake()` calls complete | Unsubscribed listeners |
| `Update()` | Polling/latching input, camera look, UI interpolation, Animator hash updates | `Rigidbody` force/velocity integration |
| `FixedUpdate()` | `Rigidbody`/`Rigidbody2D` movement, swept hit detection, cooldown stepping (`Time.fixedDeltaTime`) | Reading raw `Input.GetKeyDown` (misses edges when frame rate != fixed rate) |
| `OnDisable()` | Exact inverse of `OnEnable()` (`-=`, `StopAllCoroutines()`, returning pooled refs) | Spawning new scene GameObjects (causes editor quit errors) |

## 2. Unity Fake-Null Pitfall (`?.` vs `!= null`)

Because `UnityEngine.Object` overrides `operator ==` to detect destroyed C++ native counterparts while the C# wrapper still awaits GC:
- `target?.TakeDamage(10)` invokes the **raw C# reference check** and can throw `MissingReferenceException` on a destroyed object!
- Always check `if (target != null)` (or `if (target)`) when `target` derives from `UnityEngine.Object`.

## 3. Allocation-Free Physics & Pool Patterns

- **NonAlloc Queries**:
  ```csharp
  private readonly Collider[] _hitBuffer = new Collider[16];
  int count = Physics.OverlapSphereNonAlloc(origin, radius, _hitBuffer, _enemyMask, QueryTriggerInteraction.Ignore);
  ```
- **`UnityEngine.Pool.ObjectPool<T>`**: Configure `defaultCapacity` and `maxSize`; disable `collectionCheck` in release builds if profiling shows overhead; clear `TrailRenderer.Clear()` and zero `Rigidbody.linearVelocity` inside `actionOnGet`.
- **Assembly Definitions (`.asmdef`)**: Split `Game.Core` (pure C# logic, zero UnityEngine refs when possible), `Game.Runtime` (MonoBehaviours), `Game.Editor`, and `Game.Tests.EditMode` to slash domain-reload compile times by 60–80%.

## 4. `ScriptableObject` Safety Rules
1. Mark tuning fields `[field: SerializeField] public float MoveSpeed { get; private set; } = 6f;` so runtime code cannot mutate asset data.
2. Validate inspector invariants inside `OnValidate()` (e.g., `Cooldown = Mathf.Max(0.05f, Cooldown)`).
3. Use `Animator.StringToHash("Speed")` and `Shader.PropertyToID("_Dissolve")` in `static readonly int` fields—zero string hashing per frame.

## 5. Unity Production Profiling & Scene Lifecycle Checklist
| Check Area | Common Production Pitfall | Required Engineering Rule |
| --- | --- | --- |
| `Update()` overhead | Empty `Update()` methods still incur C++->C# interop cost | Delete unused lifecycle stubs; drive large actor sets via a single manager tick |
| Physics raycasts | `Physics.RaycastAll` allocates a fresh `RaycastHit[]` every call | Switch to `Physics.RaycastNonAlloc` with a preallocated fixed buffer |
| Shader property strings | `material.SetFloat("_Dissolve", v)` hashes string every frame | Cache `static readonly int DissolveId = Shader.PropertyToID("_Dissolve")` |
| Coroutine GC churn | `new WaitForSeconds(0.5f)` inside loops allocates per yield | Cache `WaitForSeconds` instances or migrate timed flows to `UniTask`/timers |
| Scene transition leaks | Static events retain destroyed `MonoBehaviour` references | Pair every `+=` in `OnEnable()` with matching `-=` in `OnDisable()` |
| Addressables unloading | Calling `LoadAssetAsync` without tracking handles leaks VRAM | Store `AsyncOperationHandle` and call `Addressables.Release()` on scene exit |
| `FindObjectOfType` | Linear scene graph scan stalls frames during spawns | Inject dependencies via serialized fields or explicit ServiceRegistry lookup |
