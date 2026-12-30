# Accessible Form Semantics & Validation Timing Playbook

Reference rules for HTML5 input affordances, WHATWG autofill tokens, reward-early/punish-late validation transitions, and accessible error recovery.

## 1. Validation Timing State Machine

```mermaid
stateDiagram-v2
    [*] --> Pristine
    Pristine --> DirtyTyping : "onChange (no error shown)"
    DirtyTyping --> Valid : "onBlur / onSubmit (passes)"
    DirtyTyping --> Invalid : "onBlur / onSubmit (fails)"
    Pristine --> Invalid : "onSubmit (required empty)"
    Invalid --> Invalid : "onChange (still fails)"
    Invalid --> Valid : "onChange (passes - clears immediately)"
    Valid --> Valid : "onChange / onBlur (passes)"
    Valid --> Invalid : "onBlur / onSubmit (fails)"
```

### Why This Timing Eliminates Abandonment
- **Never punish while typing untouched values**: Showing `"Must be at least 12 characters"` on character 1 triggers defensive error fatigue.
- **Reward immediately during recovery**: Once a field is flagged invalid, validating on every `onChange` clears the error border the exact millisecond the requirement is satisfied.
- **Allow Submit clicks on incomplete forms**: Keep the Submit button clickable (never permanently `disabled` before submit) so clicking Submit triggers the error summary and moves focus straight to the first missing requirement.

## 2. Input Affordance & WHATWG `autocomplete` Reference Matrix

| Field | `type` | `inputMode` | `autocomplete` | Extra UX Rules |
| --- | --- | --- | --- | --- |
| Full Name | `text` | `text` | `name` | Allow hyphens, apostrophes, diacritics, and single-word names |
| Work Email | `email` | `email` | `email` | Trim leading/trailing whitespace on blur; disable `autoCapitalize="none"` |
| Phone Number | `tel` | `tel` | `tel` | Accept spaces, parentheses, `+` prefix; normalize server-side |
| Street Address | `text` | `text` | `street-address` | Never split house number and street into separate inputs |
| Postal / ZIP Code | `text` | `text` | `postal-code` | Never use `type="number"` (strips leading zeros in NJ/MA/UK/CA) |
| One-Time Passcode | `text` | `numeric` | `one-time-code` | Single `<input maxLength={6}>` beats 6 fragmented boxes for paste + iOS SMS autofill |
| New Password | `password` | `text` | `new-password` | Always provide an accessible `"Show password"` toggle button (`aria-pressed`) |
| Monetary Amount | `text` | `decimal` | `off` | Avoid `type="number"` scroll-wheel mutation bugs; validate regex `/^\d+(\.\d{1,2})?$/` |

## 3. ARIA Error & Hint Wiring Blueprint

Every input field requiring helper guidance and validation must connect up to three deterministic IDs:

```html
<div class="field">
  <label for="org-slug">Workspace URL slug <span aria-hidden="true">*</span></label>
  <p id="org-slug-hint" class="field-hint">Lowercase letters, numbers, and hyphens (3–32 chars).</p>
  <input
    id="org-slug"
    name="orgSlug"
    type="text"
    required
    aria-required="true"
    aria-invalid="true"
    aria-describedby="org-slug-error org-slug-hint"
    autocomplete="off"
    spellcheck="false"
  />
  <p id="org-slug-error" class="field-error" role="status">
    Workspace slug must contain at least 3 lowercase characters.
  </p>
</div>
```

### Key Screen-Reader Rules
1. Place `org-slug-error` **first** in `aria-describedby` so NVDA/JAWS/VoiceOver announces the actionable error before re-reading the static hint.
2. Mark optional fields explicitly (`"Company VAT ID (optional)"`) when most fields are required, OR mark required fields with both visual `*` (`aria-hidden="true"`) and `aria-required="true"`.
3. Never use `placeholder` for formatting constraints (`"MM/YY"` or `"Min 12 chars"`) because placeholders disappear upon typing and typically fail `4.5:1` contrast.

## 4. Server Error & In-Flight Submit Lock Protocol

| Scenario | Required UX Behavior |
| --- | --- |
| Client validation fails (`N >= 1` errors) | Prevent network call, render error summary at form top with jump links (`#field-id`), call `summaryRef.current.focus()`, preserve all inputs. |
| Submit in flight (`POST /api/...`) | Flip synchronous `submittingRef.current = true` immediately, set `aria-disabled="true"` + `aria-busy="true"` on submit button, display inline spinner + `"Saving..."`, ignore duplicate clicks/Enter keystrokes. |
| Server returns `422 Unprocessable Entity` | Map server `fieldErrors` directly onto corresponding inputs (`aria-invalid="true"`), focus the error summary, preserve 100% of entered values. |
| Server returns `429` / `503` / network offline | Show recoverable top-level banner (`role="alert"`) with retry action, unlock submit button, preserve every typed character. |
| Unsaved multi-step form navigation | Persist non-sensitive draft fields to `sessionStorage` keyed by form ID and clear draft strictly upon confirmed `2xx` completion. |
