import { db } from "@/services/firebaseConfig";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { doc, getDoc } from "firebase/firestore";
import { Platform } from "react-native";

// Expo Go can show local notifications, but has no remote push on Android
export const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

const ASKED_KEY = "glowup_notification_permission_asked";

// What happens when a notification arrives while the app is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function setupNotificationChannels(): Promise<void> {
  if (Platform.OS !== "android") return;

  await Notifications.setNotificationChannelAsync("default", {
    name: "General",
    importance: Notifications.AndroidImportance.MAX,
    lightColor: "#3D3733",
  });
  await Notifications.setNotificationChannelAsync("reminders", {
    name: "Appointment reminders",
    importance: Notifications.AndroidImportance.HIGH,
    lightColor: "#3D3733",
  });
}

// Asks only once per install, so a "no" is never nagged about again
export async function requestNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;

  const alreadyAsked = await AsyncStorage.getItem(ASKED_KEY);
  if (alreadyAsked) return false;

  await AsyncStorage.setItem(ASKED_KEY, "1");
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

// Returns null where remote push is impossible (Expo Go, emulator, no project)
export async function getPushToken(): Promise<string | null> {
  if (isExpoGo || !Device.isDevice) return null;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;
  if (!projectId) return null;

  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  return token.data;
}

// Sends a push through Expo's service to every phone the user is signed in on.
// Best effort: nothing breaks if the person has no token.
//
// NOTE: sending straight from the app is fine for a portfolio project. In
// production this belongs in a Cloud Function, so tokens are never read by clients.
export async function sendPush(
  userId: string,
  title: string,
  body: string,
  data: Record<string, unknown> = {},
): Promise<void> {
  const snap = await getDoc(doc(db, "users", userId));
  const token = snap.exists() ? (snap.data().expoPushToken as string | undefined) : undefined;
  if (!token) return;

  await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      to: token,
      title,
      body,
      data,
      sound: "default",
      channelId: "default",
    }),
  });
}