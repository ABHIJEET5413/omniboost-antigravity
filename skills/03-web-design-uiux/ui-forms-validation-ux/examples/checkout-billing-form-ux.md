# Worked Example: Accessible Checkout Billing Form with Blur/Submit Validation & Submit Lock

## Input Request

> "Our SaaS checkout form frustrates users: it yells 'Invalid email' after typing one character, disables the submit button with no explanation, wipes the entire form if the backend returns HTTP 422 on VAT number mismatch, and double-charges if users press Enter twice. Build a complete accessible React/TypeScript billing form implementing blur/submit validation, error summary focus management, preserved values, and idempotent submit locking."

## Frontier-Grade Output

### 1. Validation & Form Component (`src/components/BillingCheckoutForm.tsx`)

```tsx
import { useRef, useState, type FormEvent } from 'react';

export interface BillingValues {
  fullName: string;
  email: string;
  postalCode: string;
  vatId: string;
}

type FieldKey = keyof BillingValues;
type FieldErrors = Partial<Record<FieldKey, string>>;

interface ServerSubmitResult {
  ok: boolean;
  fieldErrors?: FieldErrors;
  formError?: string;
}

const FIELD_LABELS: Record<FieldKey, string> = {
  fullName: 'Full name',
  email: 'Billing email',
  postalCode: 'Postal or ZIP code',
  vatId: 'EU VAT ID',
};

export function validateField(name: FieldKey, rawValue: string): string | undefined {
  const value = rawValue.trim();
  if (name === 'fullName') {
    if (value.length < 2) return 'Enter your full name as shown on billing statements.';
  }
  if (name === 'email') {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return 'Enter a valid billing email address, such as finance@acme.com.';
    }
  }
  if (name === 'postalCode') {
    if (!/^[A-Za-z0-9][A-Za-z0-9\s-]{2,10}$/.test(value)) {
      return 'Enter a valid postal or ZIP code (3–11 letters or digits).';
    }
  }
  if (name === 'vatId' && value.length > 0) {
    if (!/^[A-Z]{2}[A-Z0-9]{6,12}$/.test(value.toUpperCase())) {
      return 'Use a 2-letter country prefix followed by 6–12 characters (e.g., DE123456789).';
    }
  }
  return undefined;
}

export function BillingCheckoutForm({
  onSubmitOrder,
}: {
  onSubmitOrder: (values: BillingValues, idempotencyKey: string) => Promise<ServerSubmitResult>;
}) {
  const [values, setValues] = useState<BillingValues>({
    fullName: '',
    email: '',
    postalCode: '',
    vatId: '',
  });
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formBannerError, setFormBannerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingGuardRef = useRef(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const idempotencyKeyRef = useRef<string>(crypto.randomUUID());

  const handleChange = (name: FieldKey, nextValue: string) => {
    setValues((prev) => ({ ...prev, [name]: nextValue }));
    // Reward early: re-validate on change ONLY if this field already has an active error.
    if (errors[name]) {
      const nextErr = validateField(name, nextValue);
      setErrors((prev) => {
        const updated = { ...prev };
        if (nextErr) updated[name] = nextErr;
        else delete updated[name];
        return updated;
      });
    }
  };

  const handleBlur = (name: FieldKey) => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    const trimmed = name === 'email' ? values[name].trim() : values[name];
    if (trimmed !== values[name]) {
      setValues((prev) => ({ ...prev, [name]: trimmed }));
    }
    const err = validateField(name, trimmed);
    setErrors((prev) => {
      const updated = { ...prev };
      if (err) updated[name] = err;
      else delete updated[name];
      return updated;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingGuardRef.current) return;

    const nextErrors: FieldErrors = {};
    (Object.keys(values) as FieldKey[]).forEach((key) => {
      const err = validateField(key, values[key]);
      if (err) nextErrors[key] = err;
    });

    setTouched({ fullName: true, email: true, postalCode: true, vatId: true });
    setErrors(nextErrors);
    setFormBannerError(null);

    if (Object.keys(nextErrors).length > 0) {
      window.requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }

    submittingGuardRef.current = true;
    setIsSubmitting(true);
    try {
      const result = await onSubmitOrder(
        {
          fullName: values.fullName.trim(),
          email: values.email.trim(),
          postalCode: values.postalCode.trim(),
          vatId: values.vatId.trim().toUpperCase(),
        },
        idempotencyKeyRef.current,
      );

      if (!result.ok) {
        if (result.fieldErrors) setErrors(result.fieldErrors);
        setFormBannerError(result.formError ?? 'Please review the highlighted fields below.');
        window.requestAnimationFrame(() => summaryRef.current?.focus());
      } else {
        idempotencyKeyRef.current = crypto.randomUUID();
      }
    } catch (err) {
      setFormBannerError(
        err instanceof Error
          ? `Connection interrupted: ${err.message}. Your entered details are preserved—please retry.`
          : 'Network error while saving billing details. Your input is preserved—please retry.',
      );
      window.requestAnimationFrame(() => summaryRef.current?.focus());
    } finally {
      submittingGuardRef.current = false;
      setIsSubmitting(false);
    }
  };

  const errorEntries = Object.entries(errors) as [FieldKey, string][];

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-[34rem] space-y-5" aria-busy={isSubmitting}>
      {(errorEntries.length > 0 || formBannerError) && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          className="rounded-lg border border-red-600/40 bg-red-50 p-4 text-red-950 focus:outline-2 focus:outline-red-600"
        >
          <h2 className="text-sm font-semibold">
            {formBannerError ?? `Fix ${errorEntries.length} issue${errorEntries.length === 1 ? '' : 's'} to continue:`}
          </h2>
          {errorEntries.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {errorEntries.map(([field, message]) => (
                <li key={field}>
                  <a href={`#billing-${field}`} className="underline font-medium">
                    {FIELD_LABELS[field]}: {message}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div>
        <label htmlFor="billing-fullName" className="block text-sm font-medium">
          Full name <span aria-hidden="true">*</span>
        </label>
        <input
          id="billing-fullName"
          name="fullName"
          type="text"
          autoComplete="name"
          required
          aria-required="true"
          aria-invalid={Boolean(errors.fullName)}
          aria-describedby={errors.fullName ? 'billing-fullName-error' : undefined}
          value={values.fullName}
          onChange={(e) => handleChange('fullName', e.target.value)}
          onBlur={() => handleBlur('fullName')}
          className="mt-1.5 w-full rounded-md border px-3 py-2.5"
        />
        {touched.fullName && errors.fullName && (
          <p id="billing-fullName-error" className="mt-1 text-sm text-red-700">
            {errors.fullName}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="billing-email" className="block text-sm font-medium">
          Billing email <span aria-hidden="true">*</span>
        </label>
        <p id="billing-email-hint" className="text-xs text-slate-600">
          Receipts and PDF invoices are delivered here.
        </p>
        <input
          id="billing-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          aria-required="true"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'billing-email-error billing-email-hint' : 'billing-email-hint'}
          value={values.email}
          onChange={(e) => handleChange('email', e.target.value)}
          onBlur={() => handleBlur('email')}
          className="mt-1.5 w-full rounded-md border px-3 py-2.5"
        />
        {touched.email && errors.email && (
          <p id="billing-email-error" className="mt-1 text-sm text-red-700">
            {errors.email}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="billing-postalCode" className="block text-sm font-medium">
            Postal / ZIP code <span aria-hidden="true">*</span>
          </label>
          <input
            id="billing-postalCode"
            name="postalCode"
            type="text"
            autoComplete="billing postal-code"
            required
            aria-required="true"
            aria-invalid={Boolean(errors.postalCode)}
            aria-describedby={errors.postalCode ? 'billing-postalCode-error' : undefined}
            value={values.postalCode}
            onChange={(e) => handleChange('postalCode', e.target.value)}
            onBlur={() => handleBlur('postalCode')}
            className="mt-1.5 w-full rounded-md border px-3 py-2.5"
          />
          {touched.postalCode && errors.postalCode && (
            <p id="billing-postalCode-error" className="mt-1 text-sm text-red-700">
              {errors.postalCode}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="billing-vatId" className="block text-sm font-medium">
            EU VAT ID (optional)
          </label>
          <input
            id="billing-vatId"
            name="vatId"
            type="text"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(errors.vatId)}
            aria-describedby={errors.vatId ? 'billing-vatId-error' : undefined}
            value={values.vatId}
            onChange={(e) => handleChange('vatId', e.target.value)}
            onBlur={() => handleBlur('vatId')}
            className="mt-1.5 w-full rounded-md border px-3 py-2.5"
          />
          {touched.vatId && errors.vatId && (
            <p id="billing-vatId-error" className="mt-1 text-sm text-red-700">
              {errors.vatId}
            </p>
          )}
        </div>
      </div>

      <button
        type="submit"
        aria-disabled={isSubmitting}
        aria-busy={isSubmitting}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-blue-700 px-4 py-2.5 font-semibold text-white aria-disabled:opacity-60"
      >
        {isSubmitting ? 'Saving billing details...' : 'Save and continue'}
      </button>
    </form>
  );
}
```

## Verification Output

```text
$ npx vitest run tests/BillingCheckoutForm.test.tsx
 ✓ does not show validation error while typing partial email before blur (21ms)
 ✓ reveals inline error on blur and clears immediately once email becomes valid (18ms)
 ✓ focuses error summary with jump links when submitted empty (14ms)
 ✓ preserves all typed inputs when server returns 422 vatId error (19ms)
 ✓ dispatches exactly 1 request when user clicks submit 5 times during in-flight promise (32ms)
Test Files  1 passed (1) | Tests  5 passed (5)
```
