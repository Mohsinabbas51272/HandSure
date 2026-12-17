import { ensureSchema, execute, queryOne } from "./db";
import { classifyComplaint } from "./ai-classifier";
import { hashPassword } from "./auth";

declare global {
  var __handsureSeeded: Promise<void> | undefined;
}

async function runSeed(): Promise<void> {
  await ensureSchema();

  const userCount = await queryOne<{ c: string }>("SELECT COUNT(*) as c FROM users");
  if (Number(userCount?.c ?? 0) === 0) {
    const users = [
      ["Ayesha Tariq", "customer@handsure.pk", "+92 300 1122334", "customer", null, "Lahore"],
      ["Tariq Mahmood", "tech@handsure.pk", "+92 300 4128890", "technician", null, "Lahore"],
      ["HandSure Admin", "admin@handsure.pk", "+92 300 0000001", "admin", null, "Lahore"],
    ];
    for (const [name, email, phone, role, techId, city] of users) {
      await execute(
        `INSERT INTO users (name, email, phone, password_hash, role, technician_id, city)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (email) DO NOTHING`,
        [name, email, phone, hashPassword("123456"), role, techId, city]
      );
    }
  }

  const techCount = await queryOne<{ c: string }>("SELECT COUNT(*) as c FROM technicians");
  if (Number(techCount?.c ?? 0) > 0) return;

  const techs = [
    [
      "Tariq Mahmood", "+92 300 4128890", "AC Technician", "Lahore", "DHA Phase 5", 1.4,
      1, 1, 1, 8,
      "Inverter AC specialist (Dawlance, Gree, Haier). Gas refill, PCB diagnostics & master service.",
      "#059669", 4.9, 142, 318, 500, 900, "PKR",
      JSON.stringify(["AC Not Cooling / Gas Refill", "Split AC Master Service & Wash", "Inverter PCB / Compressor Check"]),
      "Elite", 5000, 0.07, 1,
    ],
    [
      "Kamran Ali", "+92 321 9845120", "AC Technician", "Lahore", "Gulberg III", 3.1,
      1, 1, 1, 5,
      "Fast same-day split & window AC servicing, copper piping, and leak pressure testing.",
      "#0284c7", 4.7, 89, 194, 450, 800, "PKR",
      JSON.stringify(["AC Not Cooling / Gas Refill", "Split AC Master Service & Wash", "AC Installation / Uninstallation"]),
      "Pro", 2500, 0.10, 1,
    ],
    [
      "Bilal Ahmed", "+92 333 2190445", "Electrician", "Karachi", "Clifton Block 5", 1.9,
      1, 1, 1, 9,
      "Licensed commercial & home electrician. UPS/Solar inverter wiring, DB boards & fault tracing.",
      "#d97706", 4.9, 176, 410, 400, 850, "PKR",
      JSON.stringify(["Breaker Trip / Short Circuit Fix", "UPS / Inverter Wiring & Setup", "Full Room Socket & Switchboard"]),
      "Elite", 5000, 0.07, 1,
    ],
    [
      "Usman Raza", "+92 345 6671234", "Plumber", "Islamabad", "F-10 Markaz", 2.2,
      1, 1, 1, 6,
      "PPRC piping, water motor/pump installation, geyser repair, and pressure-tested leak fixes.",
      "#2563eb", 4.8, 112, 265, 450, 750, "PKR",
      JSON.stringify(["Pipe Leakage / Tap Replacement", "Water Motor / Pump Repair", "Geyser Installation & Thermostat"]),
      "Pro", 2500, 0.10, 1,
    ],
    [
      "Sajid Hussain", "+92 301 5543210", "Carpenter", "Lahore", "Johar Town", 4.0,
      1, 1, 1, 7,
      "Modular kitchen hinges, wardrobe sliding tracks, door locks, and custom wood repairs.",
      "#9333ea", 4.6, 64, 148, 500, 800, "PKR",
      JSON.stringify(["Door Lock / Hinge Alignment", "Wardrobe / Kitchen Cabinet Repair", "Bed / Sofa Frame Reinforcement"]),
      "Pro", 2500, 0.10, 1,
    ],
    [
      "Farhan Siddiqui", "+92 312 7789012", "Appliance Repair", "Karachi", "DHA Phase 6", 2.7,
      1, 1, 1, 10,
      "Automatic washing machine, deep freezer, and inverter refrigerator repair specialist.",
      "#e11d48", 4.8, 98, 229, 600, 950, "PKR",
      JSON.stringify(["Refrigerator Cooling / Relay Fix", "Washing Machine Spin / Drain Fix", "Microwave / Oven Diagnostics"]),
      "Elite", 5000, 0.07, 1,
    ],
    [
      "Naveed Khan", "+971 50 4821903", "AC Technician", "Dubai", "Al Barsha", 2.1,
      1, 1, 1, 7,
      "International partner technician. Chiller & split AC maintenance, duct cleaning & thermostat fix.",
      "#0d9488", 4.9, 73, 180, 650, 1100, "PKR",
      JSON.stringify(["AC Not Cooling / Gas Refill", "Split AC Master Service & Wash"]),
      "Pro", 2500, 0.10, 1,
    ],
    [
      "Zeeshan Malik", "+92 302 8891122", "Painter", "Rawalpindi", "Bahria Town Phase 4", 3.5,
      0, 1, 0, 3,
      "Interior wall repainting, dampness treatment, and enamel door polishing.",
      "#4f46e5", 4.4, 21, 47, 400, 650, "PKR",
      JSON.stringify(["Single Room Repaint (Labor)", "Dampness / Seepage Wall Treatment"]),
      "Free", 0, 0.15, 1,
    ],
  ];

  for (const t of techs) {
    await execute(
      `INSERT INTO technicians (
        name, phone, category, city, area, distance_km,
        verified, cnic_verified, background_checked, experience_years,
        bio, avatar_color, rating_avg, review_count, completed_jobs,
        base_visit_fee, hourly_rate, currency, services_json,
        subscription_tier, subscription_fee, commission_rate, available, is_demo
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,1)`,
      t
    );
  }

  await execute(
    "UPDATE users SET technician_id = 1 WHERE email = 'tech@handsure.pk' AND technician_id IS NULL"
  );

  const today = new Date().toISOString().slice(0, 10);
  const sampleBookings = [
    [
      "KS-1041", "Ayesha Tariq", "+92 300 1122334", "Lahore", "House 42-B, Street 7, DHA Phase 5",
      1, "AC Technician", "AC Not Cooling / Gas Refill", "Same-Day", today, "02:00 PM - 04:00 PM",
      3400, 6400, 4900, 343, 4557, "In Progress", "1.5 Ton Gree Inverter throwing warm air.",
    ],
    [
      "KS-1042", "Hamza Sheikh", "+92 321 4455667", "Lahore", "Flat 12, Gulberg Galleria, Gulberg III",
      2, "AC Technician", "Split AC Master Service & Wash", "Standard", today, "04:00 PM - 06:00 PM",
      2250, 3250, 2750, 275, 2475, "On the Way", "2 units need seasonal service.",
    ],
    [
      "KS-1043", "Sanaullah Khan", "+92 333 9988776", "Karachi", "Plot 18-C, Clifton Block 5",
      3, "Electrician", "UPS / Inverter Wiring & Setup", "Standard", today, "10:00 AM - 12:00 PM",
      2400, 4900, 3650, 256, 3394, "Completed", "Installed 2kVA UPS changeover.",
    ],
    [
      "KS-1044", "Marium Javed", "+92 345 2233445", "Islamabad", "Street 14, F-10/2",
      4, "Plumber", "Water Motor / Pump Repair", "Emergency", today, "12:00 PM - 02:00 PM",
      2950, 5250, 4100, 410, 3690, "Pending", "Water motor not lifting water to rooftop tank.",
    ],
    [
      "KS-1045", "Omar Farooq", "+92 300 7766554", "Lahore", "Block H3, Johar Town",
      5, "Carpenter", "Door Lock / Hinge Alignment", "Standard", today, "06:00 PM - 08:00 PM",
      1400, 2700, 2050, 205, 1845, "Accepted", "Main entrance smart lock alignment.",
    ],
  ];

  for (const b of sampleBookings) {
    await execute(
      `INSERT INTO bookings (
        booking_code, customer_name, customer_phone, city, address,
        technician_id, category, service_type, urgency, scheduled_date, scheduled_slot,
        estimated_min, estimated_max, final_amount, commission_amount, technician_payout,
        status, notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
      ON CONFLICT (booking_code) DO NOTHING`,
      b
    );
  }

  const sampleReviews = [
    [3, 3, "Sanaullah Khan", 5, "Bilal arrived on time, fixed the UPS wiring neatly, and charged the exact estimated amount."],
    [null, 1, "Zainab Raza", 5, "Tariq diagnosed the R32 gas leak in 10 minutes. Very professional and clean work."],
    [null, 1, "Hassan Butt", 5, "Best AC technician in DHA. Upfront pricing was accurate."],
    [null, 4, "Nadia Qureshi", 5, "Usman fixed our geyser thermostat and pipe leak quickly."],
  ];

  for (const r of sampleReviews) {
    await execute(
      `INSERT INTO reviews (booking_id, technician_id, customer_name, rating, comment)
       VALUES ($1, $2, $3, $4, $5)`,
      r
    );
  }

  const sampleComplaints = [
    {
      code: "CMP-201",
      bookingCode: "KS-1038",
      customer: "Faisal Mehmood",
      tech: "Kamran Ali",
      desc: "Technician quoted 2800 PKR on the app but demanded 4800 PKR extra money after finishing the AC wash.",
      status: "Open",
    },
    {
      code: "CMP-202",
      bookingCode: "KS-1039",
      customer: "Hira Salman",
      tech: "Zeeshan Malik",
      desc: "Short circuit sparked near the main breaker and burned a wall socket. Urgent safety issue!",
      status: "Escalated",
    },
    {
      code: "CMP-203",
      bookingCode: "KS-1040",
      customer: "Adnan Qadir",
      tech: "Sajid Hussain",
      desc: "Technician was 2 hours late and did not arrive during the scheduled slot.",
      status: "Under Review",
    },
  ];

  for (const c of sampleComplaints) {
    const ai = classifyComplaint(c.desc);
    await execute(
      `INSERT INTO complaints (
        ticket_code, booking_code, customer_name, technician_name, description,
        ai_category, ai_severity, ai_confidence, ai_suggested_action, ai_routed_team, ai_keywords,
        status, resolution_notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'')
      ON CONFLICT (ticket_code) DO NOTHING`,
      [
        c.code,
        c.bookingCode,
        c.customer,
        c.tech,
        c.desc,
        ai.category,
        ai.severity,
        ai.confidence,
        ai.suggestedAction,
        ai.routedTeam,
        JSON.stringify(ai.keywords),
        c.status,
      ]
    );
  }
}

export async function ensureSeeded(): Promise<void> {
  if (!global.__handsureSeeded) {
    global.__handsureSeeded = runSeed().catch((err) => {
      global.__handsureSeeded = undefined;
      throw err;
    });
  }
  await global.__handsureSeeded;
}
