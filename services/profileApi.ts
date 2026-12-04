import { db } from "@/services/firebaseConfig";
import { NotificationSettings, UserProfile } from "@/types";
import {
  arrayRemove,
  arrayUnion,
  deleteField,
  doc,
  updateDoc,
} from "firebase/firestore";

export async function updateProfile(
  uid: string,
  data: Partial<
    Pick<
      UserProfile,
      | "displayName"
      | "specialization"
      | "phone"
      | "instagram"
      | "avatarUrl"
      | "city"
      | "preferences"
      | "studioAddress"
      | "description"
      | "experienceYears"
    >
  >,
): Promise<void> {
  await updateDoc(doc(db, "users", uid), data);
}

export async function setFavoriteMaster(
  uid: string,
  masterId: string,
  favorite: boolean,
): Promise<void> {
  await updateDoc(doc(db, "users", uid), {
    favoriteMasterIds: favorite ? arrayUnion(masterId) : arrayRemove(masterId),
  });
}

export async function savePushToken(uid: string, token: string): Promise<void> {
  await updateDoc(doc(db, "users", uid), { expoPushToken: token });
}

// Called on sign out, so the next person on this phone doesn't get your pushes
export async function clearPushToken(uid: string): Promise<void> {
  await updateDoc(doc(db, "users", uid), { expoPushToken: deleteField() });
}

export async function saveNotificationSettings(
  uid: string,
  settings: NotificationSettings,
): Promise<void> {
  await updateDoc(doc(db, "users", uid), { notificationSettings: settings });
}

// "Sign out of all devices": every session that started before `timestamp` is closed
export async function setSessionsValidFrom(
  uid: string,
  timestamp: number,
): Promise<void> {
  await updateDoc(doc(db, "users", uid), { sessionsValidFrom: timestamp });
}
