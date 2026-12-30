# Embedded MCU, ISR Safety, FreeRTOS & Bus Recovery Playbook

## 1. ISR vs. RTOS Task Responsibility Boundary

| Action | Allowed in ISR? | Approved Mechanism |
| --- | :---: | --- |
| Read peripheral DR/SR register | **YES** | Volatile MMIO read + clear interrupt flag immediately |
| Enqueue received byte / wake worker | **YES** | Lock-free SPSC ring buffer or `xQueueSendFromISR` / `vTaskNotifyGiveFromISR` |
| `printf` / `ESP_LOGI` / `Serial.println` | **NO** | Push compact log struct to ring buffer; format inside low-priority logger task |
| `malloc` / `free` / Arduino `String` | **NO** | Pre-allocated static arrays / fixed pools |
| `xSemaphoreTake` / `vTaskDelay` | **NO** | Blocking inside ISR halts scheduler or triggers hard fault |
| I2C / SPI / Flash erase / MQTT publish | **NO** | Defer to dedicated bus-owner RTOS task |

## 2. Static SRAM & Stack Discipline

1. **Calculate Static RAM Budget Upfront**: Account for `.data` + `.bss` + DMA buffers + sum of all task stacks + ISR stack (`MSP`). Keep `>= 20%` SRAM headroom.
2. **Avoid Large Stack Arrays**: Never declare `uint8_t buf[2048];` as a local variable inside a task with a `2048`-byte stack—make buffers `static` or module-scoped.
3. **Stack Overflow Detection**: Enable `configCHECK_FOR_STACK_OVERFLOW = 2` (canary pattern) and log `uxTaskGetStackHighWaterMark(NULL)` during soak testing.
4. **Unsigned Tick Rollover Safety**: Always compare timestamps via unsigned subtraction `(uint32_t)(now_ms - start_ms) >= timeout_ms` (works identically across 49.7-day 32-bit rollover; `now_ms >= start_ms + timeout_ms` breaks on wrap!).

## 3. Hardware Bus & Power-Fail Hardening

- **I2C Stuck-SDA Recovery**: If an MCU resets mid-I2C read, the slave may hold SDA low forever. Before initializing the I2C peripheral (and on bus timeout), bit-bang up to `9` SCL clock pulses while SDA is low, followed by a STOP condition, then re-init the I2C peripheral.
- **Sensor Plausibility & CRC**: Validate CRC-8/CRC-16 on sensor frames (e.g., SHT3x, Sensirion, Modbus RTU) AND reject out-of-range physical readings before feeding PID/relay control loops.
- **Hardware Watchdog Supervisor Pattern**:
  - Assign each critical task a bit (`BIT_SENSOR`, `BIT_CONTROL`, `BIT_COMMS`).
  - Each task sets its health bit upon completing a real work cycle.
  - Supervisor task checks `(flags & ALL_CRITICAL_BITS) == ALL_CRITICAL_BITS` before calling `wdt_feed()` and clearing bits; if any task deadlocks, WDT resets the MCU into safe fail-state outputs.
- **Brownout Detector (BOD) & Flash Wear**: Enable hardware BOD so low-voltage sags reset cleanly instead of corrupting Flash/EEPROM; wear-level or rate-limit NVS/EEPROM writes (typical NOR Flash endures `10k–100k` erase cycles).

## 5. Bare-Metal & RTOS Bring-Up Diagnostics Matrix
| Fault Class | Hardware / RTOS Signature | Deterministic Engineering Fix |
| --- | --- | --- |
| Stack overflow | HardFault / FreeRTOS `vApplicationStackOverflowHook` | Check `uxTaskGetStackHighWaterMark()`; keep `>= 25%` headroom and move large buffers to `static` |
| Priority inversion | High-priority sensor task blocked by low-priority logger | Replace binary semaphore with priority-inheritance mutex (`xSemaphoreCreateMutex`) |
| I2C bus lockup | SDA stuck LOW after mid-transfer MCU reset | Clock 9 SCL recovery pulses on boot before initializing hardware I2C peripheral |
| ISR latency spike | Calling `printf`, `malloc`, or blocking mutex inside ISR | Set atomic flag or call `xQueueSendFromISR()`, deferring formatting to worker task |
| Compiler optimizing MMIO | Polling loop spins forever at `-O2` | Declare memory-mapped hardware registers `volatile uint32_t *` with explicit memory barriers |
| Brown-out flash corruption | Partial write during battery sag | Enable hardware BOR threshold, use dual-bank CRC-verified flash sectors with atomic flip |
| Watchdog false reset | Long flash erase or blocking SPI read exceeds WDT period | Break long operations into bounded state-machine slices; feed WDT only from healthy supervisor task |
| DMA cache incoherency | Stale bytes read on Cortex-M7 after DMA receive | Align DMA buffers to 32-byte cache lines and invalidate/clean D-cache around transfers |
| Unbounded heap fragmentation | `malloc` returns `NULL` after 72 hours uptime | Eliminate post-init `malloc`/`free`; preallocate static ring buffers and fixed memory pools |
