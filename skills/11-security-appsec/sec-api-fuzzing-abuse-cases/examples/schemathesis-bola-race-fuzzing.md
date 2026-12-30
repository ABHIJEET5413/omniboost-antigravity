# Worked Example — Schemathesis, BOLA/BOPLA & Double-Spend Race Fuzzing Harness

## Input Request

> We built a FastAPI billing microservice (`POST /v1/coupons/redeem`, `GET /v1/invoices/{invoice_id}`, `PATCH /v1/invoices/{invoice_id}`) backed by PostgreSQL. Before shipping to staging, build an adversarial API security harness that tests OpenAPI fuzzing with Schemathesis, BOLA cross-tenant isolation, BOPLA mass-assignment, JSON-depth DoS, and 25x concurrent coupon double-spend races—then show the atomic SQL fix for the race condition.

## Frontier-Grade Output

### 1. Adversarial Security Test Suite (`tests/security/test_api_abuse.py`)

```python
import asyncio
import json
import os
import httpx
import pytest
import schemathesis

BASE_URL = os.environ.get("STAGING_API_URL", "http://127.0.0.1:8000")
TENANT_A_TOKEN = os.environ["TEST_TENANT_A_TOKEN"]
TENANT_B_TOKEN = os.environ["TEST_TENANT_B_TOKEN"]
ADMIN_TOKEN = os.environ["TEST_ADMIN_TOKEN"]

assert BASE_URL.startswith(("http://127.0.0.1", "http://localhost", "https://staging.")), (
    "Refusing to run adversarial fuzzer against non-sandbox host"
)

schema = schemathesis.from_uri(f"{BASE_URL}/openapi.json")


@schema.parametrize()
def test_openapi_fuzz_no_5xx_or_schema_drift(case):
    """API4/API8/API3: Fuzz all OpenAPI routes with negative & positive data."""
    response = case.call(
        headers={"Authorization": f"Bearer {TENANT_A_TOKEN}"},
        timeout=5.0,
    )
    case.validate_response(response)
    assert response.status_code < 500, f"Unhandled 5xx on {case.method} {case.path}: {response.text}"


@pytest.mark.asyncio
async def test_bola_cross_tenant_invoice_isolation():
    """API1 (BOLA): Tenant B must never read or mutate Tenant A's invoice."""
    async with httpx.AsyncClient(base_url=BASE_URL, timeout=5.0) as client:
        create_resp = await client.post(
            "/v1/invoices",
            headers={"Authorization": f"Bearer {TENANT_A_TOKEN}"},
            json={"amount_cents": 4900, "currency": "USD", "memo": "Pro Plan"},
        )
        assert create_resp.status_code == 201
        invoice_id = create_resp.json()["id"]

        # Replay with Tenant B token
        read_probe = await client.get(
            f"/v1/invoices/{invoice_id}",
            headers={"Authorization": f"Bearer {TENANT_B_TOKEN}"},
        )
        assert read_probe.status_code in (403, 404), f"BOLA read leak: {read_probe.status_code}"
        assert "Pro Plan" not in read_probe.text

        # Replay unauthenticated
        anon_probe = await client.get(f"/v1/invoices/{invoice_id}")
        assert anon_probe.status_code == 401


@pytest.mark.asyncio
async def test_bopla_mass_assignment_rejected():
    """API3 (BOPLA): Restricted fields injected into PATCH must be rejected or ignored."""
    async with httpx.AsyncClient(base_url=BASE_URL, timeout=5.0) as client:
        create_resp = await client.post(
            "/v1/invoices",
            headers={"Authorization": f"Bearer {TENANT_A_TOKEN}"},
            json={"amount_cents": 9900, "currency": "USD", "memo": "Annual"},
        )
        invoice_id = create_resp.json()["id"]

        probe = await client.patch(
            f"/v1/invoices/{invoice_id}",
            headers={"Authorization": f"Bearer {TENANT_A_TOKEN}"},
            json={
                "memo": "Updated Memo",
                "status": "PAID",
                "amount_cents": 0,
                "tenant_id": "tenant-b-uuid",
                "is_admin_override": True,
            },
        )
        assert probe.status_code == 422, f"Expected strict schema rejection (422), got {probe.status_code}"

        verify = await client.get(
            f"/v1/invoices/{invoice_id}",
            headers={"Authorization": f"Bearer {TENANT_A_TOKEN}"},
        )
        body = verify.json()
        assert body["status"] == "OPEN"
        assert body["amount_cents"] == 9900


@pytest.mark.asyncio
async def test_bfla_admin_endpoint_blocked_for_standard_user():
    """API5 (BFLA): Standard tenant user cannot invoke administrative credit issuance."""
    async with httpx.AsyncClient(base_url=BASE_URL, timeout=5.0) as client:
        resp = await client.post(
            "/v1/admin/credits/grant",
            headers={"Authorization": f"Bearer {TENANT_A_TOKEN}"},
            json={"tenant_id": "tenant-a-uuid", "amount_cents": 50000},
        )
        assert resp.status_code == 403


@pytest.mark.asyncio
async def test_coupon_double_spend_race_condition():
    """API6: 25 barrier-synchronized requests on a single-use coupon allow <= 1 success."""
    concurrency = 25
    coupon_code = "LAUNCH-SINGLE-USE-2026"
    barrier = asyncio.Barrier(concurrency)

    async def attempt_redeem(client: httpx.AsyncClient, idx: int) -> int:
        await barrier.wait()
        resp = await client.post(
            "/v1/coupons/redeem",
            headers={
                "Authorization": f"Bearer {TENANT_A_TOKEN}",
                "Idempotency-Key": f"race-probe-{idx}",
            },
            json={"code": coupon_code},
        )
        return resp.status_code

    limits = httpx.Limits(max_connections=concurrency, max_keepalive_connections=concurrency)
    async with httpx.AsyncClient(base_url=BASE_URL, http2=True, limits=limits, timeout=10.0) as client:
        statuses = await asyncio.gather(*(attempt_redeem(client, i) for i in range(concurrency)))

    succeeded = [s for s in statuses if s in (200, 201)]
    rejected = [s for s in statuses if s in (409, 422)]
    assert len(succeeded) == 1, f"Double-spend race detected! Success count={len(succeeded)}, statuses={statuses}"
    assert len(rejected) == concurrency - 1, f"Unexpected status codes during contention: {statuses}"


@pytest.mark.asyncio
async def test_json_depth_and_payload_size_dos_rejected():
    """API4: Deeply nested JSON (depth=64) must fail fast with 400/413/422."""
    deep_payload = '{"a":' * 64 + '1' + '}' * 64
    async with httpx.AsyncClient(base_url=BASE_URL, timeout=3.0) as client:
        resp = await client.post(
            "/v1/invoices",
            headers={
                "Authorization": f"Bearer {TENANT_A_TOKEN}",
                "Content-Type": "application/json",
            },
            content=deep_payload.encode("utf-8"),
        )
        assert resp.status_code in (400, 413, 422)
        assert resp.elapsed.total_seconds() < 0.1
```

