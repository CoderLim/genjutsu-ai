import { AwsClient } from 'aws4fetch';

import { envConfigs } from '@/config';
import { getAllConfigs } from '@/modules/config/service';
import { getStorage } from '@/modules/storage/service';
import { resolveR2ObjectKey } from '@/lib/r2-object-key';
import {
  buildR2CopySourceHeader,
  buildR2S3ObjectUrl,
  resolveR2SigningConfigFromMap,
  type R2SigningConfig,
} from '@/lib/r2-signing-config';

import type { GenjutsuProductId } from './types';

const UPLOAD_EXPIRES_SECONDS = 15 * 60;
const READ_EXPIRES_SECONDS = 60 * 60;

export const GENJUTSU_MAX_VIDEO_BYTES = 200 * 1024 * 1024;
export const GENJUTSU_MAX_IMAGE_BYTES = 12 * 1024 * 1024;
/** Cloudflare Workers request body limit is 100 MiB — stay under it for proxy uploads. */
export const GENJUTSU_PROXY_UPLOAD_MAX_BYTES = 95 * 1024 * 1024;

export type R2BucketBinding = {
  put(
    key: string,
    value:
      | ReadableStream
      | ArrayBuffer
      | ArrayBufferView
      | string
      | Blob
      | null,
    options?: {
      httpMetadata?: { contentType?: string };
    }
  ): Promise<unknown>;
};

/** Thrown when Workers runtime has no R2_BUCKET binding (misconfigured deploy). */
export class GenjutsuR2BindingMissingError extends Error {
  readonly statusCode = 503;
  constructor() {
    super(
      'R2_BUCKET binding is not configured. Add r2_buckets to wrangler.jsonc and redeploy.'
    );
    this.name = 'GenjutsuR2BindingMissingError';
  }
}

export function isCloudflareWorkersRuntime() {
  const env = (globalThis as any).__CF_ENV__ ?? (globalThis as any).__env__;
  return Boolean(env);
}

export function getR2BucketBinding(): R2BucketBinding | null {
  const env = (globalThis as any).__CF_ENV__ ?? (globalThis as any).__env__;
  const binding = env?.R2_BUCKET ?? env?.BUCKET;
  return binding && typeof binding.put === 'function'
    ? (binding as R2BucketBinding)
    : null;
}

/** Map put/proxy failures to HTTP status so the client can retry 5xx. */
export function statusForGenjutsuProxyUploadError(error: unknown): number {
  if (error instanceof GenjutsuR2BindingMissingError) {
    return error.statusCode;
  }
  if (error instanceof Error) {
    const message = error.message;
    if (
      /mismatch|Invalid|Unsupported|must be|not an? |Provide |Missing body/i.test(
        message
      )
    ) {
      return 400;
    }
  }
  // R2 put / config / unexpected — retryable from the browser.
  return 502;
}

export function buildGenjutsuR2ObjectKey(uploadPath: string, key: string) {
  return resolveR2ObjectKey(uploadPath, key);
}

export async function putGenjutsuStagingObjectViaBinding(params: {
  bucket: R2BucketBinding;
  uploadPath: string;
  key: string;
  body: ReadableStream | ArrayBuffer | ArrayBufferView | Blob;
  contentType: string;
}) {
  assertSafeObjectKey(params.key);
  if (!params.key.startsWith('genjutsu/inputs/')) {
    throw new Error('Invalid Genjutsu staging key');
  }
  const objectKey = buildGenjutsuR2ObjectKey(params.uploadPath, params.key);
  await params.bucket.put(objectKey, params.body, {
    httpMetadata: { contentType: params.contentType },
  });
  return { via: 'binding' as const, objectKey };
}

const VIDEO_CONTENT_TYPES: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
};

const IMAGE_CONTENT_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/heic': 'heic',
  'image/heif': 'heif',
};

export type GenjutsuObjectMetadata = {
  contentLength: number;
  contentType: string;
  etag?: string;
};

function safeSegment(value: string) {
  return value.replace(/[^A-Za-z0-9_-]/g, '_');
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
}

function assertSafeObjectKey(key: string) {
  if (
    !key ||
    key.includes('..') ||
    key.includes('\\') ||
    key.includes('?') ||
    key.includes('#') ||
    key.includes('%') ||
    key.includes('//') ||
    !/^[A-Za-z0-9._/-]+$/.test(key)
  ) {
    throw new Error('Invalid Genjutsu storage key');
  }
}

function contentTypeExtension(contentType: string, index: number) {
  const normalized = contentType.split(';', 1)[0]?.trim().toLowerCase() || '';
  const ext =
    index === 0
      ? VIDEO_CONTENT_TYPES[normalized]
      : IMAGE_CONTENT_TYPES[normalized];

  if (!ext) {
    throw new Error(
      index === 0
        ? 'Unsupported source-video content type'
        : 'Unsupported reference-image content type'
    );
  }

  return { contentType: normalized, ext };
}

export function assertGenjutsuUploadSize(index: number, contentLength: number) {
  const maxBytes =
    index === 0 ? GENJUTSU_MAX_VIDEO_BYTES : GENJUTSU_MAX_IMAGE_BYTES;
  if (
    !Number.isSafeInteger(contentLength) ||
    contentLength <= 0 ||
    contentLength > maxBytes
  ) {
    const maxMb = Math.floor(maxBytes / 1024 / 1024);
    throw new Error(
      index === 0
        ? `Source video must be ${maxMb} MB or smaller`
        : `Reference images must be ${maxMb} MB or smaller`
    );
  }
}

async function getR2SigningConfig(): Promise<R2SigningConfig> {
  return resolveR2SigningConfigFromMap(await getAllConfigs());
}

function buildR2ObjectUrl(config: R2SigningConfig, key: string) {
  assertSafeObjectKey(key);
  return buildR2S3ObjectUrl(config, key);
}

function createR2Client(config: R2SigningConfig) {
  return new AwsClient({
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    region: 'auto',
    service: 's3',
  });
}

async function signR2Object(params: {
  key: string;
  method: 'GET' | 'PUT';
  contentType?: string;
  expiresSeconds: number;
}) {
  const config = await getR2SigningConfig();
  const url = new URL(buildR2ObjectUrl(config, params.key));
  url.searchParams.set('X-Amz-Expires', String(params.expiresSeconds));

  const headers = new Headers();
  if (params.contentType) {
    headers.set('Content-Type', params.contentType);
  }

  return createR2Client(config).sign(
    new Request(url.toString(), {
      method: params.method,
      headers,
    }),
    {
      aws: {
        signQuery: true,
        service: 's3',
        region: 'auto',
      },
    }
  );
}

async function headR2Object(key: string): Promise<GenjutsuObjectMetadata> {
  const result = await headR2ObjectResult(key);
  if (result.status === 'ok') return result.metadata;
  if (result.status === 'missing') {
    throw new Error(`Uploaded media is missing from R2: ${key}`);
  }
  throw new Error(
    `Failed to inspect R2 object ${key}: ${result.error}${
      result.httpStatus != null ? ` (HTTP ${result.httpStatus})` : ''
    }`
  );
}

type HeadR2ObjectResult =
  | { status: 'ok'; metadata: GenjutsuObjectMetadata }
  | { status: 'missing' }
  | { status: 'error'; error: string; httpStatus?: number };

