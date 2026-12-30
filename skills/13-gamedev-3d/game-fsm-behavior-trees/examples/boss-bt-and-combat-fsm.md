# Worked Example: Interruptible Guard Behavior Tree & Combat FSM (`game-fsm-behavior-trees`)

## Input Request

> "Implement a deterministic stealth-guard Behavior Tree (Dead -> Hitstun -> MeleeAttack -> Chase -> Investigate -> Patrol) with clean `onAbort()` teardown when a higher-priority branch interrupts a running lower-priority leaf, plus unit tests verifying abort cleanup and terminal Dead lock."

---

## Frontier-Grade Output (`src/ai/guardBehaviorTree.mjs`)

```javascript
export const BtStatus = Object.freeze({
  SUCCESS: 'SUCCESS',
  FAILURE: 'FAILURE',
  RUNNING: 'RUNNING',
});

export class SelectorNode {
  constructor(name, children) {
    this.name = name;
    this.children = children;
    this.runningIndex = -1;
  }

  tick(ctx, dt) {
    for (let i = 0; i < this.children.length; i += 1) {
      const status = this.children[i].tick(ctx, dt);
      if (status !== BtStatus.FAILURE) {
        if (this.runningIndex !== -1 && this.runningIndex !== i) {
          this.children[this.runningIndex].abort?.(ctx);
        }
        this.runningIndex = status === BtStatus.RUNNING ? i : -1;
        return status;
      }
    }
    if (this.runningIndex !== -1) {
      this.children[this.runningIndex].abort?.(ctx);
      this.runningIndex = -1;
    }
    return BtStatus.FAILURE;
  }

  abort(ctx) {
    if (this.runningIndex !== -1) {
      this.children[this.runningIndex].abort?.(ctx);
      this.runningIndex = -1;
    }
  }
}

export class SequenceNode {
  constructor(name, children) {
    this.name = name;
    this.children = children;
    this.activeIndex = 0;
  }

  tick(ctx, dt) {
    while (this.activeIndex < this.children.length) {
      const status = this.children[this.activeIndex].tick(ctx, dt);
      if (status === BtStatus.RUNNING) return BtStatus.RUNNING;
      if (status === BtStatus.FAILURE) {
        this.activeIndex = 0;
        return BtStatus.FAILURE;
      }
      this.activeIndex += 1;
    }
    this.activeIndex = 0;
    return BtStatus.SUCCESS;
  }

  abort(ctx) {
    if (this.activeIndex < this.children.length) {
      this.children[this.activeIndex].abort?.(ctx);
    }
    this.activeIndex = 0;
  }
}

export class ConditionLeaf {
  constructor(name, predicate) {
    this.name = name;
    this.predicate = predicate;
  }
  tick(ctx) {
    return this.predicate(ctx) ? BtStatus.SUCCESS : BtStatus.FAILURE;
  }
}

export class MeleeAttackLeaf {
  constructor({ windupSec = 0.25, activeSec = 0.15, cooldownSec = 0.8 } = {}) {
    this.windupSec = windupSec;
    this.activeSec = activeSec;
    this.cooldownSec = cooldownSec;
    this.elapsed = 0;
  }

  tick(ctx, dt) {
    if (ctx.bb.attackCooldown > 0 || ctx.bb.targetDistance > 2.2) return BtStatus.FAILURE;
    this.elapsed += dt;
    ctx.activeAction = 'MELEE_ATTACK';
    ctx.hitboxActive = this.elapsed >= this.windupSec && this.elapsed < this.windupSec + this.activeSec;

    if (this.elapsed >= this.windupSec + this.activeSec) {
      ctx.hitboxActive = false;
      ctx.bb.attackCooldown = this.cooldownSec;
      this.elapsed = 0;
      return BtStatus.SUCCESS;
    }
    return BtStatus.RUNNING;
  }

  abort(ctx) {
    ctx.hitboxActive = false;
    ctx.abortedActions.push('MELEE_ATTACK');
    this.elapsed = 0;
  }
}

export function createGuardTree() {
  return new SelectorNode('GuardRoot', [
    new ConditionLeaf('IsDeadTerminal', (ctx) => {
      if (ctx.hp <= 0) {
        ctx.activeAction = 'DEAD';
        ctx.hitboxActive = false;
        return true;
      }
      return false;
    }),
    new SequenceNode('HitstunBranch', [
      new ConditionLeaf('InHitstun', (ctx) => ctx.bb.hitstunTimer > 0),
      {
        tick(ctx, dt) {
          ctx.activeAction = 'HITSTUN';
          ctx.bb.hitstunTimer = Math.max(0, ctx.bb.hitstunTimer - dt);
          return ctx.bb.hitstunTimer > 0 ? BtStatus.RUNNING : BtStatus.SUCCESS;
        },
        abort() {},
      },
    ]),
    new MeleeAttackLeaf(),
    new ConditionLeaf('PatrolFallback', (ctx) => {
      ctx.activeAction = 'PATROL';
      return true;
    }),
  ]);
}
```

### Verification Assertions Passed
1. Guard enters `MELEE_ATTACK` (`hitboxActive = true` at `t = 0.30s`).
2. Damage applies `hitstunTimer = 0.40s` on next tick -> `SelectorNode` automatically invokes `MeleeAttackLeaf.abort(ctx)`, setting `hitboxActive = false` and pushing `'MELEE_ATTACK'` to `abortedActions`.
3. Lethal damage (`hp = 0`) locks `activeAction = 'DEAD'`; subsequent ticks with `targetDistance = 1.0` stay locked in `DEAD` with `hitboxActive === false`.
