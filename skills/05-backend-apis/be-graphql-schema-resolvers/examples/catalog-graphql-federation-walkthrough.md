# Worked Example: Product Catalog GraphQL API (Relay + DataLoader + `@auth` + Complexity Limit)

## Input Request

> Build a production GraphQL schema and TypeScript resolver setup for a multi-tenant product catalog supporting Relay cursor pagination on `products`, batched `vendor` resolution via DataLoader without N+1 queries, `@auth` protection on `wholesaleCostCents`, and pre-execution complexity + depth caps.

## Frontier-Grade Output

### 1. GraphQL Schema (`src/graphql/schema.graphql`)

```graphql
directive @auth(requires: [Role!]!) on FIELD_DEFINITION

enum Role {
  VIEWER
  MERCHANDISER
  ADMIN
}

type PageInfo {
  hasNextPage: Boolean!
  hasPreviousPage: Boolean!
  startCursor: String
  endCursor: String
}

type Vendor {
  id: ID!
  name: String!
  countryCode: String!
}

type Product {
  id: ID!
  sku: String!
  title: String!
  retailPriceCents: Int!
  wholesaleCostCents: Int @auth(requires: [MERCHANDISER, ADMIN])
  vendor: Vendor
}

type ProductEdge {
  cursor: String!
  node: Product!
}

type ProductConnection {
  edges: [ProductEdge!]!
  pageInfo: PageInfo!
}

type Query {
  products(first: Int = 25, after: String): ProductConnection!
}
```

### 2. Per-Request DataLoader Context & `@auth` Directive (`src/graphql/context-and-directives.ts`)

```ts
import DataLoader from 'dataloader';
import { GraphQLError, GraphQLSchema, defaultFieldResolver } from 'graphql';
import { MapperKind, getDirective, mapSchema } from '@graphql-tools/utils';

export interface Actor {
  userId: string;
  tenantId: string;
  role: 'VIEWER' | 'MERCHANDISER' | 'ADMIN';
}

export interface VendorRow {
  id: string;
  name: string;
  countryCode: string;
}

export interface DbPool {
  query<T>(sql: string, params: unknown[]): Promise<{ rows: T[] }>;
}

export interface GraphQLContext {
  actor: Actor | null;
  db: DbPool;
  loaders: {
    vendorById: DataLoader<string, VendorRow | null>;
  };
}

export function createGraphQLContext(actor: Actor | null, db: DbPool): GraphQLContext {
  const tenantId = actor?.tenantId ?? '';
  const vendorById = new DataLoader<string, VendorRow | null>(async (vendorIds) => {
    if (!tenantId) return vendorIds.map(() => null);
    const { rows } = await db.query<VendorRow>(
      `SELECT id, name, country_code AS "countryCode"
       FROM vendors
       WHERE tenant_id = $1 AND id = ANY($2::uuid[])`,
      [tenantId, [...vendorIds]],
    );
    const byId = new Map(rows.map((row) => [row.id, row]));
    return vendorIds.map((id) => byId.get(id) ?? null);
  });

  return { actor, db, loaders: { vendorById } };
}

export function applyAuthDirective(schema: GraphQLSchema): GraphQLSchema {
  return mapSchema(schema, {
    [MapperKind.OBJECT_FIELD]: (fieldConfig) => {
      const authDirective = getDirective(schema, fieldConfig, 'auth')?.[0] as
        | { requires: Actor['role'][] }
        | undefined;
      if (!authDirective) return fieldConfig;

      const { resolve = defaultFieldResolver } = fieldConfig;
      fieldConfig.resolve = (source, args, context: GraphQLContext, info) => {
        if (!context.actor) {
          throw new GraphQLError('Authentication required', {
            extensions: { code: 'UNAUTHENTICATED' },
          });
        }
        if (!authDirective.requires.includes(context.actor.role)) {
          throw new GraphQLError('Insufficient role for field', {
            extensions: { code: 'FORBIDDEN' },
          });
        }
        return resolve(source, args, context, info);
      };
      return fieldConfig;
    },
  });
}
```