async function headR2ObjectResult(key: string): Promise<HeadR2ObjectResult> {
  try {
    const config = await getR2SigningConfig();
    const response = await createR2Client(config).fetch(
      new Request(buildR2ObjectUrl(config, key), { method: 'HEAD' })
    );

    if (response.status === 404) {
      return { status: 'missing' };
    }

    if (!response.ok) {
      return {
        status: 'error',
        error: `HEAD failed with HTTP ${response.status}`,
        httpStatus: response.status,
      };
    }

    const rawLength = response.headers.get('content-length');
    const contentLength = rawLength ? Number(rawLength) : NaN;
    const contentType =
      response.headers
        .get('content-type')
        ?.split(';', 1)[0]
        ?.trim()
        .toLowerCase() || '';

    if (!Number.isSafeInteger(contentLength) || contentLength <= 0) {
      return {
        status: 'error',
        error: 'R2 object has an invalid content length',
        httpStatus: response.status,
      };
    }

    return {
      status: 'ok',
      metadata: {
        contentLength,
        contentType,
        etag: response.headers.get('etag') || undefined,
      },
    };
  } catch (error) {
    return {
      status: 'error',
      error:
        error instanceof Error
          ? error.message.slice(0, 200)
          : 'HEAD request failed',
    };
  }
}

export function assertGenjutsuStagingKeyOwned(params: {
  userId: string;
  generationId: string;
  fileIndex: number;
  key: string;
}) {
  assertSafeObjectKey(params.key);
  const prefix = getGenjutsuInputPrefix(params);
  const escapedPrefix = escapeRegExp(prefix);

  if (params.fileIndex === 0) {
    const sourcePattern = new RegExp(
      `^${escapedPrefix}source\\.(?:mp4|mov|webm)$`
    );
    if (!sourcePattern.test(params.key)) {
      throw new Error('Invalid Genjutsu source-video storage key');
    }
    return;
  }

  const expectedName = `reference-${String(params.fileIndex).padStart(2, '0')}`;
  const referencePattern = new RegExp(
    `^${escapedPrefix}${escapeRegExp(expectedName)}\\.(?:jpg|png|webp|gif|avif|heic|heif)$`
  );
  if (!referencePattern.test(params.key)) {
    throw new Error('Invalid Genjutsu reference-image storage key');
  }
}

export type GenjutsuStagingObjectInspection = {
  exists: boolean | null;
  sizeMatches: boolean | null;
  typeMatches: boolean | null;
  contentLength: number | null;
  contentType: string | null;
  inspectionStatus: 'ok' | 'missing' | 'error';
  inspectionError: string | null;
};

export async function inspectGenjutsuStagingObject(params: {
  userId: string;
  generationId: string;
  fileIndex: number;
  storageKey: string;
  expectedContentType?: string;
  expectedContentLength?: number;
}): Promise<GenjutsuStagingObjectInspection> {
  assertGenjutsuStagingKeyOwned({
    userId: params.userId,
    generationId: params.generationId,
    fileIndex: params.fileIndex,
    key: params.storageKey,
  });

  const head = await headR2ObjectResult(params.storageKey);

  if (head.status === 'missing') {
    return {
      exists: false,
      sizeMatches: false,
      typeMatches: false,
      contentLength: null,
      contentType: null,
      inspectionStatus: 'missing',
      inspectionError: null,
    };
  }

  if (head.status === 'error') {
    return {
      exists: null,
      sizeMatches: null,
      typeMatches: null,
      contentLength: null,
      contentType: null,
      inspectionStatus: 'error',
      inspectionError: head.error,
    };
  }

  const metadata = head.metadata;
  const expectedType = params.expectedContentType
    ?.split(';', 1)[0]
    ?.trim()
    .toLowerCase();
  const typeMatches = expectedType
    ? metadata.contentType === expectedType
    : true;
  const sizeMatches =
    Number.isSafeInteger(params.expectedContentLength) &&
    params.expectedContentLength! > 0
      ? metadata.contentLength === params.expectedContentLength
      : true;

  return {
    exists: true,
    sizeMatches,
    typeMatches,
    contentLength: metadata.contentLength,
    contentType: metadata.contentType,
    inspectionStatus: 'ok',
    inspectionError: null,
  };
}

async function copyR2Object(params: {
  sourceKey: string;
  destinationKey: string;
  sourceEtag?: string;
}) {
  const config = await getR2SigningConfig();
  assertSafeObjectKey(params.sourceKey);
  assertSafeObjectKey(params.destinationKey);

  const headers = new Headers({
    'x-amz-copy-source': buildR2CopySourceHeader(config, params.sourceKey),
    'x-amz-metadata-directive': 'COPY',
  });
  if (params.sourceEtag) {
    headers.set('x-amz-copy-source-if-match', params.sourceEtag);
  }

  const response = await createR2Client(config).fetch(
    new Request(buildR2ObjectUrl(config, params.destinationKey), {
      method: 'PUT',
      headers,
    })
  );

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(
      `Failed to seal Genjutsu input: HTTP ${response.status}${detail ? ` - ${detail.slice(0, 300)}` : ''}`
    );
  }
}

export function getGenjutsuInputPrefix(params: {
  userId: string;
  generationId: string;
}) {
  return `genjutsu/inputs/${safeSegment(params.userId)}/${safeSegment(
    params.generationId
  )}/`;
}

export function getGenjutsuSealedInputPrefix(params: {
  userId: string;
  generationId: string;
}) {
  return `genjutsu/sealed-inputs/${safeSegment(params.userId)}/${safeSegment(
    params.generationId
  )}/`;
}

export function getGenjutsuSealedInputKey(params: {
  userId: string;
  generationId: string;
  stagingKey: string;
}) {
  const stagingPrefix = getGenjutsuInputPrefix(params);
  if (!params.stagingKey.startsWith(stagingPrefix)) {
    throw new Error('Invalid Genjutsu staging input key');
  }
  const filename = params.stagingKey.slice(stagingPrefix.length);
  if (!filename || filename.includes('/')) {
    throw new Error('Invalid Genjutsu staging input key');
  }
  return `${getGenjutsuSealedInputPrefix(params)}${filename}`;
}

export function getGenjutsuInputKey(params: {
  userId: string;
  generationId: string;
  index: number;
  contentType: string;
}) {
  const normalized = contentTypeExtension(params.contentType, params.index);
  const prefix = getGenjutsuInputPrefix(params);
  const key =
    params.index === 0
      ? `${prefix}source.${normalized.ext}`
      : `${prefix}reference-${String(params.index).padStart(2, '0')}.${normalized.ext}`;

  return { key, contentType: normalized.contentType };
}

export function assertGenjutsuInputKeysOwned(params: {
  userId: string;
  generationId: string;
  videoKey: string;
  imageKeys: string[];
}) {
  const prefix = getGenjutsuInputPrefix(params);
  const escapedPrefix = escapeRegExp(prefix);
  const sourcePattern = new RegExp(
    `^${escapedPrefix}source\\.(?:mp4|mov|webm)$`
  );
  const referencePattern = new RegExp(
    `^${escapedPrefix}reference-0[1-8]\\.(?:jpg|png|webp|gif|avif|heic|heif)$`
  );

  assertSafeObjectKey(params.videoKey);
  if (!sourcePattern.test(params.videoKey)) {
    throw new Error('Invalid Genjutsu source-video storage key');
  }

  if (
    !Array.isArray(params.imageKeys) ||
    params.imageKeys.length < 1 ||
    params.imageKeys.length > 8 ||
    new Set(params.imageKeys).size !== params.imageKeys.length
  ) {
    throw new Error('Invalid Genjutsu reference-image storage keys');
  }

  for (const key of params.imageKeys) {
    assertSafeObjectKey(key);
    if (!referencePattern.test(key)) {
      throw new Error('Invalid Genjutsu reference-image storage keys');
    }
  }
}

