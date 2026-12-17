"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Wrench,
  Search,
  ClipboardList,
  Briefcase,
  RefreshCw,
} from "lucide-react";
import type { Booking, Complaint, Technician } from "@/lib/types";
import CustomerView from "./CustomerView";
import TechnicianView from "./TechnicianView";

type RoleTab = "customer" | "technician";

export default function KaamSetuApp() {
  const [role, setRole] = useState<RoleTab>("customer");
  const [customerSubTab, setCustomerSubTab] = useState<"discover" | "jobs" | "complaints">("discover");

  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    try {
      const [techRes, bookRes, compRes] = await Promise.all([
        fetch("/api/technicians"),
        fetch("/api/bookings"),
        fetch("/api/complaints"),
      ]);
      const [techData, bookData, compData] = await Promise.all([
        techRes.json(),
        bookRes.json(),
        compRes.json(),
      ]);
      setTechnicians(techData.technicians || []);
      setBookings(bookData.bookings || []);
      setComplaints(compData.complaints || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 pb-20 md:pb-8">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-base sm:text-lg tracking-tight text-slate-900">
                HandSure
              </span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                Pakistan + International
              </span>
            </div>
          </div>

          {/* Desktop Role Switcher */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setRole("customer")}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                role === "customer"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Customer App
            </button>
            <button
              onClick={() => setRole("technician")}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                role === "technician"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Technician Dashboard
            </button>
          </nav>

          {/* Refresh Button */}
          <button
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 px-2.5 py-1.5 rounded-lg hover:bg-slate-100"
            title="Refresh live data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Sync</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {loading && technicians.length === 0 ? (
          <div className="py-20 text-center text-sm text-slate-500">
            Loading HandSure platform...
          </div>
        ) : role === "customer" ? (
          <CustomerView
            technicians={technicians}
            bookings={bookings}
            complaints={complaints}
            subTab={customerSubTab}
            onSubTabChange={setCustomerSubTab}
            onRefresh={loadAll}
          />
        ) : (
          <TechnicianView
            technicians={technicians}
            bookings={bookings}
            complaints={complaints}
            onRefresh={loadAll}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 grid grid-cols-3 h-16 px-1">
        <button
          onClick={() => {
            setRole("customer");
            setCustomerSubTab("discover");
          }}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
            role === "customer" && customerSubTab === "discover"
              ? "text-emerald-700"
              : "text-slate-500"
          }`}
        >
          <Search className="w-5 h-5" />
          <span>Book</span>
        </button>

        <button
          onClick={() => {
            setRole("customer");
            setCustomerSubTab("jobs");
          }}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
            role === "customer" && customerSubTab === "jobs"
              ? "text-emerald-700"
              : "text-slate-500"
          }`}
        >
          <ClipboardList className="w-5 h-5" />
          <span>Live Jobs</span>
        </button>

        <button
          onClick={() => setRole("technician")}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
            role === "technician" ? "text-emerald-700" : "text-slate-500"
          }`}
        >
          <Briefcase className="w-5 h-5" />
          <span>Tech Pro</span>
        </button>
      </nav>
    </div>
  );
}
