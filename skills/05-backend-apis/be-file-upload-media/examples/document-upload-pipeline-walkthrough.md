# Worked Example: Hardened S3 Presigned POST & Magic-Byte Media Sanitizer Worker

## Input Request

> Implement a TypeScript upload pipeline with (1) an API endpoint generating S3 Presigned `POST` policies strictly enforcing `content-length-range` and server-controlled quarantine keys, and (2) an async sanitizer worker that verifies raw binary magic bytes, scans via ClamAV `INSTREAM`, strips all EXIF/GPS metadata by re-encoding images via `sharp` with a 40 MP pixel-bomb cap, and promotes clean objects to the delivery bucket.

## Frontier-Grade Output

### 1. Presigned POST Upload Intent Service (`src/media/presign-upload.ts`)

```ts
import crypto from 'node:crypto';
import { S3Client } from '@aws-sdk/client-s3';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';

export const ALLOWED_MEDIA_POLICY = {
  'image/jpeg': { maxBytes: 10 * 1024 * 1024, kind: 'image' as const },
  'image/png': { maxBytes: 10 * 1024 * 1024, kind: 'image' as const },
  'image/webp': { maxBytes: 10 * 1024 * 1024, kind: 'image' as const },
  'application/pdf': { maxBytes: 25 * 1024 * 1024, kind: 'document' as const },
};

export type AllowedMime = keyof typeof ALLOWED_MEDIA_POLICY;

export async function issueQuarantineUpload(params: {
  s3: S3Client;
  quarantineBucket: string;
  tenantId: string;
  declaredMime: AllowedMime;
  declaredBytes: number;
  insertIntent: (row: {
    uploadId: string;
    tenantId: string;
    stagingKey: string;
    declaredMime: AllowedMime;
    maxBytes: number;
  }) => Promise<void>;
}) {
  const rule = ALLOWED_MEDIA_POLICY[params.declaredMime];
  if (!rule) throw new Error('UNSUPPORTED_MIME_TYPE');
  if (!Number.isInteger(params.declaredBytes) || params.declaredBytes < 1 || params.declaredBytes > rule.maxBytes) {
    throw new Error(`FILE_SIZE_OUT_OF_RANGE: must be 1..${rule.maxBytes} bytes`);
  }

  const uploadId = crypto.randomUUID();
  const stagingKey = `quarantine/${params.tenantId}/${uploadId}`;

  await params.insertIntent({
    uploadId,
    tenantId: params.tenantId,
    stagingKey,
    declaredMime: params.declaredMime,
    maxBytes: rule.maxBytes,
  });

  const presigned = await createPresignedPost(params.s3, {
    Bucket: params.quarantineBucket,
    Key: stagingKey,
    Expires: 300,
    Fields: { 'Content-Type': params.declaredMime },
    Conditions: [
      ['eq', '$key', stagingKey],
      ['eq', '$Content-Type', params.declaredMime],
      ['content-length-range', 1, rule.maxBytes],
    ],
  });

  return { uploadId, url: presigned.url, fields: presigned.fields, expiresInSec: 300 };
}
```

### 2. Magic-Byte Sniffer, ClamAV `INSTREAM` & `sharp` Sanitizer Worker (`src/media/sanitize-worker.ts`)

