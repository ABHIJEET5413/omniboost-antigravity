# Worked Example: Zero-Heap SPSC ISR Ring Buffer & Supervised Watchdog Loop (`sys-embedded-mcu-rtos`)

## Input Request

> "Write a host-testable embedded C11 module implementing a power-of-two static lock-free SPSC UART ISR ring buffer (zero `malloc`, `<stdatomic.h>` acquire/release ordering), rollover-safe `uint32_t` timeout helper, and a multi-task watchdog health supervisor."

---

## Frontier-Grade Output (`firmware/src/isr_ringbuf_wdt.h`)

```c
#ifndef FIRMWARE_ISR_RINGBUF_WDT_H
#define FIRMWARE_ISR_RINGBUF_WDT_H

#include <stdatomic.h>
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#define UART_RX_RING_CAP 256U /* Must be power of two */
_Static_assert((UART_RX_RING_CAP & (UART_RX_RING_CAP - 1U)) == 0U, "Ring capacity must be power of 2");

typedef struct {
    uint8_t storage[UART_RX_RING_CAP];
    _Atomic uint32_t head; /* Written solely by ISR producer */
    _Atomic uint32_t tail; /* Written solely by task consumer */
    _Atomic uint32_t overflow_count;
} UartRxRing;

static inline void uart_ring_init(UartRxRing* r) {
    atomic_init(&r->head, 0U);
    atomic_init(&r->tail, 0U);
    atomic_init(&r->overflow_count, 0U);
}

/* Safe to invoke inside UART RX ISR: O(1), zero heap, zero locks, release fence on head. */
static inline bool uart_ring_push_from_isr(UartRxRing* r, uint8_t byte) {
    const uint32_t head = atomic_load_explicit(&r->head, memory_order_relaxed);
    const uint32_t tail = atomic_load_explicit(&r->tail, memory_order_acquire);
    if ((uint32_t)(head - tail) >= UART_RX_RING_CAP) {
        atomic_fetch_add_explicit(&r->overflow_count, 1U, memory_order_relaxed);
        return false;
    }
    r->storage[head & (UART_RX_RING_CAP - 1U)] = byte;
    atomic_store_explicit(&r->head, head + 1U, memory_order_release);
    return true;
}

/* Invoked strictly by single consumer RTOS task. */
static inline bool uart_ring_pop(UartRxRing* r, uint8_t* out_byte) {
    const uint32_t tail = atomic_load_explicit(&r->tail, memory_order_relaxed);
    const uint32_t head = atomic_load_explicit(&r->head, memory_order_acquire);
    if (head == tail) {
        return false;
    }
    *out_byte = r->storage[tail & (UART_RX_RING_CAP - 1U)];
    atomic_store_explicit(&r->tail, tail + 1U, memory_order_release);
    return true;
}

/* Rollover-safe elapsed check across 32-bit millisecond wraparound (49.7 days). */
static inline bool elapsed_ms_reached(uint32_t now_ms, uint32_t start_ms, uint32_t timeout_ms) {
    return (uint32_t)(now_ms - start_ms) >= timeout_ms;
}

/* Multi-task watchdog supervisor: feeds hardware WDT only when every critical task checks in. */
typedef struct {
    uint32_t required_mask;
    _Atomic uint32_t checkin_mask;
    uint32_t last_feed_ms;
    uint32_t window_ms;
} WdtSupervisor;

static inline void wdt_supervisor_init(WdtSupervisor* sup, uint32_t required_mask, uint32_t window_ms, uint32_t now_ms) {
    sup->required_mask = required_mask;
    atomic_init(&sup->checkin_mask, 0U);
    sup->last_feed_ms = now_ms;
    sup->window_ms = window_ms;
}

static inline void wdt_task_checkin(WdtSupervisor* sup, uint32_t task_bit) {
    atomic_fetch_or_explicit(&sup->checkin_mask, task_bit, memory_order_release);
}

/* Returns true if hardware WDT should be fed; false if any task missed deadline. */
static inline bool wdt_supervisor_poll(WdtSupervisor* sup, uint32_t now_ms) {
    const uint32_t seen = atomic_load_explicit(&sup->checkin_mask, memory_order_acquire);
    if ((seen & sup->required_mask) == sup->required_mask) {
        atomic_store_explicit(&sup->checkin_mask, 0U, memory_order_release);
        sup->last_feed_ms = now_ms;
        return true;
    }
    return !elapsed_ms_reached(now_ms, sup->last_feed_ms, sup->window_ms);
}

#endif
```

### Verification Results (Host GCC + `-fsanitize=address,undefined`)
- `gcc -std=c11 -Wall -Wextra -Werror -fsanitize=address,undefined tests/test_ringbuf_wdt.c -o test_ring && ./test_ring` -> `Exit 0`.
- Verified `256`-byte full saturation increments `overflow_count` without memory corruption; `now_ms = 5, start_ms = 0xFFFFFFFB, timeout_ms = 10` returns `true` cleanly across `uint32_t` wrap; stalled `BIT_SENSOR` stops hardware WDT feed cleanly after `window_ms`.
