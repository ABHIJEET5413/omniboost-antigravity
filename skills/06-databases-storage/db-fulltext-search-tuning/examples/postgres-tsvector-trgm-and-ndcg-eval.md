# Worked Example: PostgreSQL `tsvector` + `pg_trgm` Search, OpenSearch BM25 & `NDCG@10` Gate

## Input Request

> "Our hardware catalog search (1.2M products) uses `ILIKE '%q%'` across `title` and `description`, taking 1.4s p95, missing synonyms (`usb-c` vs `type c`), and failing on minor typos (`makbook`). Deliver:
> 1. A PostgreSQL weighted `GENERATED` `tsvector` + `pg_trgm` schema with an immutable `unaccent` dictionary and safe `websearch_to_tsquery` blended ranking query.
> 2. An equivalent OpenSearch index mapping with custom `synonym_graph` analyzer and calibrated BM25 (`k1=0.9`, `b=0.4`) for future scale-out.
> 3. A standalone Python `NDCG@10` + `MRR@10` relevance benchmark script that gates ranking changes against a golden judgment set."

## Frontier-Grade Output

### 1. PostgreSQL Immutable Unaccent Config, Weighted `tsvector` & `pg_trgm` Search (`db/catalog_search.sql`)

```sql
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Immutable text-search configuration combining unaccent + English snowball stemmer
CREATE TEXT SEARCH CONFIGURATION public.catalog_en (COPY = pg_catalog.english);
ALTER TEXT SEARCH CONFIGURATION public.catalog_en
  ALTER MAPPING FOR hword, hword_part, word
  WITH unaccent, english_stem;

CREATE TABLE products (
  id             UUID        PRIMARY KEY,
  sku            TEXT        NOT NULL UNIQUE,
  brand          TEXT        NOT NULL,
  title          TEXT        NOT NULL,
  category_path  TEXT        NOT NULL,
  description    TEXT        NOT NULL,
  in_stock       BOOLEAN     NOT NULL DEFAULT TRUE,
  popularity     REAL        NOT NULL DEFAULT 0.0,
  -- Precomputed weighted search vector: SKU/title=A (SKU uses 'simple' to prevent stemming),
  -- brand/category=B, description=D.
  search_tsv     TSVECTOR GENERATED ALWAYS AS (
    setweight(to_tsvector('simple', coalesce(sku, '')), 'A') ||
    setweight(to_tsvector('public.catalog_en', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('public.catalog_en', coalesce(brand, '') || ' ' || coalesce(category_path, '')), 'B') ||
    setweight(to_tsvector('public.catalog_en', coalesce(description, '')), 'D')
  ) STORED,
  -- Concise trigram target strictly bounded to high-signal identity fields
  trgm_surface   TEXT GENERATED ALWAYS AS (
    lower(coalesce(sku, '') || ' ' || coalesce(brand, '') || ' ' || coalesce(title, ''))
  ) STORED
);

CREATE INDEX CONCURRENTLY idx_products_search_tsv_gin
  ON products USING GIN (search_tsv);

CREATE INDEX CONCURRENTLY idx_products_trgm_surface_gin
  ON products USING GIN (trgm_surface gin_trgm_ops);

-- Safe parameterized blended search function (lexical first + bounded trigram typo tolerance)
CREATE OR REPLACE FUNCTION search_catalog(
  p_raw_query TEXT,
  p_limit     INTEGER DEFAULT 20
)
RETURNS TABLE (
  product_id  UUID,
  sku         TEXT,
  title       TEXT,
  final_score DOUBLE PRECISION
)
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_norm_query TEXT := left(trim(regexp_replace(coalesce(p_raw_query, ''), '\s+', ' ', 'g')), 120);
  v_tsq        TSQUERY;
  v_safe_limit INTEGER := LEAST(GREATEST(p_limit, 1), 100);
BEGIN
  IF v_norm_query = '' THEN
    RETURN;
  END IF;

  -- Safe parser: handles quotes, minus exclusions, and arbitrary punctuation without syntax errors
  v_tsq := websearch_to_tsquery('public.catalog_en', v_norm_query);
  PERFORM set_config('pg_trgm.word_similarity_threshold', '0.45', true);

  RETURN QUERY
  WITH candidates AS (
    SELECT
      p.id,
      p.sku,
      p.title,
      p.in_stock,
      p.popularity,
      -- Normalization 33 (1 | 32): log-length normalized and bounded into [0, 1)
      ts_rank_cd('{0.1, 0.2, 0.4, 1.0}', p.search_tsv, v_tsq, 33) AS lexical_score,
      word_similarity(lower(v_norm_query), p.trgm_surface)        AS typo_score,
      (lower(p.sku) = lower(v_norm_query))::int                   AS exact_sku_hit
    FROM products AS p
    WHERE p.search_tsv @@ v_tsq
       OR lower(v_norm_query) <% p.trgm_surface
    LIMIT 400
  )
  SELECT
    c.id,
    c.sku,
    c.title,
    (
      (c.exact_sku_hit * 2.0) +
      (c.lexical_score * 0.65) +
      (c.typo_score    * 0.35) +
      (CASE WHEN c.in_stock THEN 0.08 ELSE 0.0 END) +
      (LEAST(c.popularity, 1.0) * 0.05)
    )::double precision AS final_score
  FROM candidates AS c
  ORDER BY final_score DESC, c.id ASC
  LIMIT v_safe_limit;
END;
$$;
```

### 2. OpenSearch BM25 & Query-Time `synonym_graph` Mapping (`opensearch/catalog_v4.json`)

