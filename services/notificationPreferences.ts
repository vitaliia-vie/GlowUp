import { NotificationSettings } from "@/types";

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  bookings: true,
  messages: true,
  reminders: true,
  cancellations: true,
  reviews: true,
};

// Which setting controls which notification type
const CATEGORY_BY_TYPE: Record<string, keyof NotificationSettings> = {
  new_booking: "bookings",
  booking_confirmed: "bookings",
  booking_completed: "bookings",
  booking_rescheduled: "bookings",
  booking_cancelled: "cancellations",
  new_message: "messages",
  new_review: "reviews",
};

// Fills every missing key with "on"
export function resolveNotificationSettings(
  saved?: Partial<NotificationSettings> | null,
): NotificationSettings {
  const result = { ...DEFAULT_NOTIFICATION_SETTINGS };
  for (const key of Object.keys(result) as (keyof NotificationSettings)[]) {
    const value = saved?.[key];
    if (typeof value === "boolean") result[key] = value;
  }
  return result;
}

export function isNotificationEnabled(
  saved: Partial<NotificationSettings> | null | undefined,
  type: string,
): boolean {
  const category = CATEGORY_BY_TYPE[type];
  if (!category) return true;
  return resolveNotificationSettings(saved)[category];
}
