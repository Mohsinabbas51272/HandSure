"use client";

import { useState } from "react";
import { X, Bot, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Booking, Complaint } from "@/lib/types";

interface ComplaintModalProps {
  booking?: Booking | null;
  onClose: () => void;
  onCreated: (complaint: Complaint) => void;
}

export default function ComplaintModal({
  booking,
  onClose,
  onCreated,
}: ComplaintModalProps) {
  const [customerName, setCustomerName] = useState(booking?.customer_name || "");
  const [technicianName, setTechnicianName] = useState(booking?.technician_name || "");
  const [bookingCode, setBookingCode] = useState(booking?.booking_code || "");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Complaint | null>(null);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (description.trim().length < 5) {
      setError("Please describe the issue in at least a few words.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_code: bookingCode.trim() || null,
          customer_name: customerName.trim() || "Customer",
          technician_name: technicianName.trim() || null,
          description: description.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit complaint");
      setResult(data.complaint);
      onCreated(data.complaint);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200">
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-6 py-4 bg-white border-b border-slate-100">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <h3 className="font-semibold text-slate-900">
              File Dispute / Complaint
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close complaint modal"
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6">
          {result ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-xl bg-emerald-50 border border-emerald-200 p-4">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-emerald-950">
                    Ticket {result.ticket_code} Logged & AI-Classified
                  </h4>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    Our AI triage engine has automatically categorized and routed your complaint.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-sm">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
                  <Bot className="w-4 h-4" /> AI Classification Result
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block">Category</span>
                    <span className="font-semibold text-slate-900">{result.ai_category}</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block">Severity</span>
                    <span className="font-semibold text-slate-900">{result.ai_severity}</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block">Routed Team</span>
                    <span className="font-semibold text-slate-900">{result.ai_routed_team}</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block">Confidence</span>
                    <span className="font-semibold text-slate-900">
                      {Math.round(result.ai_confidence * 100)}%
                    </span>
                  </div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 text-xs">
                  <span className="text-slate-500 block mb-0.5">Recommended Resolution</span>
                  <span className="text-slate-800">{result.ai_suggested_action}</span>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-full rounded-xl bg-slate-900 text-white py-2.5 text-sm font-semibold"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Ayesha Tariq"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Booking Code (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. KS-1041"
                    value={bookingCode}
                    onChange={(e) => setBookingCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Technician Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Kamran Ali"
                  value={technicianName}
                  onChange={(e) => setTechnicianName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Describe Your Issue
                </label>
                <textarea
                  rows={4}
                  placeholder="e.g. Technician overcharged compared to the upfront estimate, or AC is still not cooling..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  required
                />
                <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                  <Bot className="w-3.5 h-3.5 text-indigo-600" />
                  AI will auto-classify severity and route to the right team.
                </p>
              </div>

              {error && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-semibold py-3 text-sm transition"
              >
                {submitting ? "Analyzing & Submitting..." : "Submit Complaint"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