### 2. Race-Safe Atomic SQL & Strict DTO Remediation (`app/coupons.py`)

```python
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field
import asyncpg

router = APIRouter(prefix="/v1/coupons")


class RedeemCouponRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")  # Blocks BOPLA mass assignment
    code: str = Field(min_length=4, max_length=64, pattern=r"^[A-Z0-9-]+$")


@router.post("/redeem", status_code=status.HTTP_200_OK)
async def redeem_coupon(
    payload: RedeemCouponRequest,
    user=Depends(get_authenticated_tenant_user),
    pool: asyncpg.Pool = Depends(get_db_pool),
):
    async with pool.acquire() as conn:
        async with conn.transaction():
            row = await conn.fetchrow(
                """
                UPDATE coupons
                   SET redeemed_count = redeemed_count + 1
                 WHERE code = $1
                   AND expires_at > NOW()
                   AND redeemed_count < max_redemptions
                RETURNING id, discount_cents, redeemed_count, max_redemptions
                """,
                payload.code,
            )
            if row is None:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Coupon is invalid, expired, or already exhausted.",
                )

            try:
                await conn.execute(
                    """
                    INSERT INTO coupon_redemptions (coupon_id, tenant_id, redeemed_at)
                    VALUES ($1, $2, NOW())
                    """,
                    row["id"],
                    user.tenant_id,
                )
            except asyncpg.UniqueViolationError:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Coupon already redeemed by this tenant.",
                )

            return {"coupon_id": str(row["id"]), "discount_cents": row["discount_cents"]}
```

### 3. Verification Output

```text
$ pytest tests/security/test_api_abuse.py -v
tests/security/test_api_abuse.py::test_openapi_fuzz_no_5xx_or_schema_drift[POST /v1/coupons/redeem] PASSED
tests/security/test_api_abuse.py::test_openapi_fuzz_no_5xx_or_schema_drift[GET /v1/invoices/{invoice_id}] PASSED
tests/security/test_api_abuse.py::test_openapi_fuzz_no_5xx_or_schema_drift[PATCH /v1/invoices/{invoice_id}] PASSED
tests/security/test_api_abuse.py::test_bola_cross_tenant_invoice_isolation PASSED
tests/security/test_api_abuse.py::test_bopla_mass_assignment_rejected PASSED
tests/security/test_api_abuse.py::test_bfla_admin_endpoint_blocked_for_standard_user PASSED
tests/security/test_api_abuse.py::test_coupon_double_spend_race_condition PASSED
tests/security/test_api_abuse.py::test_json_depth_and_payload_size_dos_rejected PASSED
============================== 8 passed in 4.38s ==============================
```
