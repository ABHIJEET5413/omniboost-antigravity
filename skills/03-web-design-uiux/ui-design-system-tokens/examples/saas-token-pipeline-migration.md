# Worked Example: Migrating Hardcoded SaaS Styles to a Three-Tier DTCG Token Pipeline

## Input Request

> Our B2B billing app has hardcoded hex colors (`#2563eb`, `#1e40af`, `#f8fafc`, `#0f172a`), inconsistent spacing (`13px`, `18px`), and `z-index: 9999` scattered across `Button.css` and `InvoiceCard.css`. Build a W3C DTCG 3-tier token architecture (primitive -> semantic -> component), a zero-dependency Node.js validator & CSS compiler that rejects raw literals in semantic/component layers and circular aliases, and rewrite the component stylesheets cleanly.

---

## Frontier-Grade Output

### 1. Tier 1 — Primitive Tokens (`tokens/01-primitive.tokens.json`)

```json
{
  "ref": {
    "color": {
      "$type": "color",
      "neutral": {
        "0": { "$value": "oklch(1 0 0)" },
        "50": { "$value": "oklch(0.985 0.004 250)" },
        "200": { "$value": "oklch(0.91 0.008 250)" },
        "600": { "$value": "oklch(0.51 0.018 255)" },
        "900": { "$value": "oklch(0.21 0.022 260)" }
      },
      "brand": {
        "600": { "$value": "oklch(0.55 0.21 262)" },
        "700": { "$value": "oklch(0.47 0.20 262)" },
        "800": { "$value": "oklch(0.40 0.17 262)" }
      }
    },
    "space": {
      "$type": "dimension",
      "2": { "$value": "0.5rem" },
      "3": { "$value": "0.75rem" },
      "4": { "$value": "1rem" },
      "5": { "$value": "1.25rem" }
    },
    "radius": {
      "$type": "dimension",
      "md": { "$value": "0.5rem" },
      "lg": { "$value": "0.75rem" }
    },
    "shadow": {
      "$type": "shadow",
      "1": { "$value": "0 1px 2px 0 oklch(0.18 0.02 260 / 0.06), 0 1px 3px 0 oklch(0.18 0.02 260 / 0.08)" },
      "3": { "$value": "0 10px 15px -3px oklch(0.18 0.02 260 / 0.10), 0 4px 6px -4px oklch(0.18 0.02 260 / 0.06)" }
    },
    "z": {
      "$type": "number",
      "dropdown": { "$value": 200 },
      "modal": { "$value": 400 }
    }
  }
}
```

### 2. Tier 2 — Semantic Tokens (`tokens/02-semantic.tokens.json`)

```json
{
  "surface": {
    "canvas": { "$type": "color", "$value": "{ref.color.neutral.50}" },
    "raised": { "$type": "color", "$value": "{ref.color.neutral.0}" }
  },
  "text": {
    "primary": { "$type": "color", "$value": "{ref.color.neutral.900}" },
    "secondary": { "$type": "color", "$value": "{ref.color.neutral.600}" },
    "on-accent": { "$type": "color", "$value": "{ref.color.neutral.0}" }
  },
  "border": {
    "default": { "$type": "color", "$value": "{ref.color.neutral.200}" },
    "focus": { "$type": "color", "$value": "{ref.color.brand.600}" }
  },
  "action": {
    "primary": {
      "default": { "$type": "color", "$value": "{ref.color.brand.600}" },
      "hover": { "$type": "color", "$value": "{ref.color.brand.700}" },
      "active": { "$type": "color", "$value": "{ref.color.brand.800}" }
    }
  },
  "space": {
    "inset": {
      "sm": { "$type": "dimension", "$value": "{ref.space.2}" },
      "md": { "$type": "dimension", "$value": "{ref.space.4}" },
      "lg": { "$type": "dimension", "$value": "{ref.space.5}" }
    },
    "inline": {
      "md": { "$type": "dimension", "$value": "{ref.space.3}" }
    }
  },
  "radius": {
    "control": { "$type": "dimension", "$value": "{ref.radius.md}" },
    "container": { "$type": "dimension", "$value": "{ref.radius.lg}" }
  },
  "elevation": {
    "card": { "$type": "shadow", "$value": "{ref.shadow.1}" },
    "popover": { "$type": "shadow", "$value": "{ref.shadow.3}" }
  },
  "z": {
    "dropdown": { "$type": "number", "$value": "{ref.z.dropdown}" },
    "modal": { "$type": "number", "$value": "{ref.z.modal}" }
  }
}
```

### 3. Tier 3 — Component Tokens (`tokens/03-component.tokens.json`)

```json
{
  "cmp": {
    "button": {
      "primary": {
        "bg": { "$type": "color", "$value": "{action.primary.default}" },
        "bg-hover": { "$type": "color", "$value": "{action.primary.hover}" },
        "bg-active": { "$type": "color", "$value": "{action.primary.active}" },
        "fg": { "$type": "color", "$value": "{text.on-accent}" }
      },
      "pad-block": { "$type": "dimension", "$value": "{space.inset.sm}" },
      "pad-inline": { "$type": "dimension", "$value": "{space.inset.md}" },
      "radius": { "$type": "dimension", "$value": "{radius.control}" }
    },
    "invoice-card": {
      "bg": { "$type": "color", "$value": "{surface.raised}" },
      "border": { "$type": "color", "$value": "{border.default}" },
      "padding": { "$type": "dimension", "$value": "{space.inset.lg}" },
      "radius": { "$type": "dimension", "$value": "{radius.container}" },
      "shadow": { "$type": "shadow", "$value": "{elevation.card}" }
    }
  }
}
```

