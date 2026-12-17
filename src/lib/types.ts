export type ServiceCategory =
  | "AC Technician"
  | "Electrician"
  | "Plumber"
  | "Carpenter"
  | "Appliance Repair"
  | "Painter";

export type BookingStatus =
  | "Pending"
  | "Accepted"
  | "On the Way"
  | "In Progress"
  | "Completed"
  | "Cancelled";

export type UrgencyLevel = "Standard" | "Same-Day" | "Emergency";

export type SubscriptionTier = "Free" | "Pro" | "Elite";

export interface Technician {
  id: number;
  name: string;
  phone: string;
  category: ServiceCategory;
  city: string;
  area: string;
  distance_km: number;
  verified: number;
  cnic_verified: number;
  background_checked: number;
  experience_years: number;
  bio: string;
  avatar_color: string;
  rating_avg: number;
  review_count: number;
  completed_jobs: number;
  base_visit_fee: number;
  hourly_rate: number;
  currency: string;
  services_json: string;
  subscription_tier: SubscriptionTier;
  subscription_fee: number;
  commission_rate: number;
  available: number;
  created_at: string;
}

export type PaymentMethod = "Cash" | "JazzCash" | "Easypaisa" | "Card / Bank";
export type PaymentStatus = "Unpaid" | "Escrow Held" | "Paid" | "Released to Tech";

export interface Booking {
  id: number;
  booking_code: string;
  customer_name: string;
  customer_phone: string;
  city: string;
  address: string;
  technician_id: number;
  technician_name?: string;
  technician_area?: string;
  technician_phone?: string;
  technician_verified?: number;
  category: ServiceCategory;
  service_type: string;
  urgency: UrgencyLevel;
  scheduled_date: string;
  scheduled_slot: string;
  estimated_min: number;
  estimated_max: number;
  final_amount: number;
  commission_amount: number;
  technician_payout: number;
  status: BookingStatus;
  payment_method?: PaymentMethod;
  payment_status?: PaymentStatus;
  payment_ref?: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: number;
  booking_id: number | null;
  technician_id: number;
  customer_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface Complaint {
  id: number;
  ticket_code: string;
  booking_code: string | null;
  customer_name: string;
  technician_name: string | null;
  description: string;
  ai_category: string;
  ai_severity: "Low" | "Medium" | "High" | "Critical";
  ai_confidence: number;
  ai_suggested_action: string;
  ai_routed_team: string;
  ai_keywords: string;
  status: "Open" | "Under Review" | "Revisit Requested" | "Resolved" | "Escalated";
  resolution_notes: string;
  revisit_required?: number;
  revisit_status?: "None" | "Requested" | "Scheduled" | "Completed";
  technician_notice?: string;
  created_at: string;
}

export type UserRole = "customer" | "technician" | "admin";

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  technician_id: number | null;
  city: string;
}