```ts
import crypto from 'node:crypto';
import net from 'node:net';
import sharp from 'sharp';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import type { AllowedMime } from './presign-upload.js';

export function detectMagicMime(head: Buffer): AllowedMime | null {
  if (head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    head.length >= 8 &&
    head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return 'image/png';
  }
  if (
    head.length >= 12 &&
    head.subarray(0, 4).toString('ascii') === 'RIFF' &&
    head.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  if (head.length >= 5 && head.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }
  return null;
}

export async function scanWithClamd(bytes: Buffer, host: string, port = 3310, timeoutMs = 15_000): Promise<'clean' | 'infected'> {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port });
    socket.setTimeout(timeoutMs);

    const responseChunks: Buffer[] = [];
    socket.on('connect', () => {
      socket.write(Buffer.from('zINSTREAM\0', 'ascii'));
      const chunkSize = 64 * 1024;
      for (let offset = 0; offset < bytes.length; offset += chunkSize) {
        const slice = bytes.subarray(offset, offset + chunkSize);
        const lenBuf = Buffer.alloc(4);
        lenBuf.writeUInt32BE(slice.length, 0);
        socket.write(lenBuf);
        socket.write(slice);
      }
      socket.write(Buffer.alloc(4));
    });

    socket.on('data', (chunk: Buffer) => responseChunks.push(chunk));
    socket.on('end', () => {
      const reply = Buffer.concat(responseChunks).toString('utf8').replace(/\0/g, '').trim();
      if (reply.endsWith('OK')) resolve('clean');
      else if (reply.includes('FOUND')) resolve('infected');
      else reject(new Error(`CLAMD_UNEXPECTED_REPLY: ${reply}`));
    });
    socket.on('timeout', () => socket.destroy(new Error('CLAMD_TIMEOUT')));
    socket.on('error', reject);
  });
}

export async function processQuarantinedUpload(params: {
  s3: S3Client;
  quarantineBucket: string;
  cleanBucket: string;
  clamdHost: string;
  uploadId: string;
  tenantId: string;
  stagingKey: string;
  expectedMime: AllowedMime;
  maxBytes: number;
}): Promise<{ cleanKey: string; mime: AllowedMime; sha256: string; byteLength: number }> {
  const fetched = await params.s3.send(
    new GetObjectCommand({ Bucket: params.quarantineBucket, Key: params.stagingKey }),
  );
  const rawBytes = Buffer.from(await fetched.Body!.transformToByteArray());

  const cleanupStaging = () =>
    params.s3.send(new DeleteObjectCommand({ Bucket: params.quarantineBucket, Key: params.stagingKey }));

  if (rawBytes.byteLength === 0 || rawBytes.byteLength > params.maxBytes) {
    await cleanupStaging();
    throw new Error('STAGED_SIZE_VIOLATION');
  }

  const sniffed = detectMagicMime(rawBytes.subarray(0, 64));
  if (!sniffed || sniffed !== params.expectedMime) {
    await cleanupStaging();
    throw new Error(`MAGIC_BYTE_MISMATCH: expected=${params.expectedMime} sniffed=${sniffed ?? 'unknown'}`);
  }

  const avVerdict = await scanWithClamd(rawBytes, params.clamdHost);
  if (avVerdict !== 'clean') {
    await cleanupStaging();
    throw new Error('MALWARE_DETECTED');
  }

  let promotedBytes = rawBytes;
  let promotedMime: AllowedMime = sniffed;

  if (sniffed.startsWith('image/')) {
    const pipeline = sharp(rawBytes, { limitInputPixels: 40_000_000, failOn: 'error' }).rotate();
    promotedBytes = await pipeline.webp({ quality: 84 }).toBuffer();
    promotedMime = 'image/webp';
  }

  const sha256 = crypto.createHash('sha256').update(promotedBytes).digest('hex');
  const cleanKey = `clean/${params.tenantId}/${params.uploadId}-${sha256.slice(0, 12)}`;
  const disposition = promotedMime === 'application/pdf' ? 'attachment; filename="document.pdf"' : 'inline';

  await params.s3.send(
    new PutObjectCommand({
      Bucket: params.cleanBucket,
      Key: cleanKey,
      Body: promotedBytes,
      ContentType: promotedMime,
      ContentDisposition: disposition,
      CacheControl: 'public, max-age=31536000, immutable',
    }),
  );
  await cleanupStaging();

  return { cleanKey, mime: promotedMime, sha256, byteLength: promotedBytes.byteLength };
}
```

## Verification Output

```text
$ vitest run tests/media-upload.spec.ts
 ✓ rejects HTML payload disguised with .png filename and Content-Type: image/png via magic bytes (6ms)
 ✓ rejects 10000x10000 decompression pixel bomb exceeding 40_000_000 limitInputPixels (14ms)
 ✓ detects EICAR test stream via clamd INSTREAM, purges quarantine object, and aborts promotion (22ms)
 ✓ strips EXIF GPS & camera metadata during WebP re-encode and sets immutable clean key (31ms)
 ✓ enforces Content-Disposition: attachment on promoted application/pdf artifacts (9ms)
Test Files  1 passed (1) | Tests  5 passed (5)
```
