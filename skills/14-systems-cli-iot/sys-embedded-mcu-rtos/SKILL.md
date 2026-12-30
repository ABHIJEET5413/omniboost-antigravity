---
name: sys-embedded-mcu-rtos
category: 14-systems-cli-iot
tags: [embedded, rtos, firmware, isr-safety, microcontroller]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces deterministic microcontroller and RTOS firmware engineering (ESP32,
  STM32, RP2040, FreeRTOS, Zephyr): static memory allocation, minimal ISR
  handlers, volatile/atomic MMIO rules, watchdog timers, and bounded bus I/O.
  Use when writing embedded C/C++/Rust firmware, FreeRTOS/Zephyr tasks, ISR
  callbacks, or I2C/SPI/UART/MQTT sensor loops on resource-constrained MCUs.
  Do not use when writing desktop C++ applications (use sys-cpp-memory-modernization),
  server-side binary frame parsers (use sys-binary-protocol-parsing), or Linux
  shell scripts (use ops-linux-shell-safety).
---

# Systems — Embedded MCU & RTOS Firmware Engineering

Write field-resilient firmware that runs unattended for years on kilobytes of SRAM without heap fragmentation, ISR deadlocks, hung I2C buses, or silent brownout corruption.

## Pre-Flight Inspection Gate

Before authoring MCU or RTOS firmware:

1. **Inspect Target MCU & Memory Map**: Read linker script (`.ld`), `platformio.ini`, `sdkconfig`, or Zephyr `prj.conf` to confirm exact Flash/SRAM budgets, CPU clock, hardware FPU availability, and stack sizes per RTOS task.
2. **Audit Hardware Buses & Interrupt Priorities**: Map GPIO pins, DMA channels, I2C/SPI/UART bus speeds, interrupt priority ceilings (e.g., `configMAX_SYSCALL_INTERRUPT_PRIORITY` in FreeRTOS), and brownout/watchdog registers.
3. **Check Timing & Safety Constraints**: Determine hard real-time ISR latency ceiling (typically `< 10–50 us`), sensor poll interval, and safe fail-state outputs (relays off, PWM 0%) on fault or reset.

## Deterministic Execution Protocol

Follow [references/embedded-isr-rtos-bus-playbook.md](references/embedded-isr-rtos-bus-playbook.md):

1. **Eliminate Dynamic Heap Allocation After Boot (`0` `malloc` in Loops)**:
   - Use static fixed-size ring buffers, `xTaskCreateStatic` / `xQueueCreateStatic`, and fixed-width integers (`uint8_t`, `int32_t`, `size_t` from `<stdint.h>`). Never call `malloc`/`new`/`String` concatenation inside control loops or ISRs.
2. **Keep ISRs Ultra-Short & Deferred to RTOS Tasks**:
   - Inside Interrupt Service Routines: read hardware register or push byte into lock-free ring buffer / call `xQueueSendFromISR` or `vTaskNotifyGiveFromISR` + `portYIELD_FROM_ISR`, then return immediately.
   - Never call blocking APIs, `printf`, mutex locks, I2C/SPI transactions, or heap functions inside an ISR.
3. **Use `volatile` Correctly (MMIO & ISR Flags — Not a Thread Mutex!)**:
   - Mark memory-mapped peripheral registers and single-word ISR flags `volatile` (or `_Atomic` / `std::atomic` for cross-core ESP32/RP2040 safety) and protect multi-byte shared structs with critical sections or lock-free SPSC queues.
4. **Harden Hardware Bus Transactions & Watchdogs**:
   - Specify explicit finite timeouts on every I2C/SPI/UART transfer (`pdMS_TO_TICKS(50)`, never `portMAX_DELAY` on external sensors!), verify CRC/checksums on sensor packets, and implement I2C bus-recovery clock toggling if SDA sticks low.
   - Feed the Hardware Watchdog Timer (WDT) only from a supervisor task that confirms every critical worker checked in within deadline—never blindly kick the WDT inside a timer ISR!
5. **Verify Stack High-Water Marks & Host Unit Tests**:
   - Keep pure state-machine/sensor-scaling/CRC math in hardware-agnostic `.c`/`.h` modules runnable on the host (`gcc -Wall -Wextra -Werror`) and monitor `uxTaskGetStackHighWaterMark()` on target.

## Quantitative & Structural Guardrails

- **Zero Steady-State Heap Allocations**: `0` calls to `malloc`, `calloc`, `realloc`, `new`, or Arduino `String` inside main loops, RTOS tasks, or ISRs.
- **Zero Blocking Calls in ISRs**: Every ISR completes in `< 50 us` with `0` `printf`, `0` `vTaskDelay`, and `0` non-`FromISR` RTOS calls.
- **100% Bounded Bus Timeouts**: Every I2C/SPI/UART/MQTT call specifies an explicit finite timeout and error-recovery path (zero infinite `while (REG & BUSY);` hangs!).
- **Strict Fixed-Width Types**: Use `<stdint.h>` (`uint8_t`, `uint16_t`, `int32_t`) exclusively across hardware registers and wire structs; verify `sizeof()` with `_Static_assert`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Calling `malloc()`, `Serial.print()`, `printf()`, `vTaskDelay()`, or `xSemaphoreTake()` inside an Interrupt Service Routine.
- **Strictly Forbidden**: Waiting on hardware flags in bare infinite loops (`while (!flag);`) without a cycle/tick timeout and hardware watchdog recovery.
- **Strictly Forbidden**: Kicking the hardware watchdog timer inside a periodic timer interrupt (defeats WDT completely when main tasks deadlock!).
- **Strictly Forbidden**: Assuming `volatile` makes read-modify-write (`counter++`) atomic on multi-core MCUs like ESP32 or RP2040.

## Progressive References & Worked Example

- MCU memory, ISR rules, FreeRTOS & I2C/SPI/WDT playbook: [references/embedded-isr-rtos-bus-playbook.md](references/embedded-isr-rtos-bus-playbook.md)
- Zero-heap SPSC ISR ring buffer + supervised FreeRTOS sensor task: [examples/freertos-isr-ringbuf-watchdog.md](examples/freertos-isr-ringbuf-watchdog.md)
