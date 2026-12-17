"use client";

import { useState } from "react";
import { X, UserPlus } from "lucide-react";
import type { ServiceCategory, SubscriptionTier, Technician } from "@/lib/types";
import { COUNTRIES, COUNTRY_CITIES } from "@/lib/cities";

interface RegisterTechModalProps {
  onClose: () => void;
  onRegistered: (tech: Technician) => void;
}

const CATEGORIES: ServiceCategory[] = [
  "AC Technician",
  "Electrician",
  "Plumber",
  "Carpenter",
  "Appliance Repair",
  "Painter",
];

export default function RegisterTechModal({
  onClose,
  onRegistered,
}: RegisterTechModalProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState<ServiceCategory>("AC Technician");
  const [country, setCountry] = useState("Pakistan");
  const [city, setCity] = useState("Lahore");
  const [area, setArea] = useState("");
  const [experienceYears, setExperienceYears] = useState("3");
  const [baseVisitFee, setBaseVisitFee] = useState("500");
  const [subscriptionTier, setSubscriptionTier] = useState<SubscriptionTier>("Free");
  const [bio, setBio] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !area.trim()) {
      setError("Please enter name, phone number, and area.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/technicians", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          category,
          city,
          area: area.trim(),
          experience_years: Number(experienceYears || 2),
          base_visit_fee: Number(baseVisitFee || 500),
          hourly_rate: Number(baseVisitFee || 500) + 300,
          subscription_tier: subscriptionTier,
          bio: bio.trim() || `Experienced ${category} serving ${area.trim()}, ${city}.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Registration failed");
      onRegistered(data.technician);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to register");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200">
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-6 py-4 bg-white border-b border-slate-100">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-emerald-600" />
            <h3 className="font-semibold text-slate-900">Register New Technician</h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Full Name
              </label>
              <input
                type="text"
                placeholder="e.g. Imran Qureshi"
                value={name}
                onChange={(e) => setName(e.target.value)}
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
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Service Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Country
              </label>
              <select
                value={country}
                onChange={(e) => {
                  const nextCountry = e.target.value;
                  setCountry(nextCountry);
                  setCity(COUNTRY_CITIES[nextCountry]?.[0] ?? "Lahore");
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                City
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                {(COUNTRY_CITIES[country] ?? []).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Area / Sector
              </label>
              <input
                type="text"
                placeholder="e.g. Model Town"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Experience (Yrs)
              </label>
              <input
                type="number"
                min="1"
                max="40"
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Visit Fee (PKR)
              </label>
              <input
                type="number"
                min="200"
                step="50"
                value={baseVisitFee}
                onChange={(e) => setBaseVisitFee(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Subscription Plan
            </label>
            <select
              value={subscriptionTier}
              onChange={(e) => setSubscriptionTier(e.target.value as SubscriptionTier)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            >
              <option value="Free">Free (0 PKR/mo • 15% commission)</option>
              <option value="Pro">Pro (2,500 PKR/mo • 10% commission)</option>
              <option value="Elite">Elite (5,000 PKR/mo • 7% commission)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Short Bio / Skills (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Specialist in inverter AC, gas refill & PCB diagnostics."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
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
            className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold py-3 text-sm transition"
          >
            {submitting ? "Registering..." : "Register Technician"}
          </button>
        </form>
      </div>
    </div>
  );
}
