import { Hono } from 'hono';
import type { AppContextEnv } from '../types';

export const mediaRoutes = new Hono<AppContextEnv>();

mediaRoutes.get('/*', async (c) => {
  const key = c.req.path.replace(/^\/media\//, '');
  if (!key || key.includes('..')) {
    return c.notFound();
  }

  const object = await c.env.MEDIA.get(key);
  if (!object) {
    return c.notFound();
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('ETag', object.httpEtag);
  if (!headers.has('Cache-Control')) {
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  }

  return new Response(object.body, { headers });
});
