"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Wrench, LogOut, RefreshCw } from "lucide-react";
import type { Booking, Complaint, Technician, User, UserRole } from "@/lib/types";
import CustomerView from "./CustomerView";
import TechnicianView from "./TechnicianView";
import AdminView from "./AdminView";

interface PortalShellProps {
  expectedRole: UserRole;
}

export default function PortalShell({ expectedRole }: PortalShellProps) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [customerSubTab, setCustomerSubTab] = useState<
    "discover" | "jobs" | "complaints"
  >("discover");

  const loadData = useCallback(async () => {
    const scopeParam = expectedRole === "admin" ? "?scope=registered" : "?scope=me";
    const [techRes, bookRes, compRes] = await Promise.all([
      fetch("/api/technicians?registeredOnly=true"),
      fetch(`/api/bookings${scopeParam}`),
      fetch(`/api/complaints${scopeParam}`),
    ]);
    const [techData, bookData, compData] = await Promise.all([
      techRes.json(),
      bookRes.json(),
      compRes.json(),
    ]);
    setTechnicians(techData.technicians || []);
    setBookings(bookData.bookings || []);
    setComplaints(compData.complaints || []);
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (!d.user) {
          router.replace("/auth");
          return;
        }
        setUser(d.user);
        setAuthChecked(true);
        loadData();
      });
  }, [router, loadData]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/auth");
  }

  if (!authChecked || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading your {expectedRole} dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              href="/"
              className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0"
            >
              <Wrench className="w-5 h-5" />
            </Link>
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span className="font-bold text-base sm:text-lg text-slate-900 truncate">
                HandSure
              </span>
              <span className="text-[10px] sm:text-[11px] font-bold uppercase bg-slate-100 text-slate-700 px-1.5 sm:px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                {expectedRole} Portal
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-slate-600">
              Signed in as <strong>{user.name}</strong>
            </span>
            <button
              onClick={loadData}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden xs:inline sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {expectedRole === "customer" && (
          <CustomerView
            technicians={technicians}
            bookings={bookings}
            complaints={complaints}
            currentUser={user}
            subTab={customerSubTab}
            onSubTabChange={setCustomerSubTab}
            onRefresh={loadData}
          />
        )}
        {expectedRole === "technician" && (
          <TechnicianView
            technicians={technicians}
            bookings={bookings}
            complaints={complaints}
            defaultTechId={user.technician_id ?? undefined}
            isPortalMode={true}
            onRefresh={loadData}
          />
        )}
        {expectedRole === "admin" && (
          <AdminView
            technicians={technicians}
            bookings={bookings}
            complaints={complaints}
            onRefresh={loadData}
          />
        )}
      </main>
    </div>
  );
}
