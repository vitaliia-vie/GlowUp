import { getBookingsByClient } from "@/services/bookingsApi";
import { getMasterProfile } from "@/services/mastersApi";
import { getServiceById } from "@/services/servicesApi";
import * as Notifications from "expo-notifications";

const PREFIX = "reminder-";

const REMINDERS = [
  { key: "24h", minutesBefore: 24 * 60, prefix: "Tomorrow" },
  { key: "2h", minutesBefore: 2 * 60, prefix: "In 2 hours" },
];

// "2026-10-25" + "14:30" -> a Date in the phone's local time zone
function appointmentDate(date: string, timeSlot: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = timeSlot.split(":").map(Number);
  return new Date(year, month - 1, day, hour, minute);
}

export async function cancelBookingReminders(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((item) => item.identifier.startsWith(PREFIX))
      .map((item) =>
        Notifications.cancelScheduledNotificationAsync(item.identifier),
      ),
  );
}

// Rebuilds all reminders from the user's bookings.
// With `enabled` = false (the person switched reminders off in Notification
// Settings) it only removes the reminders that were scheduled before.
export async function syncBookingReminders(
  uid: string,
  enabled = true,
): Promise<void> {
  if (!enabled) {
    await cancelBookingReminders();
    return;
  }

  const permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) return;

  await cancelBookingReminders();

  const now = Date.now();
  const bookings = (await getBookingsByClient(uid)).filter(
    (booking) =>
      booking.status === "confirmed" &&
      appointmentDate(booking.date, booking.timeSlot).getTime() > now,
  );

  for (const booking of bookings) {
    const [master, service] = await Promise.all([
      getMasterProfile(booking.masterId),
      getServiceById(booking.serviceId),
    ]);
    const start = appointmentDate(booking.date, booking.timeSlot);
    const what = service?.title ?? "Your appointment";
    const who = master?.displayName ? ` with ${master.displayName}` : "";

    for (const reminder of REMINDERS) {
      const fireAt = new Date(start.getTime() - reminder.minutesBefore * 60000);
      if (fireAt.getTime() <= now + 5000) continue; // already too late

      await Notifications.scheduleNotificationAsync({
        identifier: `${PREFIX}${booking.id}-${reminder.key}`,
        content: {
          title: "Appointment reminder",
          body: `${reminder.prefix}: ${what}${who} at ${booking.timeSlot}`,
          data: { type: "reminder", bookingId: booking.id },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: fireAt,
          channelId: "reminders",
        },
      });
    }
  }
}
