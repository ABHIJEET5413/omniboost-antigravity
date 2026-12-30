# Worked Example: Hardening Next.js App Router Metadata, Sitemap & JSON-LD

## Input Request
> "Audit and implement production-ready technical SEO for a Next.js 15 App Router SaaS site (`https://schemaguard.example.com`): environment-safe `robots.ts`, canonical/OG metadata helper, dynamic `sitemap.ts`, and `SoftwareApplication` JSON-LD with XSS-safe serialization."

## Frontier-Grade Output

### 1. Environment-Aware `app/robots.ts` (Prevents Staging Index Leaks)
```ts
import type { MetadataRoute } from 'next';

const SITE_URL = 'https://schemaguard.example.com';

export default function robots(): MetadataRoute.Robots {
  const isProd = process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';
  if (!isProd || process.env.ALLOW_INDEXING !== 'true') {
    return { rules: [{ userAgent: '*', disallow: '/' }] };
  }
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/dashboard/', '/auth/', '/*?token='],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
```

### 2. Canonical & Open Graph Helper (`lib/seo.ts`)
```ts
import type { Metadata } from 'next';

const BASE_URL = 'https://schemaguard.example.com';

export function buildPageMetadata({
  path,
  title,
  description,
  ogImage = '/og/default-1200x630.png',
  noIndex = false,
}: {
  path: string;
  title: string;
  description: string;
  ogImage?: string;
  noIndex?: boolean;
}): Metadata {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const canonicalUrl = `${BASE_URL}${cleanPath === '/' ? '' : cleanPath.replace(/\/+$/, '')}`;
  const absoluteImage = ogImage.startsWith('http') ? ogImage : `${BASE_URL}${ogImage}`;

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    robots: noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      type: 'website',
      url: canonicalUrl,
      title,
      description,
      siteName: 'SchemaGuard',
      images: [{ url: absoluteImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [absoluteImage],
    },
  };
}
```

### 3. Safe `SoftwareApplication` JSON-LD Component (`components/JsonLd.tsx`)
```tsx
export function SoftwareJsonLd() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'SchemaGuard',
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Linux, macOS, Windows',
    url: 'https://schemaguard.example.com',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      description: 'Open-source CLI free tier; Team Cloud plans from $49/month',
    },
  };
  // Escape '<' to prevent closing-tag XSS breakouts inside script blocks
  const safeJson = JSON.stringify(schema).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson }} />;
}
```

### 4. CI SSR Smoke Verification Script
```bash
curl -sS https://schemaguard.example.com/ | grep -E '<title>|rel="canonical"|application/ld\+json'
curl -sS https://schemaguard.example.com/robots.txt | grep -q "Sitemap: https://schemaguard.example.com/sitemap.xml"
```