export function assertGenjutsuSourceVideoKeyOwned(params: {
  userId: string;
  generationId: string;
  videoKey: string;
}) {
  assertSafeObjectKey(params.videoKey);
  const stagingPrefix = getGenjutsuInputPrefix(params);
  const sealedPrefix = getGenjutsuSealedInputPrefix(params);
  const stagingPattern = new RegExp(
    `^${escapeRegExp(stagingPrefix)}source\\.(?:mp4|mov|webm)$`
  );
  const sealedPattern = new RegExp(
    `^${escapeRegExp(sealedPrefix)}source\\.(?:mp4|mov|webm)$`
  );
  if (
    !stagingPattern.test(params.videoKey) &&
    !sealedPattern.test(params.videoKey)
  ) {
    throw new Error('Invalid Genjutsu source-video storage key');
  }
}

export function assertGenjutsuSealedInputKeysOwned(params: {
  userId: string;
  generationId: string;
  videoKey: string;
  imageKeys: string[];
}) {
  const prefix = getGenjutsuSealedInputPrefix(params);
  const escapedPrefix = escapeRegExp(prefix);
  const sourcePattern = new RegExp(
    `^${escapedPrefix}source\\.(?:mp4|mov|webm)$`
  );
  const referencePattern = new RegExp(
    `^${escapedPrefix}reference-0[1-8]\\.(?:jpg|png|webp|gif|avif|heic|heif)$`
  );

  assertSafeObjectKey(params.videoKey);
  if (!sourcePattern.test(params.videoKey)) {
    throw new Error('Invalid sealed Genjutsu source-video storage key');
  }

  if (
    !Array.isArray(params.imageKeys) ||
    params.imageKeys.length < 1 ||
    params.imageKeys.length > 8 ||
    new Set(params.imageKeys).size !== params.imageKeys.length
  ) {
    throw new Error('Invalid sealed Genjutsu reference-image storage keys');
  }

  for (const key of params.imageKeys) {
    assertSafeObjectKey(key);
    if (!referencePattern.test(key)) {
      throw new Error('Invalid sealed Genjutsu reference-image storage keys');
    }
  }
}

export function assertGenjutsuObjectMetadata(params: {
  key: string;
  index: number;
  metadata: GenjutsuObjectMetadata;
}) {
  assertGenjutsuUploadSize(params.index, params.metadata.contentLength);

  const expectedGroup = params.index === 0 ? 'video/' : 'image/';
  if (!params.metadata.contentType.startsWith(expectedGroup)) {
    throw new Error(
      params.index === 0
        ? 'Uploaded source is not a video'
        : 'Uploaded reference is not an image'
    );
  }

  const extension = params.key.split('.').pop()?.toLowerCase() || '';
  const expectedExtensions =
    params.index === 0
      ? Object.values(VIDEO_CONTENT_TYPES)
      : Object.values(IMAGE_CONTENT_TYPES);

  if (!expectedExtensions.includes(extension)) {
    throw new Error('Uploaded media has an unsupported file extension');
  }
}

export async function createGenjutsuR2UploadDescriptor(params: {
  userId: string;
  generationId: string;
  index: number;
  contentType: string;
  contentLength: number;
}) {
  assertGenjutsuUploadSize(params.index, params.contentLength);
  const normalized = getGenjutsuInputKey(params);

  const signed = await signR2Object({
    key: normalized.key,
    method: 'PUT',
    contentType: normalized.contentType,
    expiresSeconds: UPLOAD_EXPIRES_SECONDS,
  });

  return {
    uploadUrl: signed.url,
    uploadHeaders: {
      'Content-Type': normalized.contentType,
    },
    storageKey: normalized.key,
    uploadMode: 'signed' as const,
  };
}

/**
 * Same-origin upload URL (browser → Worker → R2). Avoids Android Chrome
 * Failed-to-fetch against `*.r2.cloudflarestorage.com`.
 */
export function createGenjutsuProxyUploadDescriptor(
  request: Request,
  params: {
    userId: string;
    generationId: string;
    index: number;
    contentType: string;
    contentLength: number;
  }
) {
  assertGenjutsuUploadSize(params.index, params.contentLength);
  if (params.contentLength > GENJUTSU_PROXY_UPLOAD_MAX_BYTES) {
    throw new Error(
      `Proxy upload supports files up to ${Math.floor(GENJUTSU_PROXY_UPLOAD_MAX_BYTES / 1024 / 1024)} MB`
    );
  }

  const normalized = getGenjutsuInputKey(params);
  const origin = new URL(request.url).origin;
  const uploadUrl = `${origin}/api/genjutsu/upload/${encodeURIComponent(
    params.generationId
  )}/${params.index}`;

  return {
    uploadUrl,
    uploadHeaders: {
      'Content-Type': normalized.contentType,
    },
    storageKey: normalized.key,
    uploadMode: 'proxy' as const,
  };
}

/**
 * Write a staging object via the Workers R2 binding (streamed).
 *
 * On Cloudflare Workers, missing R2_BUCKET fails hard (no in-memory buffer
 * fallback — that risks OOM near the 95 MiB proxy cap). Local Node without
 * bindings may still use the S3-compatible API for development.
 */
export async function putGenjutsuStagingObject(params: {
  key: string;
  body: ReadableStream | ArrayBuffer | ArrayBufferView | Blob;
  contentType: string;
  contentLength: number;
}) {
  assertSafeObjectKey(params.key);
  if (!params.key.startsWith('genjutsu/inputs/')) {
    throw new Error('Invalid Genjutsu staging key');
  }
  assertGenjutsuUploadSize(
    params.key.includes('/source.') ? 0 : 1,
    params.contentLength
  );

  const binding = getR2BucketBinding();
  if (binding) {
    const config = await getR2SigningConfig();
    return putGenjutsuStagingObjectViaBinding({
      bucket: binding,
      uploadPath: config.uploadPath,
      key: params.key,
      body: params.body,
      contentType: params.contentType,
    });
  }

  if (isCloudflareWorkersRuntime()) {
    throw new GenjutsuR2BindingMissingError();
  }

  // Local Node only: buffer + signed PUT (dev-sized files).
  const config = await getR2SigningConfig();
  const objectKey = buildGenjutsuR2ObjectKey(config.uploadPath, params.key);
  const bytes =
    params.body instanceof ReadableStream
      ? new Uint8Array(await new Response(params.body).arrayBuffer())
      : params.body instanceof Blob
        ? new Uint8Array(await params.body.arrayBuffer())
        : params.body instanceof ArrayBuffer
          ? new Uint8Array(params.body)
          : new Uint8Array(
              params.body.buffer,
              params.body.byteOffset,
              params.body.byteLength
            );

  if (bytes.byteLength !== params.contentLength) {
    throw new Error(
      `Upload size mismatch: expected ${params.contentLength}, got ${bytes.byteLength}`
    );
  }

  const headers = new Headers({
    'Content-Type': params.contentType,
    'Content-Length': String(bytes.byteLength),
    'x-amz-content-sha256': 'UNSIGNED-PAYLOAD',
  });

  const response = await createR2Client(config).fetch(
    new Request(buildR2ObjectUrl(config, params.key), {
      method: 'PUT',
      headers,
      body: bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength
      ) as ArrayBuffer,
    })
  );

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(
      `Failed to upload to R2: HTTP ${response.status}${
        detail ? ` - ${detail.slice(0, 300)}` : ''
      }`
    );
  }

  return { via: 's3' as const, objectKey };
}

export async function createGenjutsuR2ReadUrl(key: string) {
  assertSafeObjectKey(key);
  if (!key.startsWith('genjutsu/')) {
    throw new Error('Invalid Genjutsu storage key');
  }

  const signed = await signR2Object({
    key,
    method: 'GET',
    expiresSeconds: READ_EXPIRES_SECONDS,
  });
  return signed.url;
}

