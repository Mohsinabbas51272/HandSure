"use client";

import { useState, useMemo } from "react";
import { Bot, ShieldCheck, DollarSign, Users, UserPlus } from "lucide-react";
import type { Booking, Complaint, Technician } from "@/lib/types";
import RegisterTechModal from "./RegisterTechModal";

interface AdminViewProps {
  technicians: Technician[];
  bookings: Booking[];
  complaints: Complaint[];
  onRefresh: () => void;
}

const SEVERITY_BADGE: Record<string, string> = {
  Critical: "bg-rose-100 text-rose-800",
  High: "bg-amber-100 text-amber-800",
  Medium: "bg-sky-100 text-sky-800",
  Low: "bg-slate-100 text-slate-700",
};

export default function AdminView({
  technicians,
  bookings,
  complaints,
  onRefresh,
}: AdminViewProps) {
  const [sandboxText, setSandboxText] = useState("");
  const [sandboxLoading, setSandboxLoading] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [noteDrafts, setNoteDrafts] = useState<Record<number, string>>({});

  const metrics = useMemo(() => {
    const completed = bookings.filter((b) => b.status === "Completed");
    const commissionRev = completed.reduce((s, b) => s + b.commission_amount, 0);
    const subscriptionMrr = technicians.reduce((s, t) => s + t.subscription_fee, 0);
    const verifiedCount = technicians.filter((t) => t.verified === 1).length;
    const escrowHeld = bookings
      .filter((b) => b.payment_status === "Escrow Held")
      .reduce((s, b) => s + b.final_amount, 0);
    const paidTotal = bookings
      .filter(
        (b) => b.payment_status === "Paid" || b.payment_status === "Released to Tech"
      )
      .reduce((s, b) => s + b.final_amount, 0);
    return {
      totalPlatformRev: commissionRev + subscriptionMrr,
      commissionRev,
      verifiedCount,
      escrowHeld,
      paidTotal,
    };
  }, [bookings, technicians]);

  async function handleSandboxClassify(e: React.FormEvent) {
    e.preventDefault();
    if (sandboxText.trim().length < 5) return;
    setSandboxLoading(true);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: "Customer",
          description: sandboxText.trim(),
        }),
      });
      if (res.ok) {
        setSandboxText("");
        onRefresh();
      }
    } finally {
      setSandboxLoading(false);
    }
  }

  async function updateComplaintStatus(id: number, status: Complaint["status"]) {
    await fetch(`/api/complaints/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    onRefresh();
  }

  async function orderTechnicianRevisit(c: Complaint) {
    const notice =
      noteDrafts[c.id]?.trim() ||
      "Aap ne kaam sahi nahi kiya — please revisit the customer free of charge.";
    await fetch(`/api/complaints/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "Revisit Requested",
        revisit_required: 1,
        revisit_status: "Requested",
        technician_notice: notice,
        resolution_notes: notice,
      }),
    });
    onRefresh();
  }

  async function saveResolutionNote(c: Complaint) {
    const note = noteDrafts[c.id]?.trim();
    if (!note) return;
    await fetch(`/api/complaints/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resolution_notes: note }),
    });
    onRefresh();
  }

  async function toggleTechVerify(tech: Technician) {
    await fetch(`/api/technicians/${tech.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        verified: tech.verified === 1 ? 0 : 1,
        background_checked: 1,
      }),
    });
    onRefresh();
  }

  return (
    <div className="space-y-5">
      {/* 3 Simple Metrics */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-500 mb-1">
            <span>Platform Rev</span>
            <DollarSign className="w-4 h-4 text-emerald-600 hidden sm:block" />
          </div>
          <div className="text-base sm:text-2xl font-bold text-slate-900">
            {metrics.totalPlatformRev.toLocaleString()}
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500">
            Escrow: {metrics.escrowHeld.toLocaleString()} • Paid: {metrics.paidTotal.toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-500 mb-1">
            <span>Open Issues</span>
            <Bot className="w-4 h-4 text-indigo-600 hidden sm:block" />
          </div>
          <div className="text-base sm:text-2xl font-bold text-slate-900">
            {complaints.filter((c) => c.status !== "Resolved").length}
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500">AI classified</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-500 mb-1">
            <span>Verified</span>
            <Users className="w-4 h-4 text-sky-600 hidden sm:block" />
          </div>
          <div className="text-base sm:text-2xl font-bold text-slate-900">
            {metrics.verifiedCount}/{technicians.length}
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500">Technicians</p>
        </div>
      </div>

      {/* AI Complaint Triage */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3.5">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">
            AI Complaint Classifier
          </h3>
        </div>

        <form onSubmit={handleSandboxClassify} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={sandboxText}
            onChange={(e) => setSandboxText(e.target.value)}
            placeholder="Type any complaint to test AI classification..."
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:bg-white focus:border-indigo-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sandboxLoading}
            className="rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-4 py-2 text-xs font-semibold shrink-0"
          >
            {sandboxLoading ? "Analyzing..." : "Analyze & Add"}
          </button>
        </form>

        <div className="space-y-2.5">
          {complaints.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-mono text-xs font-bold text-slate-700">
                    {c.ticket_code}
                  </span>
                  <span className="text-xs font-semibold bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded-full">
                    {c.ai_category}
                  </span>
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      SEVERITY_BADGE[c.ai_severity] ?? SEVERITY_BADGE.Medium
                    }`}
                  >
                    {c.ai_severity}
                  </span>
                </div>

                <select
                  value={c.status}
                  onChange={(e) =>
                    updateComplaintStatus(c.id, e.target.value as Complaint["status"])
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold"
                >
                  <option value="Open">Open</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Revisit Requested">Revisit Requested</option>
                  <option value="Escalated">Escalated</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>

              {/* Who complained against whom */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs bg-white border border-slate-200 rounded-lg px-3 py-2">
                <span>
                  <strong className="text-slate-500">Complainant (Customer):</strong>{" "}
                  <span className="font-semibold text-slate-900">{c.customer_name}</span>
                </span>
                <span>
                  <strong className="text-slate-500">Against (Technician):</strong>{" "}
                  <span className="font-semibold text-rose-700">
                    {c.technician_name || "Unassigned"}
                  </span>
                </span>
                {c.booking_code && (
                  <span>
                    <strong className="text-slate-500">Booking:</strong>{" "}
                    <span className="font-mono font-semibold text-slate-800">
                      {c.booking_code}
                    </span>
                  </span>
                )}
              </div>

              <p className="text-sm text-slate-800">{c.description}</p>
              <p className="text-xs text-slate-500">
                Team: <strong className="text-slate-700">{c.ai_routed_team}</strong> •{" "}
                {c.ai_suggested_action}
              </p>

              {c.revisit_required === 1 && (
                <div className="text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-3 py-1.5">
                  <strong>Revisit Status:</strong> {c.revisit_status} — {c.technician_notice}
                </div>
              )}

              {/* Admin Note + Order Revisit Controls */}
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  type="text"
                  placeholder={
                    c.resolution_notes ||
                    "Message for customer / tech (e.g. Aap ne kaam sahi nahi kiya, revisit karein)"
                  }
                  value={noteDrafts[c.id] ?? ""}
                  onChange={(e) =>
                    setNoteDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                  }
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-indigo-600 focus:outline-none"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => saveResolutionNote(c)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700"
                  >
                    Save Update
                  </button>
                  {c.technician_name && (
                    <button
                      type="button"
                      onClick={() => orderTechnicianRevisit(c)}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
                    >
                      Order Revisit
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Technician Verification */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">Verify Technicians</h3>
          <button
            onClick={() => setShowRegister(true)}
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-semibold"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Tech
          </button>
        </div>
        <div className="divide-y divide-slate-100">
          {technicians.map((t) => (
            <div
              key={t.id}
              className="py-2.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-sm text-slate-900 truncate">
                    {t.name}
                  </span>
                  {t.verified === 1 && (
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-slate-500 truncate">
                  {t.category} • {t.city}
                </p>
              </div>
              <button
                onClick={() => toggleTechVerify(t)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 ${
                  t.verified === 1
                    ? "bg-slate-100 text-slate-700"
                    : "bg-emerald-600 text-white"
                }`}
              >
                {t.verified === 1 ? "Verified" : "Approve"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {showRegister && (
        <RegisterTechModal
          onClose={() => setShowRegister(false)}
          onRegistered={() => {
            setShowRegister(false);
            onRefresh();
          }}
        />
      )}
    </div>
  );
}
