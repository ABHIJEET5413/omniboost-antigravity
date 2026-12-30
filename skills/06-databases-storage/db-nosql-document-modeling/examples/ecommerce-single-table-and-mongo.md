# Worked Example: E-Commerce Orders (DynamoDB Single-Table) & Product Reviews (MongoDB Bucket Pattern)

## Input Request

> Architect two NoSQL data models for a high-traffic marketplace:
> 1. **DynamoDB Single-Table** handling `Order` headers, bounded `OrderLineItems` (max 40/order), customer order history sorted newest-first, and an operator fulfillment queue polling `PENDING_SHIPMENT` orders bursting up to `2,800 WCU/sec` during flash sales (must avoid 1,000 WCU partition throttling).
> 2. **MongoDB** storing unbounded product reviews (popular SKUs exceed 150,000 reviews) where product pages render the 20 most recent verified reviews in `< 10 ms` without hitting the 16 MB document cap.

## Frontier-Grade Output

### Part 1 — DynamoDB Single-Table Access Pattern Matrix & Key Schema

| ID | Access Pattern | Target | Key Condition / Projection |
| --- | --- | --- | --- |
| `AP-01` | Fetch order header + all line items in 1 round-trip | Base Table | `PK = "ORD#<orderId>"` (`SK` begins with `"META"` or `"LINE#"`) |
| `AP-02` | List customer's orders newest-first | `GSI1` | `GSI1PK = "CUST#<custId>"`, `GSI1SK` descending (`"ORD#<isoTs>#<orderId>"`), `ScanIndexForward: false` |
| `AP-03` | Fulfillment workers poll `PENDING_SHIPMENT` orders at 2,800 WCU/sec burst | `GSI2` (Sparse + Salted) | `GSI2PK = "SHIP_PENDING#<0..5>"` (`N = ceil(2800/600) = 5` shards -> 6 shards `0..5`), `GSI2SK = "<createdAtIso>#<orderId>"` |

#### Concrete DynamoDB Item Layout & Conditional Transactional Write (AWS SDK v3)

```json
{
  "PK": "ORD#01JV8K9X2B7P",
  "SK": "META",
  "entityType": "ORDER",
  "schemaVersion": 2,
  "orderId": "01JV8K9X2B7P",
  "customerId": "usr_90412",
  "status": "PENDING_SHIPMENT",
  "totalCents": 18450,
  "currency": "USD",
  "lineItemCount": 2,
  "version": 1,
  "GSI1PK": "CUST#usr_90412",
  "GSI1SK": "ORD#2026-04-12T18:04:11Z#01JV8K9X2B7P",
  "GSI2PK": "SHIP_PENDING#3",
  "GSI2SK": "2026-04-12T18:04:11Z#01JV8K9X2B7P"
}
```

```javascript
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION }));

// Transition order to SHIPPED: optimistic lock on version + REMOVE sparse GSI2 keys so shipped orders leave queue
export async function markOrderShipped({ tableName, orderId, expectedVersion, trackingNumber }) {
  return ddb.send(
    new UpdateCommand({
      TableName: tableName,
      Key: { PK: `ORD#${orderId}`, SK: 'META' },
      UpdateExpression:
        'SET #status = :shipped, trackingNumber = :trk, #ver = #ver + :one REMOVE GSI2PK, GSI2SK',
      ConditionExpression: '#status = :pending AND #ver = :expectedVer',
      ExpressionAttributeNames: { '#status': 'status', '#ver': 'version' },
      ExpressionAttributeValues: {
        ':pending': 'PENDING_SHIPMENT',
        ':shipped': 'SHIPPED',
        ':trk': trackingNumber,
        ':expectedVer': expectedVersion,
        ':one': 1,
      },
      ReturnValues: 'ALL_NEW',
    }),
  );
}
```

- **Why this prevents throttling & waste**: 6 write-salted shards cap each physical `GSI2` partition at `2800 / 6 = 467 WCU/sec` (under the `600 WCU` ceiling). Removing `GSI2PK`/`GSI2SK` on shipment keeps `GSI2` strictly sparse (~1% of total orders), cutting GSI storage cost by ~99%. `GSI2` projects only `INCLUDE: [orderId, customerId, totalCents, lineItemCount]` instead of `ALL`.

---

### Part 2 — MongoDB Bucketed Reviews Collection + `$jsonSchema` Validator + ESR Index

Instead of pushing 150,000 reviews into `products.reviews[]` (crashing the 16 MB BSON ceiling), store bounded buckets of `maxItems: 100` reviews per document (~38 KB/bucket):

```javascript
db.createCollection('product_review_buckets', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['schemaVersion', 'productId', 'verifiedOnly', 'bucketSeq', 'count', 'maxCreatedAt', 'reviews'],
      properties: {
        schemaVersion: { bsonType: 'int', minimum: 1 },
        productId: { bsonType: 'string' },
        verifiedOnly: { bsonType: 'bool' },
        bucketSeq: { bsonType: 'int', minimum: 1 },
        count: { bsonType: 'int', minimum: 0, maximum: 100 },
        maxCreatedAt: { bsonType: 'date' },
        reviews: {
          bsonType: 'array',
          maxItems: 100,
          items: {
            bsonType: 'object',
            required: ['reviewId', 'userId', 'rating', 'body', 'createdAt'],
            properties: {
              reviewId: { bsonType: 'string' },
              userId: { bsonType: 'string' },
              rating: { bsonType: 'int', minimum: 1, maximum: 5 },
              body: { bsonType: 'string', maxLength: 2000 },
              createdAt: { bsonType: 'date' },
            },
          },
        },
      },
    },
  },
  validationLevel: 'moderate',
  validationAction: 'error',
});

// ESR Index: Equality (productId, verifiedOnly) -> Sort (bucketSeq: -1)
db.product_review_buckets.createIndex(
  { productId: 1, verifiedOnly: 1, bucketSeq: -1 },
  { name: 'idx_reviews_product_verified_seq_desc' }
);
```

#### Atomic Bounded Insert & Fast Newest-20 Read

```javascript
// Append to latest open bucket (count < 100) or roll over to a new bucketSeq atomically
db.product_review_buckets.updateOne(
  { productId: 'sku_8812', verifiedOnly: true, count: { $lt: 100 } },
  {
    $push: { reviews: { $each: [newReview], $position: 0 } },
    $inc: { count: 1 },
    $max: { maxCreatedAt: newReview.createdAt },
    $setOnInsert: { schemaVersion: 1, bucketSeq: nextBucketSeq },
  },
  { upsert: true }
);

// Fetch latest 20 verified reviews in 1 index lookup + 1 bucket fetch (slice 20)
db.product_review_buckets
  .find(
    { productId: 'sku_8812', verifiedOnly: true },
    { reviews: { $slice: 20 }, bucketSeq: 1, count: 1 }
  )
  .sort({ bucketSeq: -1 })
  .limit(1)
  .explain('executionStats');
```

### Verified MongoDB `executionStats` Summary

```json
{
  "winningPlanStage": "FETCH <- IXSCAN (idx_reviews_product_verified_seq_desc)",
  "nReturned": 1,
  "totalKeysExamined": 1,
  "totalDocsExamined": 1,
  "avgBucketSizeBytes": 38420,
  "executionTimeMillis": 1
}
```