export function getZombieHugTemplateVideoKey(
  aspectRatio: '16:9' | '9:16' = '16:9'
) {
  if (aspectRatio === '9:16') {
    return (
      envConfigs.zombie_hug_template_video_key_9x16?.trim() ||
      'genjutsu/templates/zombie-hug-9x16.mp4'
    );
  }
  return (
    envConfigs.zombie_hug_template_video_key?.trim() ||
    'genjutsu/templates/zombie-hug.mp4'
  );
}

async function putGenjutsuObjectBytes(params: {
  key: string;
  bytes: Uint8Array;
  contentType: string;
}) {
  assertSafeObjectKey(params.key);
  if (!params.key.startsWith('genjutsu/')) {
    throw new Error('Invalid Genjutsu object key');
  }

  const binding = getR2BucketBinding();
  if (binding) {
    const config = await getR2SigningConfig();
    const objectKey = buildGenjutsuR2ObjectKey(config.uploadPath, params.key);
    await binding.put(objectKey, params.bytes, {
      httpMetadata: { contentType: params.contentType },
    });
    return;
  }

  if (isCloudflareWorkersRuntime()) {
    throw new GenjutsuR2BindingMissingError();
  }

  const config = await getR2SigningConfig();
  const headers = new Headers({
    'Content-Type': params.contentType,
    'Content-Length': String(params.bytes.byteLength),
    'x-amz-content-sha256': 'UNSIGNED-PAYLOAD',
  });
  const response = await createR2Client(config).fetch(
    new Request(buildR2ObjectUrl(config, params.key), {
      method: 'PUT',
      headers,
      body: params.bytes.buffer.slice(
        params.bytes.byteOffset,
        params.bytes.byteOffset + params.bytes.byteLength
      ) as ArrayBuffer,
    })
  );
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(
      `Failed to upload Genjutsu object: HTTP ${response.status}${
        detail ? ` - ${detail.slice(0, 300)}` : ''
      }`
    );
  }
}

/**
 * Ensure the zombie-hug motion template for the given aspect exists in R2.
 * On local Node, seed it from the matching public/videos/zombie-hug-tpl*.mp4.
 */
export async function ensureZombieHugTemplateInR2(
  aspectRatio: '16:9' | '9:16' = '16:9'
) {
  const key = getZombieHugTemplateVideoKey(aspectRatio);
  assertSafeObjectKey(key);
  if (!key.startsWith('genjutsu/')) {
    throw new Error('Zombie hug template key must be under genjutsu/');
  }

  try {
    await headR2Object(key);
    return key;
  } catch {
    // continue to seed
  }

  const localRelative =
    aspectRatio === '9:16'
      ? 'public/videos/zombie-hug-tpl-9x16.mp4'
      : 'public/videos/zombie-hug-tpl.mp4';

  if (isCloudflareWorkersRuntime()) {
    throw new Error(
      `Zombie hug template missing from R2 (${key}). Upload ${localRelative} to that key.`
    );
  }

  const { readFile } = await import('node:fs/promises');
  const { existsSync } = await import('node:fs');
  const path = await import('node:path');
  const localPath = path.join(process.cwd(), localRelative);
  if (!existsSync(localPath)) {
    throw new Error(
      `Zombie hug template missing from R2 (${key}) and local file ${localPath} was not found`
    );
  }

  const bytes = new Uint8Array(await readFile(localPath));
  await putGenjutsuObjectBytes({
    key,
    bytes,
    contentType: 'video/mp4',
  });
  return key;
}

export async function getZombieHugTemplatePreviewUrl(
  aspectRatio: '16:9' | '9:16' = '16:9'
) {
  const key = await ensureZombieHugTemplateInR2(aspectRatio);
  return createGenjutsuR2ReadUrl(key);
}

export function getSmalltownBoyDanceTemplateVideoKey() {
  return (
    envConfigs.smalltown_boy_dance_template_video_key?.trim() ||
    'genjutsu/templates/smalltown-boy-dance-v1.mp4'
  );
}

export function getCrazyFrogTemplateVideoKey() {
  return (
    envConfigs.crazy_frog_template_video_key?.trim() ||
    'genjutsu/templates/crazy-frog-v1.mp4'
  );
}

export function getA2oLiteAiTemplateVideoKey() {
  return (
    envConfigs.a2o_lite_ai_template_video_key?.trim() ||
    'genjutsu/templates/a2o-lite-ai-v2.mp4'
  );
}

export function getEnzoFernandezAiTemplateVideoKey() {
  return (
    envConfigs.enzo_fernandez_ai_template_video_key?.trim() ||
    'genjutsu/templates/enzo-fernandez-ai-v1.mp4'
  );
}

export function getFlyingCarAiTemplateVideoKey() {
  return (
    envConfigs.flying_car_ai_template_video_key?.trim() ||
    'genjutsu/templates/flying-car-ai-v2.mp4'
  );
}

export function getColdplayKissCamTemplateVideoKey() {
  return (
    envConfigs.coldplay_kiss_cam_template_video_key?.trim() ||
    'genjutsu/templates/coldplay-kiss-cam-v3.mp4'
  );
}
export function getInThisTownAiVideoTemplateVideoKey(
  castMode: 'solo' | 'duo' = 'duo'
) {
  if (castMode === 'solo') {
    return (
      envConfigs.in_this_town_ai_video_solo_template_video_key?.trim() ||
      'genjutsu/templates/in-this-town-ai-video-solo.mp4'
    );
  }
  return (
    envConfigs.in_this_town_ai_video_template_video_key?.trim() ||
    'genjutsu/templates/in-this-town-ai-video.mp4'
  );
}

export function getGangnamStyleAiTemplateVideoKey() {
  return (
    envConfigs.gangnam_style_ai_template_video_key?.trim() ||
    'genjutsu/templates/gangnam-style-ai-v1.mp4'
  );
}

export function getGasStationDanceAiTemplateVideoKey() {
  return (
    envConfigs.gas_station_dance_ai_template_video_key?.trim() ||
    'genjutsu/templates/gas-station-dance-ai-v1.mp4'
  );
}

export function getGlowStickAiTemplateVideoKey() {
  return (
    envConfigs.glow_stick_ai_template_video_key?.trim() ||
    'genjutsu/templates/glow-stick-v1.mp4'
  );
}

export function getChipmunksDanceTemplateVideoKey() {
  return (
    envConfigs.chipmunks_dance_template_video_key?.trim() ||
    'genjutsu/templates/chipmunks-dance-v1.mp4'
  );
}

export function getBicepHeartTemplateVideoKey() {
  return (
    envConfigs.bicep_heart_template_video_key?.trim() ||
    'genjutsu/templates/bicep-heart-v1.mp4'
  );
}

export function getWassupInAMinuteAiTemplateVideoKey() {
  return (
    envConfigs.wassup_in_a_minute_ai_template_video_key?.trim() ||
    'genjutsu/templates/wassup-in-a-minute-ai.mp4'
  );
}

export function getBurningBridgesAiTemplateVideoKey() {
  return (
    envConfigs.burning_bridges_ai_template_video_key?.trim() ||
    'genjutsu/templates/burning-bridges-ai-v2.mp4'
  );
}

export function getGta5GoodbyeAiVideoTemplateVideoKey() {
  return (
    envConfigs.gta_5_goodbye_ai_video_template_video_key?.trim() ||
    'genjutsu/templates/gta-5-goodbye-ai-video-v2.mp4'
  );
}

