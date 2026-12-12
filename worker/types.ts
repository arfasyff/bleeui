import type { DrizzleD1Database } from 'drizzle-orm/d1';
import type * as schema from './db/schema';
import type { StoreRow } from './db/schema';

export type StaffRole = 'owner' | 'manager' | 'staff';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  storeId: string;
}

export interface Env {
  DB: D1Database;
  MEDIA: R2Bucket;
  ASSETS?: Fetcher;
  DEFAULT_STORE_SLUG?: string;
  MULTI_TENANT?: string;
  TIMEZONE_OFFSET_MINUTES?: string;
  PLATFORM_ADMIN_KEY?: string;
  BASE_DOMAIN?: string;
}

export interface AppVariables {
  db: DrizzleD1Database<typeof schema>;
  store: StoreRow;
  user: AuthUser | null;
}

export type AppContextEnv = {
  Bindings: Env;
  Variables: AppVariables;
};
