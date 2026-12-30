# Worked Example: `POST /v1/invoices` OpenAPI + Multi-SDK Reference

## Input Request
> "Document `POST /v1/invoices` with OpenAPI 3.1 schema, idempotency behavior, RFC 9457 error responses, and matching cURL + TypeScript + Python SDK examples."

## Frontier-Grade Output

### OpenAPI 3.1 Operation Excerpt
```yaml
paths:
  /v1/invoices:
    post:
      operationId: createInvoice
      tags: [Invoices]
      summary: Create a finalized or draft customer invoice
      security:
        - bearerAuth: ["invoices:write"]
      parameters:
        - name: Idempotency-Key
          in: header
          required: true
          description: Client-generated UUIDv4/v7 retained for 24 hours to guarantee safe retries.
          schema: { type: string, format: uuid }
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [customer_id, currency, line_items]
              properties:
                customer_id: { type: string, pattern: "^cus_[a-zA-Z0-9]{12}$" }
                currency: { type: string, enum: [USD, EUR, GBP] }
                due_days: { type: integer, minimum: 0, maximum: 90, default: 30 }
                line_items:
                  type: array
                  minItems: 1
                  maxItems: 50
                  items:
                    type: object
                    required: [description, unit_amount_cents, quantity]
                    properties:
                      description: { type: string, minLength: 1, maxLength: 200 }
                      unit_amount_cents: { type: integer, minimum: 1 }
                      quantity: { type: integer, minimum: 1, maximum: 10000 }
      responses:
        "201":
          description: Invoice created (or replayed from matching Idempotency-Key)
        "409":
          description: Same Idempotency-Key reused with a different request body
        "422":
          description: Field validation failure (`application/problem+json`)
        "429":
          description: Rate limit exceeded; inspect `Retry-After` header
```

### Multi-Language Runnable Snippets

```bash
curl -sS -X POST "https://api.example.com/v1/invoices" \
  -H "Authorization: Bearer ${API_TOKEN}" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \
  -d '{
    "customer_id": "cus_8f3a2c91b40e",
    "currency": "USD",
    "due_days": 15,
    "line_items": [
      { "description": "Pro Plan — June", "unit_amount_cents": 4900, "quantity": 2 }
    ]
  }'
```

```ts
import { BillingClient, ApiError } from '@example/billing-sdk';

const client = new BillingClient({ apiKey: process.env.API_TOKEN ?? '' });

try {
  const invoice = await client.invoices.create(
    {
      customerId: 'cus_8f3a2c91b40e',
      currency: 'USD',
      dueDays: 15,
      lineItems: [{ description: 'Pro Plan — June', unitAmountCents: 4900, quantity: 2 }],
    },
    { idempotencyKey: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d' }
  );
  console.log('Created invoice:', invoice.id, invoice.totalCents);
} catch (err) {
  if (err instanceof ApiError && err.status === 429) {
    console.error(`Rate limited; retry after ${err.retryAfterSeconds}s`);
  } else {
    throw err;
  }
}
```
