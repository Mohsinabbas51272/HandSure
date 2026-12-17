import Link from "next/link";
import {
  Wrench,
  ShieldCheck,
  MapPin,
  Calculator,
  Activity,
  Bot,
  Star,
  Wallet,
  Play,
  LogIn,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Verified Technician Profiles",
    desc: "CNIC-verified, background-checked electricians, plumbers, AC technicians & carpenters.",
  },
  {
    icon: MapPin,
    title: "Country, City & Near/Far Tracking",
    desc: "Pakistan + International cities with real-time distance badges (Near, Medium, Far).",
  },
  {
    icon: Calculator,
    title: "Upfront Price Estimate",
    desc: "Transparent visit fee + labor range calculated before you confirm your booking.",
  },
  {
    icon: Activity,
    title: "Live Job Status",
    desc: "5-step live progress tracker from Pending to Accepted, On the Way, In Progress & Completed.",
  },
  {
    icon: Bot,
    title: "AI Complaint Classification",
    desc: "Auto-detects issue category, severity, and routes disputes with technician revisit notices.",
  },
  {
    icon: Wallet,
    title: "Commission + Subscription Model",
    desc: "Per-booking commission (7%–15%) paired with Pro & Elite technician monthly plans.",
  },
];

export default function PortfolioHomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight">HandSure</span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                Pakistan + International
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/demo"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-800"
            >
              <Play className="w-3.5 h-3.5 text-emerald-600" />
              Live Demo
            </Link>
            <Link
              href="/auth"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In / Register
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-800 to-teal-900 text-white p-6 sm:p-12 shadow-xl">
            <div className="max-w-3xl space-y-5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full">
                Product Portfolio • Local Service Management Platform
              </span>
              <h1 className="text-3xl sm:text-5xl font-bold leading-tight">
                Trusted Home Services for Pakistan &amp; International Cities
              </h1>
              <p className="text-sm sm:text-lg text-emerald-100 leading-relaxed">
                Finding reliable electricians, plumbers, AC technicians, and carpenters—verifying their credentials, getting fair upfront pricing, and tracking job progress—is a major challenge. <strong>HandSure</strong> connects customers with verified technicians, transparent estimates, live job tracking, and AI-powered dispute resolution.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/demo"
                  className="inline-flex items-center gap-2 rounded-xl bg-white text-emerald-900 hover:bg-emerald-50 px-5 py-3 text-sm font-bold shadow-sm transition"
                >
                  <Play className="w-4 h-4 fill-emerald-700 text-emerald-700" />
                  Launch Interactive Demo
                </Link>
                <Link
                  href="/auth"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 border border-emerald-400 text-white px-5 py-3 text-sm font-bold transition"
                >
                  Sign In / Register
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Dedicated Role Portals */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
          <h2 className="text-xl sm:text-2xl font-bold mb-4">
            Separate Role-Based Dashboards
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              href="/auth"
              className="rounded-2xl bg-white border border-slate-200 p-5 hover:shadow-md transition space-y-2"
            >
              <span className="text-xs font-bold uppercase text-emerald-700">Customer Portal</span>
              <h3 className="font-bold text-base">Book, Track &amp; Complaint Tracking</h3>
              <p className="text-xs text-slate-600">
                Search nearby verified pros, lock upfront estimates, track live job status, rate technicians, and track your complaint resolution.
              </p>
            </Link>

            <Link
              href="/auth"
              className="rounded-2xl bg-white border border-slate-200 p-5 hover:shadow-md transition space-y-2"
            >
              <span className="text-xs font-bold uppercase text-sky-700">Technician Portal</span>
              <h3 className="font-bold text-base">Earnings, Jobs &amp; Revisit Alerts</h3>
              <p className="text-xs text-slate-600">
                Manage assigned jobs, update live status, view net payouts &amp; commission, upgrade plans, and respond to quality revisit requests.
              </p>
            </Link>

            <Link
              href="/auth"
              className="rounded-2xl bg-white border border-slate-200 p-5 hover:shadow-md transition space-y-2"
            >
              <span className="text-xs font-bold uppercase text-indigo-700">Admin &amp; AI Ops</span>
              <h3 className="font-bold text-base">AI Triage &amp; Revisit Enforcement</h3>
              <p className="text-xs text-slate-600">
                See who filed a complaint against whom, review AI classification, and order technicians to revisit when work quality falls short.
              </p>
            </Link>
          </div>
        </section>

        {/* Features Grid */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
          <h2 className="text-xl sm:text-2xl font-bold mb-4">Platform Capabilities</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-sm sm:text-base">{f.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Example Use Case */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                Real-World Flow Example
              </div>
              <p className="text-sm text-slate-700">
                <strong>Air conditioner broken?</strong> Open the app → Filter by Country, City &amp; nearby technicians → Lock an upfront price estimate → Track live job status → Get protected by AI-powered complaint triage and a technician revisit guarantee.
              </p>
            </div>
            <Link
              href="/demo"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 text-xs sm:text-sm font-semibold shrink-0"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Try Demo Now
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
