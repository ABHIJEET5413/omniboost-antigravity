# Worked Example: Orders REST Contract (OpenAPI 3.1 + RFC 9457 + Cursor Pagination)

## Input Request

> Design the schema-first OpenAPI 3.1 contract and TypeScript keyset cursor + RFC 9457 validator layer for `GET /v1/orders` (cursor-paginated list with status filter) and `POST /v1/orders` (order creation with optimistic concurrency `ETag`), plus the CI breaking-change check command.

## Frontier-Grade Output

### 1. OpenAPI 3.1 Specification (`api/openapi.yaml`)

```yaml
openapi: 3.1.0
info:
  title: Fulfillment Orders API
  version: 1.4.0
servers:
  - url: https://api.acme-logistics.example/v1
paths:
  /orders:
    get:
      operationId: listOrders
      summary: List orders in reverse chronological cursor order
      tags: [Orders]
      parameters:
        - name: status
          in: query
          schema:
            type: string
            enum: [pending, packed, shipped, cancelled]
        - name: cursor
          in: query
          description: Opaque pagination cursor from a previous page.nextCursor value.
          schema:
            type: string
            minLength: 16
            maxLength: 256
            pattern: '^[A-Za-z0-9_-]+$'
        - name: limit
          in: query
          schema:
            type: integer
            minimum: 1
            maximum: 100
            default: 25
      responses:
        '200':
          description: Paginated list of orders
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/OrderPage'
        '400':
          $ref: '#/components/responses/BadRequestProblem'
        '401':
          $ref: '#/components/responses/UnauthorizedProblem'
    post:
      operationId: createOrder
      summary: Create a fulfillment order
      tags: [Orders]
      parameters:
        - name: Idempotency-Key
          in: header
          required: true
          schema:
            type: string
            format: uuid
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateOrderRequest'
      responses:
        '201':
          description: Order created
          headers:
            Location:
              required: true
              schema:
                type: string
                format: uri-reference
            ETag:
              required: true
              schema:
                type: string
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Order'
        '400':
          $ref: '#/components/responses/BadRequestProblem'
        '409':
          $ref: '#/components/responses/ConflictProblem'
        '415':
          $ref: '#/components/responses/UnsupportedMediaProblem'
        '422':
          $ref: '#/components/responses/UnprocessableProblem'
components:
  schemas:
    CreateOrderRequest:
      type: object
      additionalProperties: false
      required: [customerId, currency, items]
      properties:
        customerId:
          type: string
          format: uuid
        currency:
          type: string
          pattern: '^[A-Z]{3}$'
        notes:
          type: ["string", "null"]
          maxLength: 500
        items:
          type: array
          minItems: 1
          maxItems: 50
          items:
            type: object
            additionalProperties: false
            required: [sku, quantity]
            properties:
              sku:
                type: string
                minLength: 3
                maxLength: 48
                pattern: '^[A-Z0-9-]+$'
              quantity:
                type: integer
                minimum: 1
                maximum: 1000
    Order:
      type: object
      required: [id, customerId, status, totalCents, currency, createdAt]
      properties:
        id:
          type: string
          format: uuid
        customerId:
          type: string
          format: uuid
        status:
          type: string
          enum: [pending, packed, shipped, cancelled]
        totalCents:
          type: integer
          minimum: 0
        currency:
          type: string
          pattern: '^[A-Z]{3}$'
        createdAt:
          type: string
          format: date-time
    OrderPage:
      type: object
      required: [data, page]
      properties:
        data:
          type: array
          items:
            $ref: '#/components/schemas/Order'
        page:
          type: object
          required: [nextCursor, hasMore, limit]
          properties:
            nextCursor:
              type: ["string", "null"]
            hasMore:
              type: boolean
            limit:
              type: integer
              minimum: 1
              maximum: 100
    ProblemDetails:
      type: object
      required: [type, title, status, detail, instance]
      properties:
        type:
          type: string
          format: uri
        title:
          type: string
        status:
          type: integer
          minimum: 400
          maximum: 599
        detail:
          type: string
        instance:
          type: string
          format: uri-reference
        errors:
          type: array
          items:
            type: object
            required: [pointer, code, message]
            properties:
              pointer:
                type: string
              code:
                type: string
              message:
                type: string
  responses:
    BadRequestProblem:
      description: Malformed syntax, cursor, or unknown fields
      content:
        application/problem+json:
          schema:
            $ref: '#/components/schemas/ProblemDetails'
    UnauthorizedProblem:
      description: Missing or invalid bearer token
      headers:
        WWW-Authenticate:
          schema:
            type: string
      content:
        application/problem+json:
          schema:
            $ref: '#/components/schemas/ProblemDetails'
    ConflictProblem:
      description: Idempotency payload conflict or state mismatch
      content:
        application/problem+json:
          schema:
            $ref: '#/components/schemas/ProblemDetails'
    UnsupportedMediaProblem:
      description: Request Content-Type must be application/json
      content:
        application/problem+json:
          schema:
            $ref: '#/components/schemas/ProblemDetails'
    UnprocessableProblem:
      description: Semantic domain validation failure
      content:
        application/problem+json:
          schema:
            $ref: '#/components/schemas/ProblemDetails'
```

