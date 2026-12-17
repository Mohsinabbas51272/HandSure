"use client";

import { useState, useMemo } from "react";
import { X, ShieldCheck, Calculator, Calendar, Clock, MapPin, Sparkles } from "lucide-react";
import { SERVICE_CATALOG, calculatePriceEstimate } from "@/lib/pricing";
import type { Technician, UrgencyLevel, Booking, PaymentMethod } from "@/lib/types";

interface BookingModalProps {
  technician: Technician;
  defaultCustomerName?: string;
  defaultCustomerPhone?: string;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
}

const TIME_SLOTS = [
  "10:00 AM - 12:00 PM",
  "12:00 PM - 02:00 PM",
  "02:00 PM - 04:00 PM",
  "04:00 PM - 06:00 PM",
  "06:00 PM - 08:00 PM",
];

export default function BookingModal({
  technician,
  defaultCustomerName = "",
  defaultCustomerPhone = "",
  onClose,
  onBooked,
}: BookingModalProps) {
  const serviceOptions = useMemo(
    () => SERVICE_CATALOG[technician.category] ?? [],
    [technician.category]
  );

  const [serviceType, setServiceType] = useState(
    serviceOptions[0]?.name ?? "General Inspection & Repair"
  );
  const [urgency, setUrgency] = useState<UrgencyLevel>("Standard");
  const [scheduledDate, setScheduledDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [scheduledSlot, setScheduledSlot] = useState(TIME_SLOTS[1]);
  const [customerName, setCustomerName] = useState(defaultCustomerName);
  const [customerPhone, setCustomerPhone] = useState(defaultCustomerPhone);
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Cash");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const estimate = useMemo(
    () =>
      calculatePriceEstimate({
        category: technician.category,
        serviceType,
        urgency,
        baseVisitFee: technician.base_visit_fee,
        commissionRate: technician.commission_rate,
      }),
    [technician, serviceType, urgency]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim() || !address.trim()) {
      setError("Please enter your name, phone number, and service address.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          technician_id: technician.id,
          category: technician.category,
          service_type: serviceType,
          urgency,
          scheduled_date: scheduledDate,
          scheduled_slot: scheduledSlot,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          city: technician.city,
          address: address.trim(),
          payment_method: paymentMethod,
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create booking");
      onBooked(data.booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-6 py-4 bg-white border-b border-slate-100">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold shrink-0"
              style={{ backgroundColor: technician.avatar_color }}
            >
              {technician.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-semibold text-slate-900 truncate">
                  {technician.name}
                </h3>
                {technician.verified === 1 && (
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                )}
              </div>
              <p className="text-xs text-slate-500 truncate">
                {technician.category} • {technician.area}, {technician.city}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {/* Service Issue */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Select Service / Issue
            </label>
            <select
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            >
              {serviceOptions.map((opt) => (
                <option key={opt.name} value={opt.name}>
                  {opt.name} (Est. {opt.baseMin.toLocaleString()}–{opt.baseMax.toLocaleString()} PKR)
                </option>
              ))}
            </select>
          </div>

          {/* Urgency */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Service Urgency
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["Standard", "Same-Day", "Emergency"] as UrgencyLevel[]).map((level) => (
                <button
                  type="button"
                  key={level}
                  onClick={() => setUrgency(level)}
                  className={`py-2 px-2 rounded-xl border text-xs font-medium transition ${
                    urgency === level
                      ? "bg-emerald-50 border-emerald-600 text-emerald-800"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <div>{level}</div>
                  <div className="text-[11px] opacity-75">
                    {level === "Standard"
                      ? "No extra"
                      : level === "Same-Day"
                      ? "+400 PKR"
                      : "+1,000 PKR"}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Upfront Price Estimate Card */}
          <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
                <Calculator className="w-4 h-4 text-emerald-700" />
                Upfront Price Estimate
              </span>
              <span className="text-[11px] font-medium text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                No Hidden Fees
              </span>
            </div>
            <div className="text-xs text-emerald-900/80 space-y-1">
              <div className="flex justify-between">
                <span>Inspection / Visit Fee</span>
                <span>{estimate.visitFee.toLocaleString()} PKR</span>
              </div>
              <div className="flex justify-between">
                <span>Estimated Labor & Service</span>
                <span>
                  {estimate.serviceMin.toLocaleString()} – {estimate.serviceMax.toLocaleString()} PKR
                </span>
              </div>
              {estimate.urgencySurcharge > 0 && (
                <div className="flex justify-between">
                  <span>{urgency} Priority Surcharge</span>
                  <span>+{estimate.urgencySurcharge.toLocaleString()} PKR</span>
                </div>
              )}
            </div>
            <div className="pt-2 border-t border-emerald-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-950">
                Estimated Total Range
              </span>
              <span className="text-base font-bold text-emerald-800">
                {estimate.estimatedMin.toLocaleString()} – {estimate.estimatedMax.toLocaleString()} PKR
              </span>
            </div>
          </div>

          {/* Date & Time Slot */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 mb-1">
                <Calendar className="w-3.5 h-3.5" /> Date
              </label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 mb-1">
                <Clock className="w-3.5 h-3.5" /> Time Slot
              </label>
              <select
                value={scheduledSlot}
                onChange={(e) => setScheduledSlot(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Customer Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Your Name
              </label>
              <input
                type="text"
                placeholder="e.g. Ali Raza"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                placeholder="+92 300 1234567"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 mb-1">
              <MapPin className="w-3.5 h-3.5" /> Street Address ({technician.city})
            </label>
            <input
              type="text"
              placeholder={`House / Flat #, Street, ${technician.area}`}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Preferred Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            >
              <option value="Cash">Cash on Completion</option>
              <option value="JazzCash">JazzCash (Mobile Wallet)</option>
              <option value="Easypaisa">Easypaisa (Mobile Wallet)</option>
              <option value="Card / Bank">Card / Bank Transfer</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Problem Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Split AC indoor unit dripping water and not cooling..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold py-3 text-sm transition shadow-sm"
          >
            <Sparkles className="w-4 h-4" />
            {submitting ? "Confirming Booking..." : "Confirm Booking & Lock Estimate"}
          </button>
        </form>
      </div>
    </div>
  );
}