export function getSayItRightAiTemplateVideoKey() {
  return (
    envConfigs.say_it_right_ai_template_video_key?.trim() ||
    'genjutsu/templates/say-it-right-ai-v1.mp4'
  );
}

export function getDeckTheHallsDanceAiTemplateVideoKey(
  castMode: 'solo' | 'duo' = 'solo'
) {
  if (castMode === 'duo') {
    return (
      envConfigs.deck_the_halls_dance_ai_duo_template_video_key?.trim() ||
      'genjutsu/templates/deck-the-halls-dance-ai-duo.mp4'
    );
  }
  return (
    envConfigs.deck_the_halls_dance_ai_template_video_key?.trim() ||
    'genjutsu/templates/deck-the-halls-dance-ai.mp4'
  );
}

export function getCanIRideDanceAiTemplateVideoKey(
  castMode: 'solo' | 'duo' = 'solo'
) {
  if (castMode === 'duo') {
    return (
      envConfigs.can_i_ride_dance_ai_duo_template_video_key?.trim() ||
      'genjutsu/templates/can-i-ride-dance-ai-duo.mp4'
    );
  }
  return (
    envConfigs.can_i_ride_dance_ai_template_video_key?.trim() ||
    'genjutsu/templates/can-i-ride-dance-ai.mp4'
  );
}

export function getTinyDeskAiTemplateVideoKey() {
  return (
    envConfigs.tiny_desk_ai_template_video_key?.trim() ||
    'genjutsu/templates/tiny-desk-ai-v2.mp4'
  );
}

export function getShanShenBuTemplateVideoKey() {
  return (
    envConfigs.shan_shen_bu_template_video_key?.trim() ||
    'genjutsu/templates/shan-shen-bu-v1.mp4'
  );
}

async function ensureGenjutsuPublicTemplateInR2(params: {
  key: string;
  localRelative: string;
  label: string;
}) {
  const { key, localRelative, label } = params;
  assertSafeObjectKey(key);
  if (!key.startsWith('genjutsu/')) {
    throw new Error(`${label} template key must be under genjutsu/`);
  }

  try {
    await headR2Object(key);
    return key;
  } catch {
    // continue to seed
  }

  if (isCloudflareWorkersRuntime()) {
    throw new Error(
      `${label} template missing from R2 (${key}). Upload ${localRelative} to that key.`
    );
  }

  const { readFile } = await import('node:fs/promises');
  const { existsSync } = await import('node:fs');
  const path = await import('node:path');
  const localPath = path.join(process.cwd(), localRelative);
  if (!existsSync(localPath)) {
    throw new Error(
      `${label} template missing from R2 (${key}) and local file ${localPath} was not found`
    );
  }

  const bytes = new Uint8Array(await readFile(localPath));
  await putGenjutsuObjectBytes({
    key,
    bytes,
    contentType: 'video/mp4',
  });
  return key;
}

/**
 * Ensure the Smalltown Boy Dance template exists in R2.
 * On local Node, seed from public/videos/smalltown-boy-dance-tpl.mp4.
 */
export async function ensureSmalltownBoyDanceTemplateInR2() {
  return ensureGenjutsuPublicTemplateInR2({
    key: getSmalltownBoyDanceTemplateVideoKey(),
    localRelative: 'public/videos/smalltown-boy-dance-tpl.mp4',
    label: 'Smalltown Boy Dance',
  });
}

/**
 * Ensure the Crazy Frog template exists in R2.
 * On local Node, seed from public/videos/crazy-frog-tpl.mp4.
 */
export async function ensureCrazyFrogTemplateInR2() {
  return ensureGenjutsuPublicTemplateInR2({
    key: getCrazyFrogTemplateVideoKey(),
    localRelative: 'public/videos/crazy-frog-tpl.mp4',
    label: 'Crazy Frog',
  });
}

export async function ensureA2oLiteAiTemplateInR2() {
  return ensureGenjutsuPublicTemplateInR2({
    key: getA2oLiteAiTemplateVideoKey(),
    localRelative: 'public/videos/a2o-lite-ai-tpl.mp4',
    label: 'A2O Lite AI',
  });
}

export async function ensureEnzoFernandezAiTemplateInR2() {
  return ensureGenjutsuPublicTemplateInR2({
    key: getEnzoFernandezAiTemplateVideoKey(),
    localRelative: 'public/videos/enzo-fernandez-ai-tpl.mp4',
    label: 'Enzo Fernandez AI',
  });
}

export async function ensureFlyingCarAiTemplateInR2() {
  return ensureGenjutsuPublicTemplateInR2({
    key: getFlyingCarAiTemplateVideoKey(),
    localRelative: 'public/videos/flying-car-ai-tpl.mp4',
    label: 'Flying Car AI',
  });
}

export async function ensureColdplayKissCamTemplateInR2() {
  return ensureGenjutsuPublicTemplateInR2({
    key: getColdplayKissCamTemplateVideoKey(),
    localRelative: 'public/videos/coldplay-kiss-cam-tpl.mp4',
    label: 'Coldplay Kiss Cam',
  });
}
export async function ensureInThisTownAiVideoTemplateInR2(
  castMode: 'solo' | 'duo' = 'duo'
) {
  return ensureGenjutsuPublicTemplateInR2({
    key: getInThisTownAiVideoTemplateVideoKey(castMode),
    localRelative:
      castMode === 'solo'
        ? 'public/videos/in-this-town-ai-video-solo-tpl.mp4'
        : 'public/videos/huss-huss-huss-ai-tpl.mp4',
    label:
      castMode === 'solo'
        ? 'In This Town AI Video (solo)'
        : 'In This Town AI Video (duo)',
  });
}

export async function getInThisTownAiVideoTemplatePreviewUrl(
  castMode: 'solo' | 'duo' = 'duo'
) {
  const key = await ensureInThisTownAiVideoTemplateInR2(castMode);
  return createGenjutsuR2ReadUrl(key);
}

export async function ensureGangnamStyleAiTemplateInR2() {
  return ensureGenjutsuPublicTemplateInR2({
    key: getGangnamStyleAiTemplateVideoKey(),
    localRelative: 'public/videos/gangnam-style-ai-tpl.mp4',
    label: 'Gangnam Style AI',
  });
}

export async function ensureGasStationDanceAiTemplateInR2() {
  return ensureGenjutsuPublicTemplateInR2({
    key: getGasStationDanceAiTemplateVideoKey(),
    localRelative: 'public/videos/long-trival-tpl.mp4',
    label: 'Gas Station Dance AI',
  });
}

export async function ensureGlowStickAiTemplateInR2() {
  return ensureGenjutsuPublicTemplateInR2({
    key: getGlowStickAiTemplateVideoKey(),
    localRelative: 'public/videos/glow-stick-tpl.mp4',
    label: 'Glow Stick AI',
  });
}

export async function ensureChipmunksDanceTemplateInR2() {
  return ensureGenjutsuPublicTemplateInR2({
    key: getChipmunksDanceTemplateVideoKey(),
    localRelative: 'public/videos/chipmunks-dance-tpl.mp4',
    label: 'Chipmunks Dance',
  });
}

export async function ensureBicepHeartTemplateInR2() {
  return ensureGenjutsuPublicTemplateInR2({
    key: getBicepHeartTemplateVideoKey(),
    localRelative: 'public/videos/bicep-heart-tpl.mp4',
    label: 'Bicep Heart',
  });
}

export async function ensureWassupInAMinuteAiTemplateInR2() {
  return ensureGenjutsuPublicTemplateInR2({
    key: getWassupInAMinuteAiTemplateVideoKey(),
    localRelative: 'public/videos/wassup-in-a-minute-ai-tpl.mp4',
    label: 'Wassup in a Minute AI',
  });
}

