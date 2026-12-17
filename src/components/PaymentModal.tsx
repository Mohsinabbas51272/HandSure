"use client";

import { useState } from "react";
import { X, CreditCard, ShieldCheck, Smartphone, Banknote, CheckCircle2 } from "lucide-react";
import type { Booking, PaymentMethod } from "@/lib/types";

interface PaymentModalProps {
  booking: Booking;
  onClose: () => void;
  onPaid: (updated: Booking) => void;
}

const METHODS: { id: PaymentMethod; label: string; sub: string; icon: typeof CreditCard }[] = [
  { id: "JazzCash", label: "JazzCash", sub: "Mobile Wallet (PK)", icon: Smartphone },
  { id: "Easypaisa", label: "Easypaisa", sub: "Mobile Wallet (PK)", icon: Smartphone },
  { id: "Card / Bank", label: "Card / Bank", sub: "Visa, Mastercard, IBFT", icon: CreditCard },
  { id: "Cash", label: "Cash on Completion", sub: "Pay technician directly", icon: Banknote },
];

export default function PaymentModal({
  booking,
  onClose,
  onPaid,
}: PaymentModalProps) {
  const [method, setMethod] = useState<PaymentMethod>(
    booking.payment_method || "JazzCash"
  );
  const [accountRef, setAccountRef] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<{ ref: string; status: string } | null>(null);

  async function handlePay(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_id: booking.id,
          payment_method: method,
          account_ref: accountRef.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setReceipt({
          ref: data.payment_ref,
          status: data.booking.payment_status,
        });
        onPaid(data.booking);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="font-semibold text-slate-900">
              Pay for {booking.booking_code}
            </h3>
            <p className="text-xs text-slate-500">
              {booking.service_type} • {booking.technician_name}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close payment modal"
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          {receipt ? (
            <div className="space-y-4 text-center py-2">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <div>
                <h4 className="font-bold text-slate-900 text-base">
                  Payment Confirmed ({receipt.status})
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Transaction Ref: <strong className="font-mono text-slate-800">{receipt.ref}</strong>
                </p>
              </div>
              <button
                onClick={onClose}
                className="w-full rounded-xl bg-slate-900 text-white py-2.5 text-sm font-semibold"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handlePay} className="space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">
                  Amount Due
                </span>
                <span className="text-lg font-bold text-slate-900">
                  {booking.final_amount.toLocaleString()} PKR
                </span>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-600">
                  Select Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {METHODS.map((m) => {
                    const Icon = m.icon;
                    const active = method === m.id;
                    return (
                      <button
                        type="button"
                        key={m.id}
                        onClick={() => setMethod(m.id)}
                        className={`text-left rounded-xl border p-3 transition ${
                          active
                            ? "border-emerald-600 bg-emerald-50"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 mb-1 ${
                            active ? "text-emerald-700" : "text-slate-500"
                          }`}
                        />
                        <div className="text-xs font-bold text-slate-900">{m.label}</div>
                        <div className="text-[10px] text-slate-500">{m.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {method !== "Cash" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {method === "Card / Bank"
                      ? "Card Last 4 Digits / IBAN (Demo)"
                      : `${method} Mobile Number`}
                  </label>
                  <input
                    type="text"
                    placeholder={
                      method === "Card / Bank" ? "e.g. 4242" : "0300 1234567"
                    }
                    value={accountRef}
                    onChange={(e) => setAccountRef(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              )}

              <div className="flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  {method === "Cash"
                    ? "Pay cash directly after inspecting the completed work."
                    : "Escrow Protection: Funds are held safely by HandSure and released to the technician only when the job is completed."}
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold py-3 text-sm transition"
              >
                {submitting
                  ? "Processing..."
                  : `Confirm ${booking.final_amount.toLocaleString()} PKR (${method})`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
