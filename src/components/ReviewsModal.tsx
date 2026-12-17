"use client";

import { useEffect, useState } from "react";
import { X, Star, ShieldCheck, Send } from "lucide-react";
import type { Review, Technician } from "@/lib/types";

interface ReviewsModalProps {
  technician: Technician;
  onClose: () => void;
  onReviewAdded: () => void;
}

export default function ReviewsModal({
  technician,
  onClose,
  onReviewAdded,
}: ReviewsModalProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [customerName, setCustomerName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/reviews?technicianId=${technician.id}`)
      .then((r) => r.json())
      .then((d) => setReviews(d.reviews || []))
      .finally(() => setLoading(false));
  }, [technician.id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          technician_id: technician.id,
          customer_name: customerName.trim() || "Verified Customer",
          rating,
          comment: comment.trim(),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setReviews((prev) => [data.review, ...prev]);
        setComment("");
        setCustomerName("");
        onReviewAdded();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200">
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-6 py-4 bg-white border-b border-slate-100">
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="font-semibold text-slate-900">{technician.name}</h3>
              {technician.verified === 1 && (
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              )}
            </div>
            <p className="text-xs text-slate-500">
              {technician.rating_avg.toFixed(1)} ★ ({technician.review_count} reviews) •{" "}
              {technician.completed_jobs} jobs completed
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close reviews"
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {/* Add Review Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Leave a Customer Review
              </span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setRating(star)}
                    className="p-0.5"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        star <= rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              placeholder="Your name (optional)"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Share your experience with punctuality & pricing..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                required
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-semibold shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                Post
              </button>
            </div>
          </form>

          {/* Reviews List */}
          <div className="space-y-3">
            {loading ? (
              <p className="text-sm text-slate-500 text-center py-6">
                Loading reviews...
              </p>
            ) : reviews.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">
                No reviews yet. Be the first to review {technician.name}!
              </p>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl border border-slate-100 bg-white p-3.5 shadow-2xs"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-semibold text-slate-800">
                      {rev.customer_name}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {rev.rating}.0
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