export async function ensureBurningBridgesAiTemplateInR2() {
  return ensureGenjutsuPublicTemplateInR2({
    key: getBurningBridgesAiTemplateVideoKey(),
    localRelative: 'public/videos/burning-bridges-tpl.mp4',
    label: 'Burning Bridges AI',
  });
}

export async function ensureGta5GoodbyeAiVideoTemplateInR2() {
  return ensureGenjutsuPublicTemplateInR2({
    key: getGta5GoodbyeAiVideoTemplateVideoKey(),
    localRelative: 'public/videos/gta-5-goodbye-ai-video-tpl.mp4',
    label: 'GTA 5 Goodbye AI Video',
  });
}

export async function ensureSayItRightAiTemplateInR2() {
  return ensureGenjutsuPublicTemplateInR2({
    key: getSayItRightAiTemplateVideoKey(),
    localRelative: 'public/videos/say-it-right-dance-tpl.mp4',
    label: 'Say It Right AI',
  });
}

export async function ensureDeckTheHallsDanceAiTemplateInR2(
  castMode: 'solo' | 'duo' = 'solo'
) {
  return ensureGenjutsuPublicTemplateInR2({
    key: getDeckTheHallsDanceAiTemplateVideoKey(castMode),
    localRelative:
      castMode === 'duo'
        ? 'public/videos/deck-the-halls-dance-duo-tpl.mp4'
        : 'public/videos/deck-the-halls-dance-tpl.mp4',
    label:
      castMode === 'duo'
        ? 'Deck the Halls Dance AI (duo)'
        : 'Deck the Halls Dance AI',
  });
}

export async function ensureCanIRideDanceAiTemplateInR2(
  castMode: 'solo' | 'duo' = 'solo'
) {
  return ensureGenjutsuPublicTemplateInR2({
    key: getCanIRideDanceAiTemplateVideoKey(castMode),
    localRelative:
      castMode === 'duo'
        ? 'public/videos/can-i-ride-dance-duo-tpl.mp4'
        : 'public/videos/can-i-ride-dance-tpl.mp4',
    label:
      castMode === 'duo' ? 'Can I Ride Dance AI (duo)' : 'Can I Ride Dance AI',
  });
}

export async function getDeckTheHallsDanceAiTemplatePreviewUrl(
  castMode: 'solo' | 'duo' = 'solo'
) {
  const key = await ensureDeckTheHallsDanceAiTemplateInR2(castMode);
  return createGenjutsuR2ReadUrl(key);
}

export async function getCanIRideDanceAiTemplatePreviewUrl(
  castMode: 'solo' | 'duo' = 'solo'
) {
  const key = await ensureCanIRideDanceAiTemplateInR2(castMode);
  return createGenjutsuR2ReadUrl(key);
}

export async function ensureTinyDeskAiTemplateInR2() {
  return ensureGenjutsuPublicTemplateInR2({
    key: getTinyDeskAiTemplateVideoKey(),
    localRelative: 'public/videos/tiny-desk-ai-tpl.mp4',
    label: 'Tiny Desk AI',
  });
}

export async function ensureShanShenBuTemplateInR2() {
  return ensureGenjutsuPublicTemplateInR2({
    key: getShanShenBuTemplateVideoKey(),
    localRelative: 'public/videos/shan-shen-bu-tpl.mp4',
    label: 'Shan Shen Bu',
  });
}

/**
 * Logical R2 key for a Genjutsu product template (same key seal uses).
 * Exhaustive over GenjutsuProductId — unknown products must not fall through
 * to another product's template.
 */
export function getGenjutsuProductTemplateVideoKey(
  product: GenjutsuProductId
): string {
  switch (product) {
    case 'smalltown-boy-dance':
      return getSmalltownBoyDanceTemplateVideoKey();
    case 'crazy-frog':
      return getCrazyFrogTemplateVideoKey();
    case 'a2o-lite-ai':
      return getA2oLiteAiTemplateVideoKey();
    case 'enzo-fernandez-ai':
      return getEnzoFernandezAiTemplateVideoKey();
    case 'flying-car-ai':
      return getFlyingCarAiTemplateVideoKey();
    case 'coldplay-kiss-cam':
      return getColdplayKissCamTemplateVideoKey();
    case 'in-this-town-ai-video':
      return getInThisTownAiVideoTemplateVideoKey();
    case 'gangnam-style-ai':
      return getGangnamStyleAiTemplateVideoKey();
    case 'gas-station-dance-ai':
      return getGasStationDanceAiTemplateVideoKey();
    case 'burning-bridges-ai':
      return getBurningBridgesAiTemplateVideoKey();
    case 'gta-5-goodbye-ai-video':
      return getGta5GoodbyeAiVideoTemplateVideoKey();
    case 'say-it-right-ai':
      return getSayItRightAiTemplateVideoKey();
    case 'deck-the-halls-dance-ai':
      return getDeckTheHallsDanceAiTemplateVideoKey();
    case 'can-i-ride-dance-ai':
      return getCanIRideDanceAiTemplateVideoKey();
    case 'zombie-hug':
      // Aspect-aware callers use getZombieHugTemplateVideoKey(aspect).
      // Default landscape key for the shared GenjutsuProductId helper.
      return getZombieHugTemplateVideoKey();
    case 'tiny-desk-ai':
      return getTinyDeskAiTemplateVideoKey();
    case 'shan-shen-bu':
      return getShanShenBuTemplateVideoKey();
    case 'glow-stick':
      return getGlowStickAiTemplateVideoKey();
    case 'chipmunks-dance':
      return getChipmunksDanceTemplateVideoKey();
    case 'bicep-heart':
      return getBicepHeartTemplateVideoKey();
    case 'wassup-in-a-minute-ai':
      return getWassupInAMinuteAiTemplateVideoKey();
    default: {
      const _exhaustive: never = product;
      throw new Error(
        `Unknown Genjutsu product template: ${String(_exhaustive)}`
      );
    }
  }
}

/**
 * Ensure the R2 object for a Genjutsu product template (same key seal uses).
 */
export async function ensureGenjutsuProductTemplateInR2(
  product: GenjutsuProductId
): Promise<string> {
  switch (product) {
    case 'smalltown-boy-dance':
      return ensureSmalltownBoyDanceTemplateInR2();
    case 'crazy-frog':
      return ensureCrazyFrogTemplateInR2();
    case 'a2o-lite-ai':
      return ensureA2oLiteAiTemplateInR2();
    case 'enzo-fernandez-ai':
      return ensureEnzoFernandezAiTemplateInR2();
    case 'flying-car-ai':
      return ensureFlyingCarAiTemplateInR2();
    case 'coldplay-kiss-cam':
      return ensureColdplayKissCamTemplateInR2();
    case 'in-this-town-ai-video':
      return ensureInThisTownAiVideoTemplateInR2();
    case 'gangnam-style-ai':
      return ensureGangnamStyleAiTemplateInR2();
    case 'gas-station-dance-ai':
      return ensureGasStationDanceAiTemplateInR2();
    case 'burning-bridges-ai':
      return ensureBurningBridgesAiTemplateInR2();
    case 'gta-5-goodbye-ai-video':
      return ensureGta5GoodbyeAiVideoTemplateInR2();
    case 'say-it-right-ai':
      return ensureSayItRightAiTemplateInR2();
    case 'deck-the-halls-dance-ai':
      return ensureDeckTheHallsDanceAiTemplateInR2();
    case 'can-i-ride-dance-ai':
      return ensureCanIRideDanceAiTemplateInR2();
    case 'zombie-hug':
      return ensureZombieHugTemplateInR2();
    case 'tiny-desk-ai':
      return ensureTinyDeskAiTemplateInR2();
    case 'shan-shen-bu':
      return ensureShanShenBuTemplateInR2();
    case 'glow-stick':
      return ensureGlowStickAiTemplateInR2();
    case 'chipmunks-dance':
      return ensureChipmunksDanceTemplateInR2();
    case 'bicep-heart':
      return ensureBicepHeartTemplateInR2();
    case 'wassup-in-a-minute-ai':
      return ensureWassupInAMinuteAiTemplateInR2();
    default: {
      const _exhaustive: never = product;
      throw new Error(
        `Unknown Genjutsu product template: ${String(_exhaustive)}`
      );
    }
  }
}

