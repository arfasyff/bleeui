import type { Context } from 'hono';
import type { AppContextEnv } from '../types';
import { newId } from './utils';

const ALLOWED_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
};

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export async function uploadMediaFile(
  c: Context<AppContextEnv>,
  folder: string,
  options?: { allowPdf?: boolean }
): Promise<{ key: string; url: string } | { error: string; status: 400 | 413 | 500 }> {
  const formData = await c.req.formData().catch(() => null);
  if (!formData) {
    return { error: 'Expected multipart/form-data upload', status: 400 };
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return { error: 'Missing file field', status: 400 };
  }

  if (file.size === 0) {
    return { error: 'Uploaded file is empty', status: 400 };
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return { error: 'File exceeds 10MB limit', status: 413 };
  }

  const contentType = (file.type || '').toLowerCase();
  const ext = ALLOWED_MIME[contentType];
  if (!ext || (ext === 'pdf' && !options?.allowPdf)) {
    return {
      error: options?.allowPdf
        ? 'Unsupported file type. Use JPG, PNG, WebP, GIF, or PDF.'
        : 'Unsupported image type. Use JPG, PNG, WebP, or GIF.',
      status: 400,
    };
  }

  const store = c.get('store');
  const key = `${store.id}/${folder}/${newId('img')}.${ext}`;
  const buffer = await file.arrayBuffer();

  await c.env.MEDIA.put(key, buffer, {
    httpMetadata: {
      contentType,
      cacheControl: 'public, max-age=31536000, immutable',
    },
  });

  return {
    key,
    url: `/media/${key}`,
  };
}

export async function deleteMediaByUrl(env: AppContextEnv['Bindings'], url: string | null | undefined) {
  if (!url || !url.startsWith('/media/')) return;
  const key = url.slice('/media/'.length);
  if (key) {
    await env.MEDIA.delete(key).catch(() => {});
  }
}
