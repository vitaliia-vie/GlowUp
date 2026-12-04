export type UserRole = "client" | "master";

// Which kinds of alerts a person wants. A missing key means "on".
export interface NotificationSettings {
  bookings: boolean; // requests, confirmations, moved or finished appointments
  messages: boolean; // new chat messages
  reminders: boolean; // 24 h and 2 h before a confirmed visit (scheduled on the phone)
  cancellations: boolean; // an appointment was cancelled
  reviews: boolean; // a client left a review (masters)
}

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  displayName: string;
  avatarUrl?: string;
  phone?: string;
  city?: string;
  // Client-only fields
  preferences?: string;
  // Master-only fields
  studioAddress?: string;
  description?: string;
  experienceYears?: number | null;
  specialization?: string;
  instagram?: string; // username only, e.g. "anna.nails"
  favoriteMasterIds?: string[]; // masters saved with the heart
  expoPushToken?: string; // this phone's push address (development build only)
  notificationSettings?: Partial<NotificationSettings>;
  // "Sign out of all devices": sessions that started before this moment are closed
  sessionsValidFrom?: number;
  createdAt: number;
}

export type ServiceCategory =
  | "nails"
  | "lashes"
  | "hair"
  | "barber"
  | "brows"
  | "makeup"
  | "skincare"
  | "hairRemoval"
  | "massage"
  | "body";

export const SERVICE_CATEGORIES: { id: ServiceCategory; label: string }[] = [
  { id: "nails", label: "Nails" },
  { id: "lashes", label: "Lashes" },
  { id: "hair", label: "Hair" },
  { id: "barber", label: "Barber" },
  { id: "brows", label: "Brows" },
  { id: "makeup", label: "Makeup" },
  { id: "skincare", label: "Skincare" },
  { id: "hairRemoval", label: "Hair removal" },
  { id: "massage", label: "Massage" },
  { id: "body", label: "Body & spa" },
];

export interface Service {
  id: string;
  masterId: string;
  category: ServiceCategory;
  title: string;
  price: number;
  durationMinutes: number;
  description?: string;
}

export interface WorkingHours {
  // 0 = Sunday ... 6 = Saturday
  dayOfWeek: number;
  isWorking: boolean;
  startTime: string; // "09:00"
  endTime: string; // "18:00"
}

export interface Availability {
  masterId: string;
  workingHours: WorkingHours[];
  exceptions: string[]; // ISO dates the master is off (vacation, sick day)
}

export type BookingStatus = "pending" | "confirmed" | "cancelled" | "completed";

export interface Booking {
  id: string;
  clientId: string;
  masterId: string;
  serviceId: string;
  date: string; // ISO date, e.g. "2026-07-20"
  timeSlot: string; // "14:30"
  status: BookingStatus;
  createdAt: number;
  cancelledBy?: "client" | "master";
  cancelReason?: string;
  rescheduledFrom?: { date: string; timeSlot: string };
  rescheduleReason?: string;
}

export interface PortfolioItem {
  id: string;
  masterId: string;
  imageUrl: string;
  caption?: string;
  createdAt: number;
}
export interface Review {
  id: string; // same as bookingId: one review per booking
  bookingId: string;
  masterId: string;
  clientId: string;
  clientName: string;
  serviceName: string;
  rating: number; // 1..5
  comment: string;
  createdAt: number;
}