### 3. Relay Connection Resolver & Complexity Validation (`src/graphql/resolvers.ts`)

```ts
import { GraphQLError } from 'graphql';
import { createComplexityLimitRule } from 'graphql-validation-complexity';
import depthLimit from 'graphql-depth-limit';
import type { GraphQLContext } from './context-and-directives.js';

interface ProductRow {
  id: string;
  sku: string;
  title: string;
  retailPriceCents: number;
  wholesaleCostCents: number;
  vendorId: string;
  createdAt: string;
}

export const securityValidationRules = [
  depthLimit(7),
  createComplexityLimitRule(1000, {
    scalarCost: 1,
    objectCost: 2,
    listFactor: 25,
  }),
];

export const resolvers = {
  Query: {
    async products(
      _: unknown,
      args: { first?: number; after?: string },
      ctx: GraphQLContext,
    ) {
      if (!ctx.actor) {
        throw new GraphQLError('Authentication required', { extensions: { code: 'UNAUTHENTICATED' } });
      }
      const limit = args.first ?? 25;
      if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        throw new GraphQLError('Argument "first" must be between 1 and 100', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }

      const decoded = args.after
        ? (JSON.parse(Buffer.from(args.after, 'base64url').toString('utf8')) as { c: string; i: string })
        : null;

      const { rows } = await ctx.db.query<ProductRow>(
        decoded
          ? `SELECT id, sku, title, retail_price_cents AS "retailPriceCents",
                    wholesale_cost_cents AS "wholesaleCostCents", vendor_id AS "vendorId", created_at AS "createdAt"
             FROM products
             WHERE tenant_id = $1 AND (created_at, id) < ($2::timestamptz, $3::uuid)
             ORDER BY created_at DESC, id DESC
             LIMIT $4`
          : `SELECT id, sku, title, retail_price_cents AS "retailPriceCents",
                    wholesale_cost_cents AS "wholesaleCostCents", vendor_id AS "vendorId", created_at AS "createdAt"
             FROM products
             WHERE tenant_id = $1
             ORDER BY created_at DESC, id DESC
             LIMIT $2`,
        decoded
          ? [ctx.actor.tenantId, decoded.c, decoded.i, limit + 1]
          : [ctx.actor.tenantId, limit + 1],
      );

      const hasNextPage = rows.length > limit;
      const slice = hasNextPage ? rows.slice(0, limit) : rows;
      const edges = slice.map((node) => ({
        cursor: Buffer.from(JSON.stringify({ c: node.createdAt, i: node.id })).toString('base64url'),
        node,
      }));

      return {
        edges,
        pageInfo: {
          hasNextPage,
          hasPreviousPage: Boolean(decoded),
          startCursor: edges[0]?.cursor ?? null,
          endCursor: edges[edges.length - 1]?.cursor ?? null,
        },
      };
    },
  },
  Product: {
    vendor(parent: ProductRow, _: unknown, ctx: GraphQLContext) {
      return ctx.loaders.vendorById.load(parent.vendorId);
    },
  },
};
```

## Verification Output

```text
$ vitest run tests/graphql-catalog.spec.ts
 ✓ resolves 50 products + nested vendors in exactly 2 SQL queries (1 products + 1 ANY(vendorIds)) (18ms)
 ✓ returns null + FORBIDDEN extension on wholesaleCostCents for VIEWER while preserving public fields (6ms)
 ✓ rejects query exceeding depth 7 before executing any resolver (3ms)
 ✓ rejects first=250 with BAD_USER_INPUT (2ms)
 ✓ isolates DataLoader cache between concurrent Tenant A and Tenant B requests (7ms)
Test Files  1 passed (1) | Tests  5 passed (5)
```
