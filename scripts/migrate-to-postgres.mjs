import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import pg from "pg";

const { Pool } = pg;

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("Missing DATABASE_URL in .env.local or environment.");
  process.exit(1);
}

const sqlitePath = path.join(process.cwd(), "data", "kaamsetu.db");
if (!fs.existsSync(sqlitePath)) {
  console.error("SQLite database not found at:", sqlitePath);
  process.exit(1);
}

const sqlite = new DatabaseSync(sqlitePath);
const parsedDbUrl = new URL(DATABASE_URL);
parsedDbUrl.searchParams.delete("sslmode");
const pool = new Pool({
  connectionString: parsedDbUrl.toString(),
  ssl: { rejectUnauthorized: false },
});

async function main() {
  console.log("1. Creating tables in Supabase PostgreSQL...");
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

  console.log("2. Migrating technicians...");
  const techs = sqlite.prepare("SELECT * FROM technicians ORDER BY id ASC").all();
  for (const t of techs) {
    await pool.query(
      `INSERT INTO technicians (
        id, name, phone, category, city, area, distance_km,
        verified, cnic_verified, background_checked, experience_years,
        bio, avatar_color, rating_avg, review_count, completed_jobs,
        base_visit_fee, hourly_rate, currency, services_json,
        subscription_tier, subscription_fee, commission_rate, available, is_demo
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25)
      ON CONFLICT (id) DO NOTHING`,
      [
        t.id, t.name, t.phone, t.category, t.city, t.area, t.distance_km,
        t.verified, t.cnic_verified, t.background_checked, t.experience_years,
        t.bio, t.avatar_color, t.rating_avg, t.review_count, t.completed_jobs,
        t.base_visit_fee, t.hourly_rate, t.currency, t.services_json,
        t.subscription_tier, t.subscription_fee, t.commission_rate, t.available, t.is_demo ?? 0,
      ]
    );
  }

  console.log("3. Migrating users...");
  const users = sqlite.prepare("SELECT * FROM users ORDER BY id ASC").all();
  for (const u of users) {
    await pool.query(
      `INSERT INTO users (id, name, email, phone, password_hash, role, technician_id, city)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (email) DO NOTHING`,
      [u.id, u.name, u.email, u.phone, u.password_hash, u.role, u.technician_id, u.city]
    );
  }

  console.log("4. Migrating bookings...");
  const bookings = sqlite.prepare("SELECT * FROM bookings ORDER BY id ASC").all();
  for (const b of bookings) {
    await pool.query(
      `INSERT INTO bookings (
        id, booking_code, customer_name, customer_phone, city, address,
        technician_id, category, service_type, urgency, scheduled_date, scheduled_slot,
        estimated_min, estimated_max, final_amount, commission_amount, technician_payout,
        status, user_id, payment_method, payment_status, payment_ref, notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)
      ON CONFLICT (booking_code) DO NOTHING`,
      [
        b.id, b.booking_code, b.customer_name, b.customer_phone, b.city, b.address,
        b.technician_id, b.category, b.service_type, b.urgency, b.scheduled_date, b.scheduled_slot,
        b.estimated_min, b.estimated_max, b.final_amount, b.commission_amount, b.technician_payout,
        b.status, b.user_id ?? null, b.payment_method ?? "Cash", b.payment_status ?? "Unpaid",
        b.payment_ref ?? "", b.notes ?? "",
      ]
    );
  }

  console.log("5. Migrating reviews...");
  const reviews = sqlite.prepare("SELECT * FROM reviews ORDER BY id ASC").all();
  for (const r of reviews) {
    await pool.query(
      `INSERT INTO reviews (id, booking_id, technician_id, customer_name, rating, comment)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (id) DO NOTHING`,
      [r.id, r.booking_id, r.technician_id, r.customer_name, r.rating, r.comment]
    );
  }

  console.log("6. Migrating complaints...");
  const complaints = sqlite.prepare("SELECT * FROM complaints ORDER BY id ASC").all();
  for (const c of complaints) {
    await pool.query(
      `INSERT INTO complaints (
        id, ticket_code, booking_code, customer_name, technician_name, description,
        ai_category, ai_severity, ai_confidence, ai_suggested_action, ai_routed_team, ai_keywords,
        status, user_id, resolution_notes, revisit_required, revisit_status, technician_notice
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
      ON CONFLICT (ticket_code) DO NOTHING`,
      [
        c.id, c.ticket_code, c.booking_code, c.customer_name, c.technician_name, c.description,
        c.ai_category, c.ai_severity, c.ai_confidence, c.ai_suggested_action, c.ai_routed_team, c.ai_keywords,
        c.status, c.user_id ?? null, c.resolution_notes ?? "", c.revisit_required ?? 0,
        c.revisit_status ?? "None", c.technician_notice ?? "",
      ]
    );
  }

  console.log("7. Syncing PostgreSQL SERIAL sequences...");
  for (const tbl of ["technicians", "users", "bookings", "reviews", "complaints"]) {
    await pool.query(
      `SELECT setval(pg_get_serial_sequence('${tbl}', 'id'), COALESCE((SELECT MAX(id) FROM ${tbl}), 1), true)`
    );
  }

  console.log(
    `Migration complete! Migrated ${techs.length} technicians, ${users.length} users, ${bookings.length} bookings, ${reviews.length} reviews, ${complaints.length} complaints.`
  );
  await pool.end();
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