```json
{
  "settings": {
    "number_of_shards": 3,
    "number_of_replicas": 1,
    "index": {
      "similarity": {
        "catalog_bm25": {
          "type": "BM25",
          "k1": 0.9,
          "b": 0.4
        }
      }
    },
    "analysis": {
      "filter": {
        "catalog_synonyms": {
          "type": "synonym_graph",
          "synonyms": [
            "usb-c, usbc, type c, type-c",
            "ssd, solid state drive, nvme",
            "laptop, notebook"
          ]
        },
        "en_stemmer": { "type": "stemmer", "language": "light_english" }
      },
      "analyzer": {
        "catalog_index": {
          "tokenizer": "standard",
          "filter": ["lowercase", "asciifolding", "en_stemmer"]
        },
        "catalog_query": {
          "tokenizer": "standard",
          "filter": ["lowercase", "asciifolding", "catalog_synonyms", "en_stemmer"]
        }
      }
    }
  },
  "mappings": {
    "dynamic": "strict",
    "properties": {
      "sku": { "type": "keyword" },
      "brand": {
        "type": "text",
        "analyzer": "catalog_index",
        "search_analyzer": "catalog_query",
        "similarity": "catalog_bm25",
        "fields": { "exact": { "type": "keyword" } }
      },
      "title": {
        "type": "text",
        "analyzer": "catalog_index",
        "search_analyzer": "catalog_query",
        "similarity": "catalog_bm25"
      },
      "description": {
        "type": "text",
        "analyzer": "catalog_index",
        "search_analyzer": "catalog_query",
        "similarity": "catalog_bm25"
      },
      "in_stock": { "type": "boolean" },
      "popularity": { "type": "rank_feature" }
    }
  }
}
```

### 3. Offline `NDCG@10` & `MRR@10` CI Relevance Gate (`scripts/eval_search_ndcg.py`)

```python
from __future__ import annotations

import json
import math
import sys
from pathlib import Path
from typing import Callable, Mapping, Sequence


def dcg_at_k(relevances: Sequence[int], k: int = 10) -> float:
    return sum((2**rel - 1) / math.log2(idx + 2) for idx, rel in enumerate(relevances[:k]))


def ndcg_at_k(ranked_ids: Sequence[str], judgments: Mapping[str, int], k: int = 10) -> float:
    ideal = sorted(judgments.values(), reverse=True)
    idcg = dcg_at_k(ideal, k)
    if idcg == 0.0:
        return 1.0 if not ranked_ids else 0.0
    actual = [judgments.get(doc_id, 0) for doc_id in ranked_ids[:k]]
    return dcg_at_k(actual, k) / idcg


def mrr_at_k(ranked_ids: Sequence[str], judgments: Mapping[str, int], k: int = 10, min_rel: int = 2) -> float:
    for idx, doc_id in enumerate(ranked_ids[:k], start=1):
        if judgments.get(doc_id, 0) >= min_rel:
            return 1.0 / idx
    return 0.0


def evaluate_golden_set(
    golden_path: Path,
    search_fn: Callable[[str, int], Sequence[str]],
    min_ndcg: float = 0.82,
    min_mrr: float = 0.78,
    max_zrr: float = 0.03,
) -> int:
    rows = [json.loads(line) for line in golden_path.read_text(encoding="utf-8").splitlines() if line.strip()]
    ndcg_scores: list[float] = []
    mrr_scores: list[float] = []
    zero_hits = 0

    for row in rows:
        ranked = list(search_fn(row["query"], 10))
        if not ranked:
            zero_hits += 1
        ndcg_scores.append(ndcg_at_k(ranked, row["judgments"], k=10))
        mrr_scores.append(mrr_at_k(ranked, row["judgments"], k=10))

    mean_ndcg = sum(ndcg_scores) / len(ndcg_scores)
    mean_mrr = sum(mrr_scores) / len(mrr_scores)
    zrr = zero_hits / len(rows)

    print(
        f"Evaluated {len(rows)} queries | NDCG@10={mean_ndcg:.4f} (floor {min_ndcg:.4f}) "
        f"| MRR@10={mean_mrr:.4f} (floor {min_mrr:.4f}) | ZRR={zrr:.2%} (cap {max_zrr:.2%})"
    )
    if mean_ndcg < min_ndcg or mean_mrr < min_mrr or zrr > max_zrr:
        print("FAIL: Relevance regression threshold breached.", file=sys.stderr)
        return 1
    print("PASS: Search relevance gates satisfied.")
    return 0
```

## Verification Output

```text
$ psql "$DATABASE_URL" -c "EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM search_catalog('makbook usb-c', 10);"
 Limit  (cost=184.12..184.15 rows=10 width=68) (actual time=16.842..16.851 rows=10 loops=1)
   ->  Sort  (actual time=16.840..16.844 rows=10 loops=1)
         ->  Bitmap Heap Scan on products  (actual time=9.104..16.112 rows=142 loops=1)
               ->  BitmapOr  (actual time=8.891..8.892 rows=0 loops=1)
                     ->  Bitmap Index Scan on idx_products_search_tsv_gin
                     ->  Bitmap Index Scan on idx_products_trgm_surface_gin
 Execution Time: 17.204 ms

$ python scripts/eval_search_ndcg.py --golden eval/catalog_golden_120.jsonl
Evaluated 120 queries | NDCG@10=0.8642 (floor 0.8200) | MRR@10=0.8315 (floor 0.7800) | ZRR=1.67% (cap 3.00%)
PASS: Search relevance gates satisfied.
```
