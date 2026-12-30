---
name: game-unreal-cpp-blueprints
category: 13-gamedev-3d
tags: [unreal-engine, cpp, uproperty, replication, blueprints]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces Unreal Engine 5 C++ & Blueprint architecture discipline: UPROPERTY
  GC tracking, TObjectPtr/TWeakObjectPtr safety, tick minimization, server
  authority & RPC WithValidation, Gameplay Ability/DataAsset separation, and
  clean C++-to-Blueprint boundaries.
  Use when authoring UE5 C++ Actors, Components, Subsystems, replicated RPCs,
  or Blueprint-exposed UFUNCTION APIs. Do not use when writing Unity C#
  (use game-unity-csharp), Godot GDScript (use game-godot-gdscript), Roblox Luau
  (use game-roblox-luau-security), or non-Unreal modern C++ libraries
  (use sys-cpp-memory-modernization).
---

# GameDev — Unreal Engine 5 C++ & Blueprint Architecture

Prevent GC dangling-pointer crashes, tick-budget meltdowns, and insecure multiplayer RPCs by enforcing Unreal's reflection, ownership, and authority contracts across C++ and Blueprint boundaries.

## Pre-Flight Inspection Gate

Before editing Unreal C++ headers (`.h`) or sources (`.cpp`):

1. **Inspect `*.uproject` & `*.Build.cs`**: Verify exact UE5 version (`5.3`/`5.4`/`5.5`), enabled plugins (Enhanced Input, Gameplay Abilities / GAS, Niagara), and module dependencies (`PublicDependencyModuleNames` vs `PrivateDependencyModuleNames`).
2. **Audit Class Tick & Replication Flags**: Check `PrimaryActorTick.bCanEverTick`, `bReplicates`, and `NetUpdateFrequency` so passive actors do not burn CPU or bandwidth.
3. **Define C++ vs. Blueprint Split**: Keep hot-path math, networking, state transitions, and core interfaces in C++; expose clean `BlueprintCallable` / `BlueprintImplementableEvent` hooks and `UPrimaryDataAsset` tuning tables to designers.

## Deterministic Execution Protocol

Follow [references/ue5-cpp-gc-replication-guide.md](references/ue5-cpp-gc-replication-guide.md):

1. **Protect Every `UObject` Pointer From Unreal GC**:
   - Mark every owned/referenced `UObject` member with `UPROPERTY()` using `TObjectPtr<T>` (UE5 standard), or use `TWeakObjectPtr<T>` for non-owning references.
   - Guard all optional pointers with `IsValid(Ptr)` (not bare `Ptr != nullptr`, which misses `PendingKill`/GC-marked objects!).
2. **Disable Unnecessary `Tick()` & Prefer Timers/Delegates**:
   - Set `PrimaryActorTick.bCanEverTick = false;` on all actors/components that do not need per-frame simulation; use `FTimerManager` or multicast delegates (`DECLARE_DYNAMIC_MULTICAST_DELEGATE`) instead.
3. **Enforce Strict Server Authority & Validated RPCs**:
   - Gate gameplay state changes behind `HasAuthority()`.
   - Mark client-to-server actions `UFUNCTION(Server, Reliable, WithValidation)` and enforce range, cooldown, and `FMath::IsFinite()` NaN checks in `_Validate` and `_Implementation`.
   - Use `UPROPERTY(ReplicatedUsing=OnRep_...)` + `DOREPLIFETIME` (or `DOREPLIFETIME_CONDITION`) for state sync rather than spamming reliable multicast RPCs.
4. **Prevent Hard Asset-Reference Load Spikes**:
   - Use `TSoftObjectPtr<T>` / `TSoftClassPtr<T>` for heavy meshes, VFX, and audio assets loaded asynchronously via `FStreamableManager` rather than hard pointers that pull gigabytes into RAM on level load.
5. **Validate Compilation & Automation Tests**:
   - Run Unreal Automation Tests (`FAutomationTestBase`) on pure logic/replicated state and verify `UnrealHeaderTool` (UHT) macro hygiene (`GENERATED_BODY()`, `override`, `#include "...generated.h"` always last).

## Quantitative & Structural Guardrails

- **100% GC-Tracked `UObject` Members**: Zero raw, un-annotated `UObject*` / `AActor*` member fields on `UCLASS`/`USTRUCT` types.
- **Zero `PendingKill` Dereferences**: 100% of dynamic `UObject` pointer checks use `IsValid(Ptr)`.
- **Minimal Ticking Footprint**: `PrimaryActorTick.bCanEverTick = false` on all event-driven actors/components.
- **100% Validated Server RPCs**: Every `Server` RPC implements finite-value, bounds, and state checks under `HasAuthority()`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Storing a raw `AActor*` member without `UPROPERTY()` or `TWeakObjectPtr<AActor>` (triggers random GC crashes minutes later).
- **Strictly Forbidden**: Checking only `if (Target != nullptr)` instead of `if (IsValid(Target))` on runtime `UObject`s.
- **Strictly Forbidden**: Placing `#include` statements *after* `#include "MyClass.generated.h"` (breaks UHT compilation).
- **Strictly Forbidden**: Accepting client-sent damage values or skipping `HasAuthority()` checks before mutating replicated health/inventory.

## Progressive References & Worked Example

- UE5 GC tracking, networking & C++/Blueprint boundaries: [references/ue5-cpp-gc-replication-guide.md](references/ue5-cpp-gc-replication-guide.md)
- Replicated UE5 Health Component with `OnRep` & validated Server RPC: [examples/ue5-replicated-health-component.md](examples/ue5-replicated-health-component.md)
