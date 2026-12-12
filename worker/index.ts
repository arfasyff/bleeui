import { drizzle } from 'drizzle-orm/d1';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import * as schema from './db/schema';
import { resolveTenantMiddleware } from './lib/tenant';
import { adminCatalogRoutes } from './routes/adminCatalog';
import { adminOrderRoutes } from './routes/adminOrders';
import { adminSettingsRoutes } from './routes/adminSettings';
import { authRoutes } from './routes/auth';
import { mediaRoutes } from './routes/media';
import { platformRoutes } from './routes/platform';
import { storefrontRoutes } from './routes/storefront';
import type { AppContextEnv } from './types';

const app = new Hono<AppContextEnv>();

// Allow CORS for local Vite dev or custom frontend origins while supporting cookies
app.use(
  '/api/*',
  cors({
    origin: (origin) => origin || '*',
    credentials: true,
    allowHeaders: ['Content-Type', 'X-Store-Slug', 'X-Platform-Key', 'Authorization'],
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
);

// Attach Drizzle D1 instance to every API request
app.use('/api/*', async (c, next) => {
  c.set('db', drizzle(c.env.DB, { schema }));
  c.set('user', null);
  await next();
});

// Health check
app.get('/api/health', (c) => c.json({ ok: true, timestamp: new Date().toISOString() }));

// Platform multi-tenant provisioning (no single-tenant resolution needed)
app.route('/api/platform', platformRoutes);

// Tenant resolution for all store-scoped API routes
app.use('/api/auth/*', resolveTenantMiddleware);
app.use('/api/storefront', resolveTenantMiddleware);
app.use('/api/products/*', resolveTenantMiddleware);
app.use('/api/vouchers/*', resolveTenantMiddleware);
app.use('/api/delivery/*', resolveTenantMiddleware);
app.use('/api/orders', resolveTenantMiddleware);
app.use('/api/orders/*', resolveTenantMiddleware);
app.use('/api/admin/*', resolveTenantMiddleware);

// Mount store-scoped API routes
app.route('/api/auth', authRoutes);
app.route('/api', storefrontRoutes);
app.route('/api/admin', adminOrderRoutes);
app.route('/api/admin', adminCatalogRoutes);
app.route('/api/admin', adminSettingsRoutes);

// Serve R2 uploaded media
app.route('/media', mediaRoutes);

// Fallback for unknown API routes
app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404));

// Serve frontend SPA assets via Cloudflare Workers Static Assets
app.all('*', async (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.text('Frontend assets not built yet. Run `npm run build`.', 404);
});

export default app;
