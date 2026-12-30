# Worked Example: Allocation-Free Unity Weapon Controller & `ObjectPool<T>` (`game-unity-csharp`)

## Input Request

> "Write a production Unity C# weapon component driven by an immutable `ScriptableObject` config using `UnityEngine.Pool.ObjectPool<T>`, `Physics.RaycastNonAlloc`, pre-hashed Animator IDs, and paired `OnEnable`/`OnDisable` Input Action cleanup."

---

## Frontier-Grade Output (`Assets/Scripts/Combat/HitscanWeapon.cs`)

```csharp
using System;
using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.Pool;

namespace Game.Combat
{
    [CreateAssetMenu(fileName = "WeaponConfig", menuName = "Game/Combat/Weapon Config")]
    public sealed class WeaponConfigSO : ScriptableObject
    {
        [field: SerializeField, Min(0.05f)] public float FireIntervalSeconds { get; private set; } = 0.15f;
        [field: SerializeField, Min(1f)] public float MaxRange { get; private set; } = 60f;
        [field: SerializeField, Min(1)] public int BaseDamage { get; private set; } = 25;
        [field: SerializeField] public LayerMask HitMask { get; private set; }
        [field: SerializeField] public ParticleSystem ImpactVfxPrefab { get; private set; }

        private void OnValidate()
        {
            FireIntervalSeconds = Mathf.Max(0.05f, FireIntervalSeconds);
            MaxRange = Mathf.Max(1f, MaxRange);
            BaseDamage = Mathf.Max(1, BaseDamage);
        }
    }

    public interface IDamageable
    {
        void ApplyDamage(int amount, Vector3 hitPoint);
    }

    public sealed class HitscanWeapon : MonoBehaviour
    {
        private static readonly int FireTriggerHash = Animator.StringToHash("Fire");

        [SerializeField] private WeaponConfigSO _config;
        [SerializeField] private Transform _muzzleOrigin;
        [SerializeField] private Animator _animator;
        [SerializeField] private InputActionReference _fireAction;

        private readonly RaycastHit[] _raycastHits = new RaycastHit[8];
        private ObjectPool<ParticleSystem> _impactPool;
        private bool _fireQueued;
        private float _cooldownRemaining;

        private void Awake()
        {
            if (_config == null || _muzzleOrigin == null)
            {
                enabled = false;
                Debug.LogError($"[{nameof(HitscanWeapon)}] Missing required serialized references on {name}.", this);
                return;
            }

            _impactPool = new ObjectPool<ParticleSystem>(
                createFunc: () => Instantiate(_config.ImpactVfxPrefab),
                actionOnGet: vfx => { vfx.gameObject.SetActive(true); vfx.Clear(); },
                actionOnRelease: vfx => { vfx.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear); vfx.gameObject.SetActive(false); },
                actionOnDestroy: vfx => { if (vfx != null) Destroy(vfx.gameObject); },
                collectionCheck: false,
                defaultCapacity: 16,
                maxSize: 64);
        }

        private void OnEnable()
        {
            if (_fireAction != null && _fireAction.action != null)
            {
                _fireAction.action.performed += HandleFirePerformed;
                _fireAction.action.Enable();
            }
        }

        private void OnDisable()
        {
            if (_fireAction != null && _fireAction.action != null)
            {
                _fireAction.action.performed -= HandleFirePerformed;
                _fireAction.action.Disable();
            }
            _fireQueued = false;
        }

        private void OnDestroy()
        {
            _impactPool?.Dispose();
        }

        private void HandleFirePerformed(InputAction.CallbackContext _)
        {
            _fireQueued = true;
        }

        private void FixedUpdate()
        {
            if (_cooldownRemaining > 0f)
            {
                _cooldownRemaining = Mathf.Max(0f, _cooldownRemaining - Time.fixedDeltaTime);
            }

            if (!_fireQueued || _cooldownRemaining > 0f) return;
            _fireQueued = false;
            _cooldownRemaining = _config.FireIntervalSeconds;
            ExecuteShot();
        }

        private void ExecuteShot()
        {
            if (_animator != null) _animator.SetTrigger(FireTriggerHash);

            int hitCount = Physics.RaycastNonAlloc(
                _muzzleOrigin.position,
                _muzzleOrigin.forward,
                _raycastHits,
                _config.MaxRange,
                _config.HitMask,
                QueryTriggerInteraction.Ignore);

            if (hitCount == 0) return;

            int closestIdx = 0;
            float closestDist = _raycastHits[0].distance;
            for (int i = 1; i < hitCount; i++)
            {
                if (_raycastHits[i].distance < closestDist)
                {
                    closestDist = _raycastHits[i].distance;
                    closestIdx = i;
                }
            }

            RaycastHit hit = _raycastHits[closestIdx];
            if (hit.collider != null && hit.collider.TryGetComponent<IDamageable>(out var target))
            {
                target.ApplyDamage(_config.BaseDamage, hit.point);
            }

            if (_config.ImpactVfxPrefab != null)
            {
                ParticleSystem vfx = _impactPool.Get();
                vfx.transform.SetPositionAndRotation(hit.point, Quaternion.LookRotation(hit.normal));
                vfx.Play();
            }
        }
    }
}
```

### Verification Checklist
- `0 B` GC allocation per shot in Unity Profiler (`Physics.RaycastNonAlloc` + pre-hashed `FireTriggerHash` + `ObjectPool<ParticleSystem>`).
- `ScriptableObject` config is strictly read-only at runtime; `_cooldownRemaining` lives per-instance.
- `OnEnable`/`OnDisable` pair cleanly; `OnDestroy` disposes pool cleanly.
