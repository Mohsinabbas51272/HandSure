"use client";

import { useState, useMemo } from "react";
import { Wallet, Briefcase, ArrowRight, ShieldCheck, MapPin, UserPlus, AlertTriangle } from "lucide-react";
import type { Booking, BookingStatus, Complaint, SubscriptionTier, Technician } from "@/lib/types";
import RegisterTechModal from "./RegisterTechModal";

interface TechnicianViewProps {
  technicians: Technician[];
  bookings: Booking[];
  complaints?: Complaint[];
  defaultTechId?: number;
  isPortalMode?: boolean;
  onRefresh: () => void;
}

const NEXT_STATUS: Partial<Record<BookingStatus, { next: BookingStatus; label: string }>> = {
  Pending: { next: "Accepted", label: "Accept Job" },
  Accepted: { next: "On the Way", label: "On the Way" },
  "On the Way": { next: "In Progress", label: "Start Work" },
  "In Progress": { next: "Completed", label: "Complete Job" },
};

export default function TechnicianView({
  technicians,
  bookings,
  complaints = [],
  defaultTechId,
  isPortalMode = false,
  onRefresh,
}: TechnicianViewProps) {
  const [selectedTechId, setSelectedTechId] = useState<number>(
    defaultTechId ?? technicians[0]?.id ?? 1
  );
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [showRegister, setShowRegister] = useState(false);

  const activeTech = useMemo(
    () => technicians.find((t) => t.id === selectedTechId) ?? technicians[0],
    [technicians, selectedTechId]
  );

  const techBookings = useMemo(
    () => bookings.filter((b) => b.technician_id === activeTech?.id),
    [bookings, activeTech]
  );

  const techRevisits = useMemo(
    () =>
      complaints.filter(
        (c) =>
          c.revisit_required === 1 &&
          c.technician_name?.toLowerCase() === activeTech?.name.toLowerCase()
      ),
    [complaints, activeTech]
  );

  async function updateRevisitStatus(
    complaintId: number,
    revisitStatus: "Scheduled" | "Completed"
  ) {
    await fetch(`/api/complaints/${complaintId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        revisit_status: revisitStatus,
        status: revisitStatus === "Completed" ? "Resolved" : "Revisit Requested",
      }),
    });
    onRefresh();
  }

  const stats = useMemo(() => {
    const completed = techBookings.filter((b) => b.status === "Completed");
    const active = techBookings.filter(
      (b) => b.status !== "Completed" && b.status !== "Cancelled"
    );
    const net = completed.reduce((acc, b) => acc + b.technician_payout, 0);
    return {
      completedCount: completed.length,
      activeCount: active.length,
      net,
    };
  }, [techBookings]);

  async function updateJobStatus(bookingId: number, status: BookingStatus) {
    setUpdatingId(bookingId);
    try {
      await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      onRefresh();
    } finally {
      setUpdatingId(null);
    }
  }

  async function changePlan(tier: SubscriptionTier) {
    if (!activeTech) return;
    await fetch(`/api/technicians/${activeTech.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscription_tier: tier }),
    });
    onRefresh();
  }

  if (!activeTech) return null;

  return (
    <div className="space-y-4">
      {/* Simple Profile & Plan Header */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold shrink-0"
            style={{ backgroundColor: activeTech.avatar_color }}
          >
            {activeTech.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="font-bold text-slate-900">{activeTech.name}</h2>
              {activeTech.verified === 1 && (
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              )}
            </div>
            <p className="text-xs text-slate-500">
              {activeTech.category} • {activeTech.city}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
          {!isPortalMode && (
            <select
              value={activeTech.id}
              onChange={(e) => setSelectedTechId(Number(e.target.value))}
              className="w-full sm:w-auto rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800"
            >
              {technicians.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={activeTech.subscription_tier}
            onChange={(e) => changePlan(e.target.value as SubscriptionTier)}
            className="w-full sm:w-auto rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-emerald-800"
          >
            <option value="Free">Free Plan (15% fee)</option>
            <option value="Pro">Pro Plan (10% fee)</option>
            <option value="Elite">Elite Plan (7% fee)</option>
          </select>

          {!isPortalMode && (
            <button
              onClick={() => setShowRegister(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3 py-2 text-xs font-semibold"
            >
              <UserPlus className="w-3.5 h-3.5" />
              New Tech
            </button>
          )}
        </div>
      </div>

      {/* 2 Simple Summary Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 sm:p-4 min-w-0">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span className="truncate">Total Earnings</span>
            <Wallet className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <div className="text-lg sm:text-2xl font-bold text-slate-900 truncate">
            {stats.net.toLocaleString()} <span className="text-xs font-normal">PKR</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {stats.completedCount} completed jobs
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 sm:p-4 min-w-0">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span className="truncate">Active Jobs</span>
            <Briefcase className="w-4 h-4 text-sky-600 shrink-0" />
          </div>
          <div className="text-lg sm:text-2xl font-bold text-slate-900">
            {stats.activeCount}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {Math.round(activeTech.commission_rate * 100)}% commission rate
          </p>
        </div>
      </div>

      {/* Quality / Revisit Alerts from Admin */}
      {techRevisits.length > 0 && (
        <div className="space-y-2.5">
          {techRevisits.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl bg-amber-50 border border-amber-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-700" />
                  <span className="text-xs font-bold text-amber-900">
                    Revisit Required ({c.ticket_code}) • Status: {c.revisit_status}
                  </span>
                </div>
                <p className="text-sm font-medium text-amber-950">
                  {c.technician_notice || "Aap ne kaam sahi nahi kiya — please revisit the customer."}
                </p>
                <p className="text-xs text-amber-800">
                  Customer: {c.customer_name} • Issue: {c.description}
                </p>
              </div>
              {c.revisit_status !== "Completed" && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {c.revisit_status !== "Scheduled" && (
                    <button
                      onClick={() => updateRevisitStatus(c.id, "Scheduled")}
                      className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
                    >
                      Schedule Revisit
                    </button>
                  )}
                  <button
                    onClick={() => updateRevisitStatus(c.id, "Completed")}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    Mark Revisit Done
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Jobs List */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900">Your Jobs</h3>
        {techBookings.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
            No jobs assigned yet.
          </div>
        ) : (
          techBookings.map((b) => {
            const action = NEXT_STATUS[b.status];
            return (
              <div
                key={b.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold bg-slate-100 px-2 py-0.5 rounded">
                      {b.booking_code}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">
                      {b.service_type}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 font-semibold">
                      {b.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    {b.customer_name} • {b.scheduled_date} ({b.scheduled_slot})
                  </p>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    {b.address}, {b.city}
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                  <div className="text-left sm:text-right">
                    <span className="text-sm font-bold text-emerald-700 block">
                      +{b.technician_payout.toLocaleString()} PKR
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {b.payment_method || "Cash"} • {b.payment_status || "Unpaid"}
                    </span>
                  </div>
                  {action && (
                    <button
                      disabled={updatingId === b.id}
                      onClick={() => updateJobStatus(b.id, action.next)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-4 py-2 text-xs font-semibold"
                    >
                      {updatingId === b.id ? "Updating..." : action.label}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {showRegister && (
        <RegisterTechModal
          onClose={() => setShowRegister(false)}
          onRegistered={(tech) => {
            setShowRegister(false);
            setSelectedTechId(tech.id);
            onRefresh();
          }}
        />
      )}
    </div>
  );
}
