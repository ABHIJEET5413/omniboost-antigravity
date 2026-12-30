# UE5 C++ Garbage Collection, Replication & C++/Blueprint Boundary Guide

## 1. Pointer Ownership & Garbage Collection Rules

| Pointer Type | When to Use | GC Behavior | Null Safety Check |
| --- | --- | --- | --- |
| `UPROPERTY() TObjectPtr<T>` | Owned subobjects / strong `UObject` references in `UCLASS`/`USTRUCT` | Keeps object alive; nullified safely if destroyed | `IsValid(Ptr)` |
| `TWeakObjectPtr<T>` | Non-owning observer refs (current target, instigator, cached HUD) | Does NOT prevent GC; turns stale automatically | `WeakPtr.IsValid()` -> `if (T* Obj = WeakPtr.Get())` |
| `TSoftObjectPtr<T>` | Heavy VFX, sounds, skins loaded asynchronously | Stores string path only (zero upfront RAM) | `SoftPtr.ToSoftObjectPath().IsValid()` |
| `TUniquePtr<T>` / `TSharedPtr<T>` | Pure non-`UObject` C++ structs/services only | Standard RAII / ref-counted | `Ptr.IsValid()` — **NEVER wrap `UObject`s!** |

## 2. Clean C++ to Blueprint Architecture Split

- **Put in C++**: Core actor/component lifecycles, replicated state (`GetLifetimeReplicatedProps`), Server RPC validation, pathfinding/math loops, `UGameInstanceSubsystem` / `UWorldSubsystem` services, and `UDataAsset` schemas.
- **Put in Blueprints**: Visual assembly (meshes, Niagara VFX, audio cues, anim montages), designer tuning values (`EditDefaultsOnly`, `BlueprintReadOnly`), and high-level UI widget layout bound to C++ delegates.
- **Macro Hygiene**:
  - Always place `#include "ClassName.generated.h"` as the **very last** `#include` in the `.h` file.
  - Prefer `EditDefaultsOnly` over `EditAnywhere` for class-wide tuning so level instances don't accidentally drift.
  - Always include `Category = "Combat|Health"` on `UPROPERTY`/`UFUNCTION` so Blueprint designers find nodes cleanly.

## 3. Replication & RPC Discipline

| Sync Requirement | Correct UE5 Mechanism | Common Bug to Avoid |
| --- | --- | --- |
| Persistent state (HP, ammo, team) | `UPROPERTY(ReplicatedUsing=OnRep_HP)` | Using `NetMulticast` RPCs (late joiners & out-of-relevancy clients miss state!) |
| Client requests gameplay action | `UFUNCTION(Server, Reliable, WithValidation)` | Trusting client damage/position; never use `Reliable` for per-frame continuous movement |
| Cosmetic one-shot VFX/SFX | `UFUNCTION(NetMulticast, Unreliable)` | Marking cosmetic explosions `Reliable` (overflows reliable bunch buffer & disconnects clients) |
| Owner-only HUD feedback | `DOREPLIFETIME_CONDITION(..., COND_OwnerOnly)` | Replicating private inventory/cooldowns to every enemy client (enables cheats + wastes bandwidth) |

## 4. `Tick()` Elimination Checklist
- Replace cooldown countdowns in `Tick()` with `GetWorld()->GetTimerManager().SetTimer(...)` or timestamp comparison (`GetWorld()->GetTimeSeconds() >= NextReadyTime`).
- Clear active timers in `EndPlay(const EEndPlayReason::Type)` (`GetWorld()->GetTimerManager().ClearAllTimersForObject(this)`).

## 5. UE5 Replication, Asset Loading & Packaging Gate
| Failure Class | Typical Cause in C++/Blueprints | Concrete UE5 Prevention Pattern |
| --- | --- | --- |
| Dangling `UObject*` crash | Raw pointer without `UPROPERTY()` collected by GC | Annotate owned refs with `UPROPERTY()` and non-owning refs with `TWeakObjectPtr<T>` |
| Hitch on actor spawn | Hard `UClass*` / `UStaticMesh*` reference loads 200 MB synchronously | Use `TSoftObjectPtr<T>` + `FStreamableManager::RequestAsyncLoad` |
| Unbounded RPC bandwidth | Calling `NetMulticast` reliable RPC inside `Tick()` | Replicate state via `UPROPERTY(ReplicatedUsing=OnRep_...)` + `FFastArraySerializer` |
| Dedicated server crash | Accessing `UGameplayStatics::GetPlayerCameraManager` on headless server | Gate cosmetic/UI logic with `if (!IsRunningDedicatedServer())` and `HasAuthority()` |
| Blueprint circular deps | Two heavy Blueprints casting directly to each other | Communicate across actors via C++ `UInterface` or Gameplay Tags (`FGameplayTag`) |
| Tick budget overrun | Default `bCanEverTick = true` left on 400 static actors | Set `PrimaryActorTick.bCanEverTick = false` unless per-frame simulation is required |
| Packaged cook mismatch | Editor-only module included outside `#if WITH_EDITOR` | Wrap editor-only headers and calls strictly inside `#if WITH_EDITOR` guards |
