import { useAuth } from "@/contexts/AuthContext";
import { subscribeToNotifications } from "@/services/notificationsApi";
import { savePushToken } from "@/services/profileApi";
import {
  getPushToken,
  requestNotificationPermission,
  setupNotificationChannels,
} from "@/services/pushService";
import {
  cancelBookingReminders,
  syncBookingReminders,
} from "@/services/reminderService";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { AppState, Platform } from "react-native";

export default function NotificationsBootstrap() {
  const { profile } = useAuth();
  const router = useRouter();

  const uid = profile?.uid;
  const role = profile?.role;

  // Reminders can be switched off in Notification Settings (on by default)
  const remindersEnabled = profile?.notificationSettings?.reminders !== false;
  const remindersEnabledRef = useRef(remindersEnabled);
  remindersEnabledRef.current = remindersEnabled;
  const previousRemindersEnabled = useRef(remindersEnabled);

  // Notification response is supported only on native platforms
  const lastResponse =
    Platform.OS === "web"
      ? null
      : Notifications.useLastNotificationResponse();

  const handledId = useRef<string | null>(null);

  // Setup notification channels (Android)
  useEffect(() => {
    if (Platform.OS === "web") return;

    setupNotificationChannels().catch(() => {});
  }, []);

  // Permission, push token and the first reminder sync after sign in
  useEffect(() => {
    if (Platform.OS === "web") return;

    if (!uid) {
      // Signed out: the next person must not get this person's reminders
      cancelBookingReminders().catch(() => {});
      return;
    }

    (async () => {
      const granted = await requestNotificationPermission();
      if (!granted) return;

      await syncBookingReminders(uid, remindersEnabledRef.current);

      const token = await getPushToken();
      if (token) await savePushToken(uid, token);
    })().catch((error) =>
      console.warn("Notification setup failed:", error)
    );
  }, [uid]);

  // The reminders switch was flipped: add or remove the reminders right away
  useEffect(() => {
    if (Platform.OS === "web") return;
    if (previousRemindersEnabled.current === remindersEnabled) return;
    previousRemindersEnabled.current = remindersEnabled;

    if (!uid) return;
    syncBookingReminders(uid, remindersEnabled).catch(() => {});
  }, [remindersEnabled, uid]);

  // Keep reminders in step with bookings
  useEffect(() => {
    if (Platform.OS === "web") return;
    if (!uid) return;

    const resync = () => {
      syncBookingReminders(uid, remindersEnabledRef.current).catch(() => {});
    };

    const unsubscribe = subscribeToNotifications(uid, resync);

    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") resync();
    });

    return () => {
      unsubscribe();
      appState.remove();
    };
  }, [uid]);

  // Tapping a notification opens the right screen
  useEffect(() => {
    if (Platform.OS === "web") return;
    if (!lastResponse || !role) return;

    if (
      lastResponse.actionIdentifier !==
      Notifications.DEFAULT_ACTION_IDENTIFIER
    ) {
      return;
    }

    const id = lastResponse.notification.request.identifier;

    if (handledId.current === id) return;
    handledId.current = id;

    const data = lastResponse.notification.request.content.data as {
      type?: string;
    };

    const isMaster = role === "master";
    let href: string;

    switch (data?.type) {
      case "new_message":
        href = isMaster
          ? "/(master)/messages"
          : "/(client)/messages";
        break;

      case "new_review":
        href = "/(master)";
        break;

      case "new_booking":
      case "booking_rescheduled":
        href = "/(master)/bookings";
        break;

      case "booking_cancelled":
        href = isMaster
          ? "/(master)/bookings"
          : "/(client)/bookings";
        break;

      default:
        // confirmed, completed, reminders
        href = "/(client)/bookings";
    }

    router.push(href as any);
  }, [lastResponse, role, router]);

  return null;
}
