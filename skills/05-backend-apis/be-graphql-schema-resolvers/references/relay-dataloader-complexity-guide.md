# GraphQL Relay, DataLoader & Query Cost Playbook

## 1. Relay Cursor Connection Specification Checklist

Every paginated collection MUST follow the Relay GraphQL Cursor Connections specification:

- Arguments: `first: Int` (`1..100`), `after: String`, optionally `last: Int` (`1..100`) and `before: String`. Reject requests supplying both `first` and `last` simultaneously with `BAD_USER_INPUT`.
- Connection Type (`<Entity>Connection`):
  - `edges: [<Entity>Edge!]!`
  - `pageInfo: PageInfo!`
- Edge Type (`<Entity>Edge`):
  - `cursor: String!` (opaque base64url encoded sort key + primary key)
  - `node: <Entity>!`
- `PageInfo` Type:
  - `hasNextPage: Boolean!`
  - `hasPreviousPage: Boolean!`
  - `startCursor: String`
  - `endCursor: String`

## 2. DataLoader Invariants & Common Bugs

| Invariant | Requirement | Failure Symptom if Violated |
| --- | --- | --- |
| Cardinality | Output array `.length === keys.length` | Runtime `DataLoader must be constructed with a function which accepts Array<key> and returns Promise<Array<value>>` |
| Positional Order | `result[i]` corresponds strictly to `keys[i]` | Parent A silently renders Parent B's child record |
| Missing Keys | Return `null` or `new Error(...)` at index `i` (never omit) | Array shifts left, corrupting every subsequent sibling |
| Tenant Scoping | Bind `tenantId` from request context into SQL `WHERE` | Cross-tenant IDOR via guessed global node IDs |
| One-to-Many Grouping | Group into `Map<ParentId, Child[]>` returning `keys.map(k => map.get(k) ?? [])` | Calling `.get()` without `?? []` breaks non-nullable lists |
| Composite Keys | Pass `cacheKeyFn: (k) => "${k.tenantId}:${k.id}"` for object keys | Object identity misses cache on identical value objects |

## 3. Query Complexity & DoS Cost Formula

Assign deterministic weights to fields before executing any resolver:

- Scalar field: `0` or `1` point
- Object relation (DataLoader-backed): `2` points
- Connection field (`first: N`): `1 + (N * childSubtreeCost)` (default `N = 25` if omitted)
- Mutation / expensive aggregation: `10` points

### Example Cost Calculation

```text
query {
  products(first: 50) {        # multiplier = 50
    edges {
      node {
        id                     # 1
        title                  # 1
        vendor {               # 2
          name                 # 1
        }
        reviews(first: 10) {   # multiplier = 10 -> 1 + 10 * (1 + 1) = 21
          edges { node { id rating } }
        }
      }
    }
  }
}
Total Cost = 1 + 50 * (1 + 1 + 2 + 1 + 21) = 1,301 > budget(1,000) => REJECTED pre-execution
```

## 4. Schema-Level Defense Layers

| Attack Vector | Defense Mechanism | Recommended Hard Cap |
| --- | --- | --- |
| Deep cyclic nesting | AST depth limit validation rule | `maxDepth = 7` |
| Alias batching (`a1: login ... a500: login`) | Alias count validation rule | `maxAliases = 15` |
| Directive overloading (`@skip @skip ...`) | Max directive validation rule | `maxDirectives = 4` per node |
| Wide paginated fanout | Complexity estimator with list multipliers | `maxComplexity = 1000` |
| Arbitrary client queries | Build-time persisted query SHA-256 allowlist | Reject unknown hashes in prod |
| Schema reconnaissance | Disable introspection & field suggestion leaks | `introspection: false` + mask `Did you mean` |

## 5. Field-Level `@auth` Directive Resolution Order

1. Wrap field resolvers at schema build time via `@graphql-tools/utils` `mapSchema(schema, { [MapperKind.OBJECT_FIELD]: ... })`.
2. Inspect `getDirective(schema, fieldConfig, 'auth')?.[0]` on both the field and its parent object type.
3. Before invoking the original resolver, verify `context.actor !== null` (`UNAUTHENTICATED`), `requiredRoles.includes(context.actor.role)` (`FORBIDDEN`), and if `ownerField` is specified, verify `source[ownerField] === context.actor.tenantId`.
4. Never bypass directive checks inside nested resolvers; treat every resolver entrypoint as reachable from any path.
