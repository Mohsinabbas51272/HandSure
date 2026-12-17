"use client";

import { useState, useMemo } from "react";
import {
  Search,
  MapPin,
  ShieldCheck,
  Star,
  AlertTriangle,
  MessageSquarePlus,
  CreditCard,
} from "lucide-react";
import type { Booking, BookingStatus, Complaint, Technician, User } from "@/lib/types";
import {
  COUNTRIES,
  COUNTRY_CITIES,
  getCountryForCity,
  getProximityBadge,
} from "@/lib/cities";
import BookingModal from "./BookingModal";
import ReviewsModal from "./ReviewsModal";
import ComplaintModal from "./ComplaintModal";
import PaymentModal from "./PaymentModal";

interface CustomerViewProps {
  technicians: Technician[];
  bookings: Booking[];
  complaints?: Complaint[];
  currentUser?: User | null;
  subTab: "discover" | "jobs" | "complaints";
  onSubTabChange: (tab: "discover" | "jobs" | "complaints") => void;
  onRefresh: () => void;
}

const CATEGORIES = [
  "All",
  "AC Technician",
  "Electrician",
  "Plumber",
  "Carpenter",
  "Appliance Repair",
  "Painter",
];

const LIVE_STEPS: BookingStatus[] = [
  "Pending",
  "Accepted",
  "On the Way",
  "In Progress",
  "Completed",
];

