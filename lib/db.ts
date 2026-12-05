import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

/**
 * Resolved lazily, not at import time. Next.js loads route modules while
 * collecting page data at build time -- if this threw at the top level, a
 * missing DATABASE_URL would fail the whole build, before Vercel ever gets
 * to a request where the env var is actually available.
 */
/**
 * Vercel's Neon "Storage" integration prefixes every variable it injects
 * with the project name (to avoid collisions between multiple integrations)
 * instead of using the plain names -- so DATABASE_URL etc. can exist but be
 * empty while the real value sits under this prefixed key. Falling back to
 * any *_DATABASE_URL / *_POSTGRES_URL in the environment covers that case
 * without hardcoding one project's exact prefix.
 */
function prefixedFallback(suffix: string): string | undefined {
  const key = Object.keys(process.env).find(
    (k) => k !== suffix && k.endsWith(`_${suffix}`),
  );
  return key ? process.env[key] : undefined;
}

function client(): NeonQueryFunction<false, false> {
  const url =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    prefixedFallback("DATABASE_URL") ||
    prefixedFallback("POSTGRES_URL") ||
    prefixedFallback("POSTGRES_URL_NON_POOLING");

  if (!url) {
    throw new Error(
      "No database connection string. In Vercel: Storage -> create a Neon Postgres " +
        "database and connect it to this project (DATABASE_URL is injected for you), " +
        "then redeploy. Locally: put DATABASE_URL=... in .env.local",
    );
  }
  return neon(url);
}

let cached: NeonQueryFunction<false, false> | null = null;

export const sql: NeonQueryFunction<false, false> = ((...args: Parameters<NeonQueryFunction<false, false>>) => {
  cached ??= client();
  return cached(...args);
}) as NeonQueryFunction<false, false>;

/**
 * Creates the tables on first use. Cheap enough to await on every request
 * (CREATE TABLE IF NOT EXISTS), and memoised per serverless instance.
 */
let ready: Promise<void> | null = null;

export function ensureSchema(): Promise<void> {
  if (!ready) ready = migrate();
  return ready;
}

async function migrate() {
  await sql`
    CREATE TABLE IF NOT EXISTS readings (
      id         SERIAL PRIMARY KEY,
      kind       TEXT NOT NULL,
      taken_at   TEXT NOT NULL,
      v1         DOUBLE PRECISION,
      v2         DOUBLE PRECISION,
      v3         DOUBLE PRECISION,
      tag        TEXT,
      remarks    TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;
  await sql`CREATE INDEX IF NOT EXISTS readings_kind_time ON readings (kind, taken_at DESC)`;
  await sql`
    CREATE TABLE IF NOT EXISTS meds (
      id         SERIAL PRIMARY KEY,
      name       TEXT NOT NULL,
      dose       TEXT,
      slot_label TEXT NOT NULL,
      slot_time  TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date   TEXT,
      notes      TEXT,
      active     BOOLEAN NOT NULL DEFAULT true,
      sos        BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;
  await sql`ALTER TABLE meds ADD COLUMN IF NOT EXISTS sos BOOLEAN NOT NULL DEFAULT false`;
  await sql`
    CREATE TABLE IF NOT EXISTS doses (
      id        SERIAL PRIMARY KEY,
      med_id    INTEGER NOT NULL REFERENCES meds(id) ON DELETE CASCADE,
      dose_date TEXT NOT NULL,
      status    TEXT NOT NULL,
      marked_at TEXT NOT NULL,
      note      TEXT,
      UNIQUE (med_id, dose_date)
    )`;
  await sql`CREATE INDEX IF NOT EXISTS doses_date ON doses (dose_date)`;
  await sql`
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )`;

  // --- accounts: every reading, medicine and setting belongs to one user ---
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id            SERIAL PRIMARY KEY,
      username      TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL
    )`;
  // Rows logged before accounts existed have user_id NULL; the first account
  // created claims them (see signUp in app/login/page.tsx).
  await sql`ALTER TABLE readings ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE`;
  await sql`ALTER TABLE meds ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE`;
  await sql`CREATE INDEX IF NOT EXISTS readings_user_kind_time ON readings (user_id, kind, taken_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS meds_user ON meds (user_id)`;
  await sql`
    CREATE TABLE IF NOT EXISTS user_settings (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      key     TEXT NOT NULL,
      value   TEXT NOT NULL,
      PRIMARY KEY (user_id, key)
    )`;
}

export type Kind = "bp" | "sugar" | "spo2";

export type Reading = {
  id: number;
  kind: Kind;
  taken_at: string; // 'YYYY-MM-DD HH:MM' local wall clock
  v1: number | null;
  v2: number | null;
  v3: number | null;
  tag: string | null;
  remarks: string | null;
};

export type Med = {
  id: number;
  name: string;
  dose: string | null;
  slot_label: string;
  slot_time: string; // 'HH:MM'
  start_date: string; // 'YYYY-MM-DD'
  end_date: string | null;
  notes: string | null;
  active: boolean;
  sos: boolean;
};

export type Dose = {
  id: number;
  med_id: number;
  dose_date: string;
  status: "taken" | "skipped";
  marked_at: string;
  note: string | null;
};