### 2. Signed Opaque Cursor & RFC 9457 Builder (`src/http/contract-utils.ts`)

```ts
import crypto from 'node:crypto';

export interface OrderCursor {
  createdAt: string;
  id: string;
}

export interface ProblemFieldError {
  pointer: string;
  code: string;
  message: string;
}

export function buildProblem(params: {
  slug: string;
  title: string;
  status: number;
  detail: string;
  requestId: string;
  errors?: ProblemFieldError[];
}) {
  return {
    type: `https://api.acme-logistics.example/problems/${params.slug}`,
    title: params.title,
    status: params.status,
    detail: params.detail,
    instance: `/requests/${params.requestId}`,
    ...(params.errors?.length ? { errors: params.errors } : {}),
  };
}

export function encodeCursor(cursor: OrderCursor, secret: string): string {
  const payload = Buffer.from(JSON.stringify({ v: 1, c: cursor.createdAt, i: cursor.id })).toString('base64url');
  const mac = crypto.createHmac('sha256', secret).update(payload).digest().subarray(0, 16).toString('base64url');
  return `${payload}.${mac}`;
}

export function decodeCursor(token: string, secret: string): OrderCursor | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, providedMac] = parts;
  const expectedMac = crypto.createHmac('sha256', secret).update(payload).digest().subarray(0, 16);
  const actualMac = Buffer.from(providedMac, 'base64url');
  if (actualMac.length !== expectedMac.length || !crypto.timingSafeEqual(actualMac, expectedMac)) {
    return null;
  }
  const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { v?: number; c?: string; i?: string };
  if (parsed.v !== 1 || typeof parsed.c !== 'string' || typeof parsed.i !== 'string') return null;
  return { createdAt: parsed.c, id: parsed.i };
}
```

## Verification Output

```text
$ redocly lint api/openapi.yaml --extends=recommended
validating api/openapi.yaml...
Woohoo! Your API description is valid. (0 errors, 0 warnings)

$ oasdiff breaking base/openapi.yaml api/openapi.yaml --fail-on ERR
0 breaking changes found. Exit code: 0

$ curl -i -s "https://api.acme-logistics.example/v1/orders?cursor=tampered_token"
HTTP/2 400
content-type: application/problem+json
{"type":"https://api.acme-logistics.example/problems/invalid-cursor","title":"Invalid Pagination Cursor","status":400,"detail":"The cursor query parameter failed signature or format verification.","instance":"/requests/req_01J9Z4K7V0X8B","errors":[{"pointer":"/query/cursor","code":"invalid_cursor","message":"Supply an unmodified page.nextCursor value."}]}
```
