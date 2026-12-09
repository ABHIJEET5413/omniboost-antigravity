# Transaction Fraud Classification Dataset

Starter tabular dataset for binary classification with severe class imbalance and missing values across mixed numeric and categorical features.

## Files

- `data/transactions.csv` — 2,500 labeled transaction records (~4% positive class).

## Schema

| Column | Type | Description |
| --- | --- | --- |
| `transaction_id` | string | Unique transaction identifier (`TX-000001` .. `TX-002500`) |
| `amount` | float (nullable) | Transaction amount in USD |
| `avg_amount_30d` | float (nullable) | Account 30-day rolling average transaction amount |
| `account_age_days` | integer (nullable) | Days since account registration |
| `tx_count_24h` | integer (nullable) | Number of transactions in the preceding 24 hours |
| `distance_km` | float (nullable) | Distance in km from account's usual location |
| `device_trust_score` | float (nullable) | Normalized device reputation score in `[0.0, 1.0]` |
| `merchant_category` | string (nullable) | Merchant vertical (`grocery`, `electronics`, `travel`, `crypto_exchange`, `dining`, `utilities`, `gift_cards`) |
| `channel` | string (nullable) | Payment channel (`web`, `mobile_app`, `pos_chip`, `pos_swipe`, `api`) |
| `country_region` | string (nullable) | Geographic region (`NA`, `EU`, `APAC`, `LATAM`, `MEA`) |
| `card_tier` | string (nullable) | Card product tier (`standard`, `gold`, `platinum`, `prepaid`) |
| `is_fraud` | integer (`0` / `1`) | Binary target label (`1` = fraudulent, `0` = legitimate) |