/**
 * Signed preview URL for a fixed-template product page — same R2 key seal uses.
 * Does not fall back to /videos/*; missing R2 fails loudly so preview matches generate.
 */
export async function getGenjutsuProductTemplatePreviewUrl(
  product: GenjutsuProductId
) {
  const key = await ensureGenjutsuProductTemplateInR2(product);
  return createGenjutsuR2ReadUrl(key);
}

/** HEAD helper that returns false on missing objects (does not throw). */
export async function genjutsuR2ObjectExists(key: string): Promise<boolean> {
  assertSafeObjectKey(key);
  const result = await headR2ObjectResult(key);
  return result.status === 'ok';
}

/**
 * If a prior seal crash left sealed R2 objects for this generationId, return
 * those keys so the caller can mark ready without re-copying.
 */
export async function findExistingSealedGenjutsuTemplateInputs(params: {
  userId: string;
  generationId: string;
  imageKeys: string[];
}): Promise<{ videoKey: string; imageKeys: string[] } | null> {
  if (params.imageKeys.length < 1) return null;

  const sealedImageKeys = params.imageKeys.map((stagingKey) =>
    getGenjutsuSealedInputKey({
      userId: params.userId,
      generationId: params.generationId,
      stagingKey,
    })
  );

  for (const key of sealedImageKeys) {
    if (!(await genjutsuR2ObjectExists(key))) return null;
  }

  const sealedPrefix = getGenjutsuSealedInputPrefix(params);
  for (const ext of ['mp4', 'mov', 'webm'] as const) {
    const videoKey = `${sealedPrefix}source.${ext}`;
    if (await genjutsuR2ObjectExists(videoKey)) {
      return { videoKey, imageKeys: sealedImageKeys };
    }
  }

  return null;
}

/**
 * Seal motion-transfer inputs when the source video is a shared R2 template
 * (user only uploaded reference images).
 */
export async function sealGenjutsuTemplateR2Inputs(params: {
  userId: string;
  generationId: string;
  templateVideoKey: string;
  imageKeys: string[];
  expectedContentTypes: string[];
  expectedContentLengths: number[];
}) {
  if (
    params.imageKeys.length < 1 ||
    params.imageKeys.length > 8 ||
    params.expectedContentTypes.length !== params.imageKeys.length ||
    params.expectedContentLengths.length !== params.imageKeys.length
  ) {
    throw new Error('Invalid Genjutsu template input set');
  }

  const landscapeKey = getZombieHugTemplateVideoKey('16:9');
  const portraitKey = getZombieHugTemplateVideoKey('9:16');
  const smalltownKey = getSmalltownBoyDanceTemplateVideoKey();
  const crazyFrogKey = getCrazyFrogTemplateVideoKey();
  const a2oLiteAiKey = getA2oLiteAiTemplateVideoKey();
  const enzoFernandezAiKey = getEnzoFernandezAiTemplateVideoKey();
  const flyingCarAiKey = getFlyingCarAiTemplateVideoKey();
  const coldplayKissCamKey = getColdplayKissCamTemplateVideoKey();
  const inThisTownAiVideoKey = getInThisTownAiVideoTemplateVideoKey('duo');
  const inThisTownAiVideoSoloKey = getInThisTownAiVideoTemplateVideoKey('solo');
  const gangnamStyleAiKey = getGangnamStyleAiTemplateVideoKey();
  const gasStationDanceAiKey = getGasStationDanceAiTemplateVideoKey();
  const glowStickAiKey = getGlowStickAiTemplateVideoKey();
  const chipmunksDanceKey = getChipmunksDanceTemplateVideoKey();
  const burningBridgesAiKey = getBurningBridgesAiTemplateVideoKey();
  const gta5GoodbyeAiVideoKey = getGta5GoodbyeAiVideoTemplateVideoKey();
  const bicepHeartKey = getBicepHeartTemplateVideoKey();
  const tinyDeskAiKey = getTinyDeskAiTemplateVideoKey();
  const wassupInAMinuteAiKey = getWassupInAMinuteAiTemplateVideoKey();
  const templateVideoKey =
    params.templateVideoKey === landscapeKey
      ? await ensureZombieHugTemplateInR2('16:9')
      : params.templateVideoKey === portraitKey
        ? await ensureZombieHugTemplateInR2('9:16')
        : params.templateVideoKey === smalltownKey
          ? await ensureSmalltownBoyDanceTemplateInR2()
          : params.templateVideoKey === crazyFrogKey
            ? await ensureCrazyFrogTemplateInR2()
            : params.templateVideoKey === a2oLiteAiKey
              ? await ensureA2oLiteAiTemplateInR2()
              : params.templateVideoKey === enzoFernandezAiKey
                ? await ensureEnzoFernandezAiTemplateInR2()
                : params.templateVideoKey === flyingCarAiKey
                  ? await ensureFlyingCarAiTemplateInR2()
                  : params.templateVideoKey === coldplayKissCamKey
                    ? await ensureColdplayKissCamTemplateInR2()
                    : params.templateVideoKey === inThisTownAiVideoKey
                      ? await ensureInThisTownAiVideoTemplateInR2('duo')
                      : params.templateVideoKey === inThisTownAiVideoSoloKey
                        ? await ensureInThisTownAiVideoTemplateInR2('solo')
                        : params.templateVideoKey === gangnamStyleAiKey
                          ? await ensureGangnamStyleAiTemplateInR2()
                          : params.templateVideoKey === gasStationDanceAiKey
                            ? await ensureGasStationDanceAiTemplateInR2()
                            : params.templateVideoKey === glowStickAiKey
                              ? await ensureGlowStickAiTemplateInR2()
                              : params.templateVideoKey === chipmunksDanceKey
                                ? await ensureChipmunksDanceTemplateInR2()
                                : params.templateVideoKey ===
                                    burningBridgesAiKey
                                  ? await ensureBurningBridgesAiTemplateInR2()
                                  : params.templateVideoKey ===
                                      gta5GoodbyeAiVideoKey
                                    ? await ensureGta5GoodbyeAiVideoTemplateInR2()
                                    : params.templateVideoKey === bicepHeartKey
                                      ? await ensureBicepHeartTemplateInR2()
                                      : params.templateVideoKey ===
                                          tinyDeskAiKey
                                        ? await ensureTinyDeskAiTemplateInR2()
                                        : params.templateVideoKey ===
                                            wassupInAMinuteAiKey
                                          ? await ensureWassupInAMinuteAiTemplateInR2()
                                          : params.templateVideoKey;

  assertSafeObjectKey(templateVideoKey);
  if (!templateVideoKey.startsWith('genjutsu/')) {
    throw new Error('Invalid Genjutsu template video key');
  }

  const stagingPrefix = getGenjutsuInputPrefix(params);
  const sealedPrefix = getGenjutsuSealedInputPrefix(params);
  const referencePattern = new RegExp(
    `^${escapeRegExp(stagingPrefix)}reference-0[1-8]\\.(?:jpg|png|webp|gif|avif|heic|heif)$`
  );

  for (const key of params.imageKeys) {
    assertSafeObjectKey(key);
    if (!referencePattern.test(key)) {
      throw new Error('Invalid Genjutsu reference-image storage keys');
    }
  }

  const templateMetadata = await headR2Object(templateVideoKey);
  assertGenjutsuUploadSize(0, templateMetadata.contentLength);
  if (!templateMetadata.contentType.startsWith('video/')) {
    throw new Error('Genjutsu template must be a video');
  }
  const videoExt = VIDEO_CONTENT_TYPES[templateMetadata.contentType];
  if (!videoExt) {
    throw new Error('Genjutsu template must be MP4, MOV, or WebM');
  }

  const imageMetadata = await Promise.all(
    params.imageKeys.map((key) => headR2Object(key))
  );
  imageMetadata.forEach((item, index) => {
    assertGenjutsuObjectMetadata({
      key: params.imageKeys[index],
      index: index + 1,
      metadata: item,
    });
    const expectedType =
      params.expectedContentTypes[index]
        ?.split(';', 1)[0]
        ?.trim()
        .toLowerCase() || '';
    if (!expectedType || item.contentType !== expectedType) {
      throw new Error('Uploaded media content type changed before sealing');
    }
    if (item.contentLength !== params.expectedContentLengths[index]) {
      throw new Error('Uploaded media size changed before sealing');
    }
  });

  const sealedVideoKey = `${sealedPrefix}source.${videoExt}`;
  const sealedImageKeys = params.imageKeys.map((key) => {
    const filename = key.slice(stagingPrefix.length);
    if (!filename || filename.includes('/')) {
      throw new Error('Invalid Genjutsu staging image key');
    }
    return `${sealedPrefix}${filename}`;
  });

  await copyR2Object({
    sourceKey: templateVideoKey,
    destinationKey: sealedVideoKey,
    sourceEtag: templateMetadata.etag,
  });

  await Promise.all(
    params.imageKeys.map((sourceKey, index) =>
      copyR2Object({
        sourceKey,
        destinationKey: sealedImageKeys[index],
        sourceEtag: imageMetadata[index].etag,
      })
    )
  );

  const sealedVideoMetadata = await headR2Object(sealedVideoKey);
  assertGenjutsuObjectMetadata({
    key: sealedVideoKey,
    index: 0,
    metadata: sealedVideoMetadata,
  });
  if (
    sealedVideoMetadata.contentLength !== templateMetadata.contentLength ||
    sealedVideoMetadata.contentType !== templateMetadata.contentType
  ) {
    throw new Error('Sealed Genjutsu template does not match source media');
  }

  const sealedImageMetadata = await Promise.all(
    sealedImageKeys.map((key) => headR2Object(key))
  );
  sealedImageMetadata.forEach((item, index) => {
    assertGenjutsuObjectMetadata({
      key: sealedImageKeys[index],
      index: index + 1,
      metadata: item,
    });
    if (
      item.contentLength !== imageMetadata[index].contentLength ||
      item.contentType !== imageMetadata[index].contentType
    ) {
      throw new Error('Sealed Genjutsu input does not match uploaded media');
    }
  });

  return {
    videoKey: sealedVideoKey,
    imageKeys: sealedImageKeys,
  };
}