export default function CustomerView({
  technicians,
  bookings,
  complaints = [],
  currentUser,
  subTab,
  onSubTabChange,
  onRefresh,
}: CustomerViewProps) {
  const [country, setCountry] = useState("All");
  const [city, setCity] = useState("All");
  const [proximity, setProximity] = useState<"All" | "Near" | "Medium" | "Far">("All");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");

  const [bookingTech, setBookingTech] = useState<Technician | null>(null);
  const [reviewsTech, setReviewsTech] = useState<Technician | null>(null);
  const [complaintBooking, setComplaintBooking] = useState<Booking | null | undefined>(undefined);
  const [paymentBooking, setPaymentBooking] = useState<Booking | null>(null);
  const [toast, setToast] = useState("");

  const availableCities = useMemo(() => {
    if (country === "All") {
      return Object.values(COUNTRY_CITIES).flat();
    }
    return COUNTRY_CITIES[country] ?? [];
  }, [country]);

  const filteredTechs = useMemo(() => {
    return technicians
      .filter((t) => {
        const techCountry = getCountryForCity(t.city);
        if (country !== "All" && techCountry !== country) return false;
        if (city !== "All" && t.city !== city) return false;
        if (category !== "All" && t.category !== category) return false;
        if (proximity === "Near" && t.distance_km > 2.5) return false;
        if (proximity === "Medium" && (t.distance_km <= 2.5 || t.distance_km > 5)) return false;
        if (proximity === "Far" && t.distance_km <= 5) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          const hit =
            t.name.toLowerCase().includes(q) ||
            t.area.toLowerCase().includes(q) ||
            t.city.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => a.distance_km - b.distance_km);
  }, [technicians, country, city, proximity, category, search]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  }

  function handleBooked(b: Booking) {
    setBookingTech(null);
    onRefresh();
    onSubTabChange("jobs");
    showToast(`Booking ${b.booking_code} confirmed!`);
  }

  function handleComplaintCreated(c: Complaint) {
    onRefresh();
    showToast(`Ticket ${c.ticket_code} submitted (${c.ai_category}).`);
  }

  return (
    <div className="space-y-4">
      {toast && (
        <div className="rounded-xl bg-emerald-700 text-white px-4 py-2.5 text-sm font-medium flex items-center justify-between shadow-sm">
          <span>{toast}</span>
          <button onClick={() => setToast("")} className="text-emerald-100 text-xs underline ml-3">
            OK
          </button>
        </div>
      )}

      {/* Simple Top Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="grid grid-cols-3 sm:inline-flex rounded-xl bg-slate-200/70 p-1 w-full sm:w-auto">
          <button
            onClick={() => onSubTabChange("discover")}
            className={`px-2 sm:px-3.5 py-2 sm:py-1.5 rounded-lg text-[11px] sm:text-sm font-semibold transition text-center whitespace-nowrap ${
              subTab === "discover"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600"
            }`}
          >
            Find Tech
          </button>
          <button
            onClick={() => onSubTabChange("jobs")}
            className={`px-2 sm:px-3.5 py-2 sm:py-1.5 rounded-lg text-[11px] sm:text-sm font-semibold transition flex items-center justify-center gap-1 whitespace-nowrap ${
              subTab === "jobs"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600"
            }`}
          >
            Bookings
            <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-emerald-100 text-emerald-800">
              {bookings.length}
            </span>
          </button>
          <button
            onClick={() => onSubTabChange("complaints")}
            className={`px-2 sm:px-3.5 py-2 sm:py-1.5 rounded-lg text-[11px] sm:text-sm font-semibold transition flex items-center justify-center gap-1 whitespace-nowrap ${
              subTab === "complaints"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600"
            }`}
          >
            Issues
            <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-amber-100 text-amber-800">
              {complaints.length}
            </span>
          </button>
        </div>

        <button
          onClick={() => setComplaintBooking(null)}
          className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-2 sm:py-1.5 rounded-xl w-full sm:w-auto shrink-0"
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          Help / Dispute
        </button>
      </div>

      {subTab === "discover" && (
        <>
          {/* Clean Search & City Bar */}
          <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-2xs">
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                Book a Verified Technician Nearby
              </h1>
              <p className="text-xs text-slate-500">
                Upfront price estimate before you book • CNIC-verified pros
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search AC, Plumber, DHA..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:bg-white focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <select
                value={country}
                onChange={(e) => {
                  setCountry(e.target.value);
                  setCity("All");
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:border-emerald-600 focus:outline-none"
              >
                <option value="All">All Countries</option>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:bg-white focus:border-emerald-600 focus:outline-none"
                >
                  <option value="All">All Cities</option>
                  {availableCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <select
                value={proximity}
                onChange={(e) =>
                  setProximity(e.target.value as "All" | "Near" | "Medium" | "Far")
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:border-emerald-600 focus:outline-none"
              >
                <option value="All">Any Distance (Nearest First)</option>
                <option value="Near">Near (≤ 2.5 km)</option>
                <option value="Medium">Medium (2.6 – 5 km)</option>
                <option value="Far">Far (&gt; 5 km)</option>
              </select>
            </div>
          </div>

          {/* Category Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                  category === cat
                    ? "bg-emerald-600 border-emerald-600 text-white"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Simple Technician Cards */}
          {filteredTechs.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center">
              <p className="text-sm text-slate-600">No technicians found.</p>
              <button
                onClick={() => {
                  setCountry("All");
                  setCity("All");
                  setProximity("All");
                  setCategory("All");
                  setSearch("");
                }}
                className="mt-2 text-xs font-semibold text-emerald-700 underline"
              >
                Show all technicians
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredTechs.map((tech) => (
                <div
                  key={tech.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col justify-between gap-3 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0"
                        style={{ backgroundColor: tech.avatar_color }}
                      >
                        {tech.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <h3 className="font-semibold text-slate-900 truncate text-sm sm:text-base">
                            {tech.name}
                          </h3>
                          {tech.verified === 1 && (
                            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-emerald-700 font-medium">
                          {tech.category}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {tech.area}, {tech.city} ({getCountryForCity(tech.city)})
                        </p>
                        <div className="mt-1 inline-flex items-center gap-1.5">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              getProximityBadge(tech.distance_km).className
                            }`}
                          >
                            {tech.distance_km} km • {getProximityBadge(tech.distance_km).label}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => setReviewsTech(tech)}
                      className="inline-flex items-center gap-1 text-xs font-semibold bg-amber-50 text-amber-800 px-2 py-1 rounded-lg shrink-0 hover:bg-amber-100"
                    >
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {tech.rating_avg.toFixed(1)}
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
                    <div>
                      <span className="text-[11px] text-slate-400 block">Visit Fee</span>
                      <span className="text-sm font-bold text-slate-900">
                        {tech.base_visit_fee} PKR
                      </span>
                    </div>
                    <button
                      onClick={() => setBookingTech(tech)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      {subTab === "jobs" && (
        /* Simple Live Job Status List */
        <div className="space-y-3">
          {bookings.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
              No bookings yet. Book a technician to track live status here.
            </div>
          ) : (
            bookings.map((b) => {
              const currentStepIdx = LIVE_STEPS.indexOf(b.status);
              return (
                <div
                  key={b.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold bg-slate-100 px-2 py-0.5 rounded">
                          {b.booking_code}
                        </span>
                        <span className="text-sm font-semibold text-slate-900">
                          {b.service_type}
                        </span>
                        <span className="text-[11px] font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                          {b.urgency}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Technician: <strong className="text-slate-700">{b.technician_name}</strong>
                        {b.technician_phone ? ` (${b.technician_phone})` : ""} • {b.scheduled_date} ({b.scheduled_slot})
                      </p>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full shrink-0">
                      {b.status}
                    </span>
                  </div>

                  {/* Customer Booking Details */}
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-400 block">Booked By</span>
                      <span className="font-semibold text-slate-800">
                        {b.customer_name} • {b.customer_phone}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Service Address</span>
                      <span className="font-semibold text-slate-800">
                        {b.address}, {b.city}
                      </span>
                    </div>
                    {b.notes && (
                      <div className="sm:col-span-2">
                        <span className="text-slate-400 block">Problem Notes</span>
                        <span className="text-slate-700">{b.notes}</span>
                      </div>
                    )}
                  </div>

                  {/* Clean 5-step progress bar */}
                  {b.status !== "Cancelled" && (
                    <div className="grid grid-cols-5 gap-1.5">
                      {LIVE_STEPS.map((step, idx) => {
                        const done = idx <= currentStepIdx;
                        return (
                          <div key={step} className="space-y-1">
                            <div
                              className={`h-1.5 rounded-full ${
                                done ? "bg-emerald-600" : "bg-slate-200"
                              }`}
                            />
                            <span
                              className={`block text-[9px] sm:text-[10px] truncate ${
                                idx === currentStepIdx
                                  ? "font-bold text-emerald-700"
                                  : "text-slate-500"
                              }`}
                            >
                              {step}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900">
                        {b.payment_status === "Paid" ||
                        b.payment_status === "Escrow Held" ||
                        b.payment_status === "Released to Tech"
                          ? `Paid: ${b.final_amount.toLocaleString()} PKR`
                          : `Total Bill: ${b.final_amount.toLocaleString()} PKR`}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        (Est: {b.estimated_min.toLocaleString()}–{b.estimated_max.toLocaleString()})
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          b.payment_status === "Paid" || b.payment_status === "Released to Tech"
                            ? "bg-emerald-50 text-emerald-700"
                            : b.payment_status === "Escrow Held"
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {b.payment_method || "Cash"} • {b.payment_status || "Unpaid"}
                        {b.payment_ref ? ` (${b.payment_ref})` : ""}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                      {(!b.payment_status || b.payment_status === "Unpaid") &&
                        b.status !== "Cancelled" && (
                          <button
                            onClick={() => setPaymentBooking(b)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            Pay Now
                          </button>
                        )}
                      {b.status === "Completed" && (
                        <button
                          onClick={() => {
                            const t = technicians.find((x) => x.id === b.technician_id);
                            if (t) setReviewsTech(t);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-semibold"
                        >
                          <MessageSquarePlus className="w-3.5 h-3.5" />
                          Rate
                        </button>
                      )}
                      <button
                        onClick={() => setComplaintBooking(b)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 font-semibold"
                      >
                        Report Issue
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {subTab === "complaints" && (
        <div className="space-y-3">
          {complaints.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
              No complaints filed yet.
            </div>
          ) : (
            complaints.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5 shadow-2xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold bg-slate-100 px-2 py-0.5 rounded">
                      {c.ticket_code}
                    </span>
                    <span className="text-xs font-semibold bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded-full">
                      {c.ai_category}
                    </span>
                    {c.technician_name && (
                      <span className="text-xs text-slate-600">
                        Against: <strong>{c.technician_name}</strong>
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                    {c.status}
                  </span>
                </div>

                <p className="text-sm text-slate-800">{c.description}</p>

                {c.revisit_required === 1 && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-900">
                    <strong>Technician Revisit:</strong> {c.revisit_status || "Requested"} —{" "}
                    {c.technician_notice || "Technician has been instructed to revisit."}
                  </div>
                )}

                {c.resolution_notes && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-700">
                    <strong>Admin Update:</strong> {c.resolution_notes}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {bookingTech && (
        <BookingModal
          technician={bookingTech}
          defaultCustomerName={currentUser?.name}
          defaultCustomerPhone={currentUser?.phone}
          onClose={() => setBookingTech(null)}
          onBooked={handleBooked}
        />
      )}
      {reviewsTech && (
        <ReviewsModal
          technician={reviewsTech}
          onClose={() => setReviewsTech(null)}
          onReviewAdded={onRefresh}
        />
      )}
      {complaintBooking !== undefined && (
        <ComplaintModal
          booking={complaintBooking}
          onClose={() => setComplaintBooking(undefined)}
          onCreated={handleComplaintCreated}
        />
      )}
      {paymentBooking && (
        <PaymentModal
          booking={paymentBooking}
          onClose={() => setPaymentBooking(null)}
          onPaid={(updated) => {
            onRefresh();
            showToast(
              `Payment ${updated.payment_status} via ${updated.payment_method} (${updated.payment_ref})`
            );
          }}
        />
      )}
    </div>
  );
}