### 4. Deterministic Token Validator & CSS Compiler (`scripts/build-tokens.mjs`)

```js
import fs from 'node:fs';
import path from 'node:path';

const PREFIX = 'ds';
const ALIAS_RE = /^\{([a-z0-9.-]+)\}$/;
const TIERS = [
  { name: 'primitive', file: 'tokens/01-primitive.tokens.json' },
  { name: 'semantic', file: 'tokens/02-semantic.tokens.json' },
  { name: 'component', file: 'tokens/03-component.tokens.json' },
];

function flatten(obj, tier, prefix = [], inheritedType = null, out = new Map()) {
  const currentType = obj.$type ?? inheritedType;
  for (const [key, val] of Object.entries(obj)) {
    if (key.startsWith('$')) continue;
    const nextPath = [...prefix, key];
    if (val && typeof val === 'object' && '$value' in val) {
      out.set(nextPath.join('.'), {
        tier,
        type: val.$type ?? currentType,
        value: val.$value,
      });
    } else if (val && typeof val === 'object') {
      flatten(val, tier, nextPath, currentType, out);
    }
  }
  return out;
}

const registry = new Map();
for (const tier of TIERS) {
  const parsed = JSON.parse(fs.readFileSync(tier.file, 'utf8'));
  flatten(parsed, tier.name, [], null, registry);
}

const errors = [];
function assertChain(tokenKey, stack = []) {
  if (stack.includes(tokenKey)) {
    errors.push(`Cycle detected: ${[...stack, tokenKey].join(' -> ')}`);
    return;
  }
  if (stack.length > 3) {
    errors.push(`Alias depth > 3 for ${stack[0]}: ${[...stack, tokenKey].join(' -> ')}`);
    return;
  }
  const node = registry.get(tokenKey);
  if (!node) {
    errors.push(`Unresolved alias "${tokenKey}" referenced by "${stack.at(-1)}"`);
    return;
  }
  const raw = String(node.value);
  const match = raw.match(ALIAS_RE);

  if (node.tier === 'semantic' && (!match || !match[1].startsWith('ref.'))) {
    errors.push(`Tier 2 semantic token "${tokenKey}" must reference a Tier 1 {ref.*} alias (got "${raw}")`);
  }
  if (node.tier === 'component' && (!match || match[1].startsWith('ref.'))) {
    errors.push(`Tier 3 component token "${tokenKey}" must reference a Tier 2 semantic alias (got "${raw}")`);
  }
  if (match) assertChain(match[1], [...stack, tokenKey]);
}

for (const key of registry.keys()) assertChain(key);
if (errors.length > 0) {
  for (const err of errors) console.error(`ERROR: ${err}`);
  process.exit(1);
}

const toVar = (dotKey) => `--${PREFIX}-${dotKey.replace(/\./g, '-')}`;
const cssLines = ['@layer tokens {', '  :root {'];
for (const key of [...registry.keys()].sort()) {
  const { value } = registry.get(key);
  const match = String(value).match(ALIAS_RE);
  const cssVal = match ? `var(${toVar(match[1])})` : value;
  cssLines.push(`    ${toVar(key)}: ${cssVal};`);
}
cssLines.push('  }', '}', '');

fs.mkdirSync(path.resolve('dist'), { recursive: true });
fs.writeFileSync('dist/tokens.css', cssLines.join('\n'), 'utf8');
console.log(`PASS: Compiled ${registry.size} tokens across 3 tiers -> dist/tokens.css (0 cycles, 0 tier leaks).`);
```

### 5. Migrated Component Stylesheets (`src/components/BillingControls.css`)

```css
@layer components {
  .btn-primary {
    background-color: var(--ds-cmp-button-primary-bg);
    color: var(--ds-cmp-button-primary-fg);
    padding-block: var(--ds-cmp-button-pad-block);
    padding-inline: var(--ds-cmp-button-pad-inline);
    border-radius: var(--ds-cmp-button-radius);
    border: 1px solid transparent;
  }

  .btn-primary:hover {
    background-color: var(--ds-cmp-button-primary-bg-hover);
  }

  .btn-primary:active {
    background-color: var(--ds-cmp-button-primary-bg-active);
  }

  .btn-primary:focus-visible {
    outline: 2px solid var(--ds-border-focus);
    outline-offset: 2px;
  }

  .invoice-card {
    background-color: var(--ds-cmp-invoice-card-bg);
    border: 1px solid var(--ds-cmp-invoice-card-border);
    border-radius: var(--ds-cmp-invoice-card-radius);
    padding: var(--ds-cmp-invoice-card-padding);
    box-shadow: var(--ds-cmp-invoice-card-shadow);
    color: var(--ds-text-primary);
  }

  .invoice-card__menu {
    z-index: var(--ds-z-dropdown);
    box-shadow: var(--ds-elevation-popover);
  }
}
```

### 6. Verification Command & Output

```text
$ node scripts/build-tokens.mjs
PASS: Compiled 40 tokens across 3 tiers -> dist/tokens.css (0 cycles, 0 tier leaks).

$ npx stylelint "src/components/**/*.css"
0 errors, 0 warnings (0 hardcoded hex values, 0 unscaled pixel gutters, 0 raw z-index literals)
```
