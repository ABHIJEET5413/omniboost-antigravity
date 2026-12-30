# Worked Example: UE5 Replicated Health & Ability Trigger Component (`game-unreal-cpp-blueprints`)

## Input Request

> "Write a UE5 C++ `UHealthComponent` (`.h` + `.cpp`) with `PrimaryComponentTick.bCanEverTick = false`, `UPROPERTY(ReplicatedUsing=OnRep_Health)` state sync, Blueprint-bindable multicast delegate, `IsValid()` safety, and a server-authoritative `ServerRequestHeal` RPC enforcing finite bounds and cooldown validation."

---

## Frontier-Grade Output

### Header: `Source/MyGame/Public/Combat/HealthComponent.h`
```cpp
#pragma once

#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "HealthComponent.generated.h"

DECLARE_DYNAMIC_MULTICAST_DELEGATE_ThreeParams(
    FOnHealthChangedSignature, float, CurrentHealth, float, MaxHealth, float, Delta);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnActorDepletedSignature, AActor*, InstigatorActor);

UCLASS(ClassGroup = (Combat), meta = (BlueprintSpawnableComponent))
class MYGAME_API UHealthComponent : public UActorComponent
{
    GENERATED_BODY()

public:
    UHealthComponent();

    virtual void GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const override;

    UFUNCTION(BlueprintCallable, Category = "Combat|Health")
    void ApplyAuthoritativeDamage(float RawDamage, AActor* InstigatorActor);

    UFUNCTION(Server, Reliable, WithValidation, BlueprintCallable, Category = "Combat|Health")
    void ServerRequestMedkitHeal();

    UFUNCTION(BlueprintPure, Category = "Combat|Health")
    float GetHealthRatio() const;

    UPROPERTY(BlueprintAssignable, Category = "Combat|Health")
    FOnHealthChangedSignature OnHealthChanged;

    UPROPERTY(BlueprintAssignable, Category = "Combat|Health")
    FOnActorDepletedSignature OnActorDepleted;

protected:
    virtual void BeginPlay() override;

    UFUNCTION()
    void OnRep_CurrentHealth(float OldHealth);

    UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Combat|Health", meta = (ClampMin = "1.0"))
    float MaxHealth = 100.0f;

    UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Combat|Health", meta = (ClampMin = "1.0"))
    float MedkitHealAmount = 35.0f;

    UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Combat|Health", meta = (ClampMin = "0.5"))
    float MedkitCooldownSeconds = 8.0f;

    UPROPERTY(ReplicatedUsing = OnRep_CurrentHealth, BlueprintReadOnly, Category = "Combat|Health")
    float CurrentHealth = 100.0f;

private:
    double LastHealServerTime = -1000.0;
};
```

### Implementation: `Source/MyGame/Private/Combat/HealthComponent.cpp`
```cpp
#include "Combat/HealthComponent.h"
#include "Net/UnrealNetwork.h"

UHealthComponent::UHealthComponent()
{
    PrimaryComponentTick.bCanEverTick = false;
    SetIsReplicatedByDefault(true);
}

void UHealthComponent::BeginPlay()
{
    Super::BeginPlay();
    if (GetOwner() && GetOwner()->HasAuthority())
    {
        CurrentHealth = FMath::Max(1.0f, MaxHealth);
    }
}

void UHealthComponent::GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const
{
    Super::GetLifetimeReplicatedProps(OutLifetimeProps);
    DOREPLIFETIME(UHealthComponent, CurrentHealth);
}

float UHealthComponent::GetHealthRatio() const
{
    return MaxHealth > KINDA_SMALL_NUMBER ? FMath::Clamp(CurrentHealth / MaxHealth, 0.0f, 1.0f) : 0.0f;
}

void UHealthComponent::ApplyAuthoritativeDamage(float RawDamage, AActor* InstigatorActor)
{
    AActor* Owner = GetOwner();
    if (!IsValid(Owner) || !Owner->HasAuthority()) return;
    if (!FMath::IsFinite(RawDamage) || RawDamage <= 0.0f || CurrentHealth <= 0.0f) return;

    const float Previous = CurrentHealth;
    CurrentHealth = FMath::Clamp(CurrentHealth - RawDamage, 0.0f, MaxHealth);
    const float ActualDelta = CurrentHealth - Previous;

    OnHealthChanged.Broadcast(CurrentHealth, MaxHealth, ActualDelta);
    if (CurrentHealth <= 0.0f)
    {
        OnActorDepleted.Broadcast(IsValid(InstigatorActor) ? InstigatorActor : nullptr);
    }
}

bool UHealthComponent::ServerRequestMedkitHeal_Validate()
{
    return FMath::IsFinite(MedkitHealAmount) && MedkitHealAmount > 0.0f;
}

void UHealthComponent::ServerRequestMedkitHeal_Implementation()
{
    AActor* Owner = GetOwner();
    UWorld* World = GetWorld();
    if (!IsValid(Owner) || !Owner->HasAuthority() || !IsValid(World)) return;
    if (CurrentHealth <= 0.0f || CurrentHealth >= MaxHealth) return;

    const double Now = World->GetTimeSeconds();
    if (Now - LastHealServerTime < MedkitCooldownSeconds) return;

    LastHealServerTime = Now;
    const float Previous = CurrentHealth;
    CurrentHealth = FMath::Clamp(CurrentHealth + MedkitHealAmount, 0.0f, MaxHealth);
    OnHealthChanged.Broadcast(CurrentHealth, MaxHealth, CurrentHealth - Previous);
}

void UHealthComponent::OnRep_CurrentHealth(float OldHealth)
{
    OnHealthChanged.Broadcast(CurrentHealth, MaxHealth, CurrentHealth - OldHealth);
}
```

### Verification Summary
- `PrimaryComponentTick.bCanEverTick = false` eliminates idle per-frame tick overhead; cooldown uses server timestamp math.
- Server owns `MedkitHealAmount` (client sends intent only, zero client-supplied heal values) with `IsValid()` + `HasAuthority()` + `FMath::IsFinite()` guards.
- `#include "HealthComponent.generated.h"` placed strictly last in header.