export async function sealGenjutsuR2Inputs(params: {
  userId: string;
  generationId: string;
  videoKey: string;
  imageKeys: string[];
  expectedContentTypes?: string[];
  expectedContentLengths?: number[];
}) {
  assertGenjutsuInputKeysOwned(params);

  const sourceKeys = [params.videoKey, ...params.imageKeys];
  const metadata = await Promise.all(
    sourceKeys.map((key) => headR2Object(key))
  );

  metadata.forEach((item, index) => {
    assertGenjutsuObjectMetadata({
      key: sourceKeys[index],
      index,
      metadata: item,
    });

    const expectedType = params.expectedContentTypes?.[index]
      ?.split(';', 1)[0]
      ?.trim()
      .toLowerCase();
    if (expectedType && item.contentType !== expectedType) {
      throw new Error('Uploaded media content type changed before sealing');
    }

    const expectedLength = params.expectedContentLengths?.[index];
    if (
      Number.isSafeInteger(expectedLength) &&
      expectedLength! > 0 &&
      item.contentLength !== expectedLength
    ) {
      throw new Error('Uploaded media size changed before sealing');
    }
  });

  const sealedKeys = sourceKeys.map((sourceKey) =>
    getGenjutsuSealedInputKey({
      userId: params.userId,
      generationId: params.generationId,
      stagingKey: sourceKey,
    })
  );

  await Promise.all(
    sourceKeys.map((sourceKey, index) =>
      copyR2Object({
        sourceKey,
        destinationKey: sealedKeys[index],
        sourceEtag: metadata[index].etag,
      })
    )
  );

  const sealedMetadata = await Promise.all(
    sealedKeys.map((key) => headR2Object(key))
  );
  sealedMetadata.forEach((item, index) => {
    assertGenjutsuObjectMetadata({
      key: sealedKeys[index],
      index,
      metadata: item,
    });
    if (
      item.contentLength !== metadata[index].contentLength ||
      item.contentType !== metadata[index].contentType
    ) {
      throw new Error('Sealed Genjutsu input does not match uploaded media');
    }
  });

  return {
    videoKey: sealedKeys[0],
    imageKeys: sealedKeys.slice(1),
  };
}

export async function resolveGenjutsuInputUrls(params: {
  userId: string;
  generationId: string;
  videoKey: string;
  imageKeys: string[];
}) {
  assertGenjutsuSealedInputKeysOwned(params);

  const storage = await getStorage();
  if (!storage) {
    throw new Error('R2 storage is not configured');
  }

  const keys = [params.videoKey, ...params.imageKeys];
  const metadata = await Promise.all(keys.map((key) => headR2Object(key)));

  metadata.forEach((item, index) =>
    assertGenjutsuObjectMetadata({
      key: keys[index],
      index,
      metadata: item,
    })
  );

  const [videoUrl, ...imageUrls] = await Promise.all(
    keys.map((key) => createGenjutsuR2ReadUrl(key))
  );

  return {
    videoUrl,
    imageUrls,
  };
}

export function getGenjutsuResultKey(params: {
  userId: string;
  generationId: string;
}) {
  return `genjutsu/results/${safeSegment(params.userId)}/${safeSegment(
    params.generationId
  )}.mp4`;
}

export function assertGenjutsuResultKeyOwned(params: {
  userId: string;
  generationId: string;
  videoKey: string;
}) {
  assertSafeObjectKey(params.videoKey);
  if (params.videoKey !== getGenjutsuResultKey(params)) {
    throw new Error('Invalid Genjutsu result-video storage key');
  }
}

export async function persistGenjutsuResultToR2(params: {
  userId: string;
  generationId: string;
  sourceUrl: string;
}) {
  const storage = await getStorage();
  if (!storage) {
    throw new Error('R2 storage is not configured');
  }

  const videoKey = getGenjutsuResultKey(params);
  const alreadyStored = await storage.exists({ key: videoKey });

  if (!alreadyStored) {
    const copied = await storage.downloadAndUpload({
      url: params.sourceUrl,
      key: videoKey,
      contentType: 'video/mp4',
      disposition: 'inline',
    });

    if (!copied.success) {
      throw new Error(
        copied.error || 'Failed to persist Genjutsu result to R2'
      );
    }
  }

  return { videoKey };
}
