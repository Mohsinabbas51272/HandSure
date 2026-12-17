import { Pool, type QueryResultRow } from "pg";

declare global {
  var __handsurePool: Pool | undefined;
  var __handsureSchemaReady: Promise<void> | undefined;
}

export function getPool(): Pool {
  if (!global.__handsurePool) {
    const rawConnectionString = process.env.DATABASE_URL;
    if (!rawConnectionString) {
      throw new Error("DATABASE_URL environment variable is not set.");
    }
    // Strip sslmode from the URL so pg-connection-string does not override ssl: { rejectUnauthorized: false }
    let connectionString = rawConnectionString;
    try {
      const parsed = new URL(rawConnectionString);
      parsed.searchParams.delete("sslmode");
      connectionString = parsed.toString();
    } catch {
      // Fall back to raw string if URL parsing fails
    }
    global.__handsurePool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 20000,
    });
  }
  return global.__handsurePool;
}

async function initSchema(): Promise<void> {
  const pool = getPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS technicians (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      category TEXT NOT NULL,
      city TEXT NOT NULL,
      area TEXT NOT NULL,
      distance_km DOUBLE PRECISION NOT NULL DEFAULT 2.5,
      verified INTEGER NOT NULL DEFAULT 1,
      cnic_verified INTEGER NOT NULL DEFAULT 1,
      background_checked INTEGER NOT NULL DEFAULT 1,
      experience_years INTEGER NOT NULL DEFAULT 3,
      bio TEXT NOT NULL,
      avatar_color TEXT NOT NULL DEFAULT '#059669',
      rating_avg DOUBLE PRECISION NOT NULL DEFAULT 4.8,
      review_count INTEGER NOT NULL DEFAULT 0,
      completed_jobs INTEGER NOT NULL DEFAULT 0,
      base_visit_fee INTEGER NOT NULL DEFAULT 500,
      hourly_rate INTEGER NOT NULL DEFAULT 800,
      currency TEXT NOT NULL DEFAULT 'PKR',
      services_json TEXT NOT NULL DEFAULT '[]',
      subscription_tier TEXT NOT NULL DEFAULT 'Pro',
      subscription_fee INTEGER NOT NULL DEFAULT 2500,
      commission_rate DOUBLE PRECISION NOT NULL DEFAULT 0.10,
      available INTEGER NOT NULL DEFAULT 1,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      technician_id INTEGER REFERENCES technicians(id) ON DELETE SET NULL,
      city TEXT NOT NULL DEFAULT 'Lahore',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id SERIAL PRIMARY KEY,
      booking_code TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      city TEXT NOT NULL,
      address TEXT NOT NULL,
      technician_id INTEGER NOT NULL REFERENCES technicians(id) ON DELETE CASCADE,
      category TEXT NOT NULL,
      service_type TEXT NOT NULL,
      urgency TEXT NOT NULL DEFAULT 'Standard',
      scheduled_date TEXT NOT NULL,
      scheduled_slot TEXT NOT NULL,
      estimated_min INTEGER NOT NULL,
      estimated_max INTEGER NOT NULL,
      final_amount INTEGER NOT NULL,
      commission_amount INTEGER NOT NULL,
      technician_payout INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending',
      user_id INTEGER,
      payment_method TEXT NOT NULL DEFAULT 'Cash',
      payment_status TEXT NOT NULL DEFAULT 'Unpaid',
      payment_ref TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id SERIAL PRIMARY KEY,
      booking_id INTEGER,
      technician_id INTEGER NOT NULL REFERENCES technicians(id) ON DELETE CASCADE,
      customer_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS complaints (
      id SERIAL PRIMARY KEY,
      ticket_code TEXT NOT NULL UNIQUE,
      booking_code TEXT,
      customer_name TEXT NOT NULL,
      technician_name TEXT,
      description TEXT NOT NULL,
      ai_category TEXT NOT NULL,
      ai_severity TEXT NOT NULL,
      ai_confidence DOUBLE PRECISION NOT NULL,
      ai_suggested_action TEXT NOT NULL,
      ai_routed_team TEXT NOT NULL,
      ai_keywords TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'Open',
      user_id INTEGER,
      resolution_notes TEXT NOT NULL DEFAULT '',
      revisit_required INTEGER NOT NULL DEFAULT 0,
      revisit_status TEXT NOT NULL DEFAULT 'None',
      technician_notice TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

export async function ensureSchema(): Promise<void> {
  if (!global.__handsureSchemaReady) {
    global.__handsureSchemaReady = initSchema().catch((err) => {
      global.__handsureSchemaReady = undefined;
      throw err;
    });
  }
  await global.__handsureSchemaReady;
}

export async function queryAll<T extends QueryResultRow = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  await ensureSchema();
  const res = await getPool().query<T>(sql, params);
  return res.rows;
}

export async function queryOne<T extends QueryResultRow = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T | undefined> {
  const rows = await queryAll<T>(sql, params);
  return rows[0];
}

export async function execute(
  sql: string,
  params: unknown[] = []
): Promise<void> {
  await ensureSchema();
  await getPool().query(sql, params);
}
