---
name: ui-forms-validation-ux
category: 03-web-design-uiux
tags: [forms, validation, autocomplete, aria-describedby, submit-lock]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Designs low-friction, screen-reader-accessible web forms with reward-early/punish-late validation timing, programmatic labels, error summaries, and idempotent submit locks.
  Use when constructing multi-field HTML forms, checkout/onboarding inputs, blur-and-submit inline validation timing, programmatic label/autocomplete attributes, aria-describedby error summaries, failed-submission value retention, or idempotent in-flight submit button locks.
  Do not use when performing broad page-level WCAG landmark/contrast audits (use ui-accessibility-wcag), designing shimmer loading skeletons or zero-data empty states (use ui-async-states-skeletons), structuring multi-widget analytics dashboards (use ui-dashboard-info-arch), optimizing landing page copy funnels (use ui-landing-page-conversion), or running heuristic design critiques (use ui-visual-design-critique).
---

# UI Forms & Validation UX

Eliminate form abandonment and input anxiety by pairing native HTML form semantics, WHATWG `autocomplete` tokens, blur/submit validation timing, accessible error summaries, preserved input values, and double-submit protection.

## Pre-Flight Inspection Gate

Inspect the form's backend contract and client stack before writing input components:

1. **Inspect Validation Schema & Server Error Shape**: Locate Zod/Valibot/JSON Schema rules or API `400`/`422` field error payloads so client and server validation rules share exact length, format, and error-key mappings.
2. **Check Existing Form Libraries**: Inspect `package.json` for `react-hook-form`, `@tanstack/react-form`, Formik, or native progressive-enhancement `<form action>` handlers to prevent mixing competing uncontrolled/controlled input registries.
3. **Catalog Sensitive & Mobile-Keyboard Fields**: Identify emails, phones, postal codes, OTPs, currency amounts, and passwords to assign exact `type`, `inputMode`, `enterKeyHint`, and `autocomplete` attributes.
4. **Verify Idempotency & Partial Failure Paths**: Confirm how the submit endpoint behaves on network retry or `422` validation rejection so user-typed values never wipe on server errors.

## Deterministic Execution Protocol

Build or remediate every form using these six sequential rules:

1. **Enforce Native Programmatic Labels & Grouping**:
   - Pair every input with a visible `<label htmlFor="field-id">` positioned above the control (never relying on `placeholder` as a substitute for labels).
   - Wrap related radio groups, checkbox clusters, and address blocks inside `<fieldset>` with a concise `<legend>`.
   - Assign explicit WHATWG `autocomplete` tokens (`given-name`, `email`, `billing postal-code`, `one-time-code`, `new-password`) plus matching `inputMode` (`numeric`, `decimal`, `email`) for mobile keyboards.
2. **Implement "Punish Late, Reward Early" Validation Timing**:
   - Never display a red error while the user is still typing their first attempt (`touched === false`).
   - Validate an individual field on `blur` (once touched) and validate all fields on `submit`.
   - Once a field enters an invalid state, re-validate eagerly on `change` so the red border and error copy clear the instant the user fixes the mistake.
3. **Wire Programmatic Field Errors (`aria-invalid` + `aria-describedby`)**:
   - Link each input to both its hint text and its inline error message via space-separated `aria-describedby="hint-id error-id"`, setting `aria-invalid="true"` strictly when an active error exists.
   - Phrase errors as concrete recovery steps ("Enter a 5-digit US ZIP code, e.g. 94107") rather than blame ("Invalid input").
4. **Add Focus-Managed Error Summary on Failed Submit**:
   - When submit fails with `>= 1` errors (client or server `422`), render an alert summary (`role="alert"`, `tabIndex={-1}`) at the top of the form listing clickable anchor links (`<a href="#field-id">`) for every invalid field, and programmatically move focus either to the summary or the first invalid input.
5. **Preserve Every Character on Failure**:
   - Retain all user-entered field values across failed client validation, HTTP `422`/`500` responses, and offline timeouts (except clearing sensitive CVV/OTP only if PCI rules explicitly demand it).
6. **Guard Submissions with In-Flight Locks & Accessible Busy State**:
   - Disable duplicate submissions via a synchronous `isSubmitting` ref/state guard (preventing double Enter presses), keep the submit button focusable using `aria-disabled="true"` + `aria-busy="true"` instead of abruptly dropping focus with native `disabled` while announcing `"Submitting order..."`.

## Quantitative & Structural Guardrails

- **100% Explicit Labeling**: `0` inputs without an associated visible `<label htmlFor>` (or verified `aria-label` only on single-input search bars with a visible magnifier button).
- **Zero Keystroke-1 Scolding**: Inline error count equals `0` after typing `1..N` incomplete characters into an untouched field prior to `blur` or `submit`.
- **Single-Column Cognitive Budget**: Multi-field transactional forms use a 1-column layout (`max-width: 34rem`), placing fields side-by-side ONLY for tightly coupled atomic pairs (First/Last Name, Expiry/CVC, City/State/ZIP).
- **Actionable Error Pairing**: Every error displays icon + red semantic token + explanatory text (`>= 4.5:1` contrast)—never color alone (`1.4.1 Use of Color`).
- **Double-Submit Zero-Leak**: Rapidly clicking Submit or pressing `Enter` 5 times within `200 ms` dispatches strictly `1` network request until the active promise settles.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Using `placeholder="Email address"` as the sole label, causing users to lose context the moment they focus or type.
- **Strictly Forbidden**: Disabling the Submit button up front before the user attempts submission without explaining why, which traps keyboard and screen-reader users who cannot discover missing fields.
- **Strictly Forbidden**: Validating on `onChange` from the very first keystroke (shouting `"Invalid email"` when the user has only typed `"a"`).
- **Strictly Forbidden**: Resetting form state or clearing password/address fields when a server returns HTTP `422` or network timeout.
- **Strictly Forbidden**: Relying on browser default `required` tooltips alone without `noValidate` + custom accessible inline errors, which produce inconsistent, non-persistent, unstyled OS bubbles.

## Progressive References & Worked Example

- Validation timing state machine, WHATWG `autocomplete` token matrix & ARIA wiring guide: [references/accessible-form-validation-playbook.md](references/accessible-form-validation-playbook.md)
- Complete accessible billing form with blur/submit state machine, error summary & double-submit lock: [examples/checkout-billing-form-ux.md](examples/checkout-billing-form-ux.md)
